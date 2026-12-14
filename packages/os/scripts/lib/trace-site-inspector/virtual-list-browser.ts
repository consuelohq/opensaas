import { formatTokenCount } from './reading-view';
import {
  Virtualizer,
  elementScroll,
  observeElementOffset,
  observeElementRect,
  type VirtualItem,
  type VirtualizerOptions,
} from '@tanstack/virtual-core';

import {
  childTraceRecords,
  branchName,
  clean,
  dedupeTraceRows,
  isBatchChild,
  number,
  sessionPresentation,
  formatSessionIdentity,
  type SessionPresentation,
  setTraceNodeDisplayNames,
  stableTraceKey,
  traceParentKey,
  totalTokens,
  traceTokenUsage,
  type TraceChildRecord,
  type TraceRecord,
} from './model';
import { inspectorStore } from './inspector-state';
import { nextTraceInteractionIndex, traceArrowAnchor } from './interactions';
import {
  deriveTraceHistoryCursor,
  type TracePrefetchRequestDetail,
} from './pagination-browser';
import {
  mergeTraceRows,
  shouldPrefetchTracePage,
  type TracePageDirection,
} from './trace-list';
import {
  formatTraceHoverPreview,
  formatTraceTableRow,
  isDefaultTraceTableRowVisible,
  matchesTraceTableFilters,
  traceFilterFacets,
  type TraceFilterFacet,
  type TraceFilterFacets,
} from './table-formatters';
import { sessionColorTone } from './session-colors';
import { estimateTraceCost } from '../trace-cost-estimator';

const MAX_RETAINED_ROWS = 100_000;
const PREFETCH_THRESHOLD = 25;
const ESTIMATED_ROW_HEIGHT = 44;
const OVERSCAN = 12;
const TRACE_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

type TraceFeedPayload = {
  meta?: { nextCursor?: unknown };
  rows?: TraceRecord[];
};

type TraceListTarget = {
  scroller: HTMLElement;
  content: HTMLElement;
};

type TraceListDiagnostics = {
  retained: number;
  filtered: number;
  items: number;
  mounted: number;
  range: string;
  nextCursor: string | null;
  lastMutation:
    | 'initial'
    | 'live-incremental'
    | 'rebuild'
    | 'history'
    | 'replace';
};

type VirtualTraceItem = {
  key: string;
  traceKey: string;
  rootPosition: number;
  row: TraceRecord;
  child: TraceChildRecord | null;
};

export type TraceVirtualListApi = {
  appendPage: (rows: TraceRecord[], nextCursor: string | null) => void;
  prependRows: (rows: TraceRecord[]) => void;
  replaceRows: (rows: TraceRecord[], nextCursor?: string | null) => void;
  setNextCursor: (nextCursor: string | null) => void;
  scrollToKey: (key: string) => void;
  scrollToTop: () => void;
  select: (key: string) => void;
  moveFocus: (direction: -1 | 1, hoverKey?: string) => string;
  openFocused: (hoverKey?: string) => string;
  clearSelection: () => void;
  openFilters: () => void;
  closeFilters: () => void;
  toggleFilters: () => void;
  filtersOpen: () => boolean;
  setQuery: (query: string) => void;
  query: () => string;
  diagnostics: () => TraceListDiagnostics | null;
};

type TraceWindow = Window & {
  __traceRowsByTraceId?: Map<string, TraceRecord>;
  __traceSelectedKey?: string;
  __traceKeyboardKey?: string;
  __traceVirtualList?: TraceVirtualListApi;
};

type TraceVirtualizer = Virtualizer<HTMLElement, HTMLButtonElement>;

const NO_FILTER_MATCH = '__trace-none__';
const FILTER_PREVIEW_COUNT = 10;
type MutableTraceTableFilterState = {
  query: string;
  branches: Set<string>;
  tools: Set<string>;
  nodes: Set<string>;
  routes: Set<string>;
  statuses: Set<string>;
};
const filters: MutableTraceTableFilterState = {
  query: '',
  branches: new Set(),
  tools: new Set(),
  nodes: new Set(),
  routes: new Set(),
  statuses: new Set(),
};
const expandedFilterKinds = new Set<keyof TraceFilterFacets>();
let filterSearch = '';
let filterPanelOpen = false;
let fontPreferenceInitialized = false;
let hoverOpenTimer = 0;
let hoverCloseTimer = 0;
let hoverTarget: HTMLElement | null = null;
let hoverIntentTarget: HTMLElement | null = null;
let hoverSuppressedTarget: HTMLElement | null = null;
let hoverCooldownUntil = 0;
let hoverPointerX = 0;
let hoverPointerY = 0;
let hoverLastX = 0;
let hoverLastDirection = 0;
let hoverReversals = 0;
let currentFacets: TraceFilterFacets = {
  tools: [],
  branches: [],
  nodes: [],
  routes: [],
  statuses: [],
};

class TraceVirtualListController {
  private rows: TraceRecord[];
  private visibleRows: TraceRecord[] = [];
  private filteredRows: TraceRecord[] = [];
  private items: VirtualTraceItem[] = [];
  private nextCursor: string | null;
  private lastRequestedCursor: string | null = null;
  private fetching = false;
  private requestGeneration = 0;
  private requestAbort = new AbortController();
  private scrollFrame = 0;
  private draggingScrollbar = false;
  private retryHistoryAt = 0;
  private readonly requestFromScroll = () => {
    if (this.scrollFrame || this.fetching || this.searchPending) return;
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = 0;
      const scroller = this.target.scroller;
      const underfilled = scroller.scrollHeight <= scroller.clientHeight + 1;
      this.maybeRequestNextPage(this.lastVisibleRootIndex(), underfilled);
    });
  };
  private readonly markWheelIntent = (event: WheelEvent) => {
    if (event.deltaY > 0) this.requestFromScroll();
  };
  private touchY = 0;
  private readonly markTouchStart = (event: TouchEvent) => {
    this.touchY = event.touches[0]?.clientY ?? 0;
  };
  private readonly markTouchIntent = (event: TouchEvent) => {
    const y = event.touches[0]?.clientY ?? this.touchY;
    if (y < this.touchY) this.requestFromScroll();
    this.touchY = y;
  };
  private readonly markPointerIntent = (event: PointerEvent) => {
    this.draggingScrollbar = event.target === this.target.scroller;
  };
  private readonly clearPointerIntent = () => {
    this.draggingScrollbar = false;
  };
  private readonly markKeyIntent = (event: KeyboardEvent) => {
    if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key))
      this.requestFromScroll();
  };
  private readonly handleScroll = () => {
    if (this.draggingScrollbar) this.requestFromScroll();
  };
  private searchRows: TraceRecord[] | null = null;
  private searchNextCursor: string | null = null;
  private searchQuery = '';
  private searchPending = false;
  private ownedMap = new Map<string, TraceRecord>();
  private rootKeys = new Set<string>();
  private firstFilteredPosition = 0;
  private lastMutation: TraceListDiagnostics['lastMutation'] = 'initial';
  private mountedCount = 0;
  private range = 'empty';
  private readonly virtualizer: TraceVirtualizer;
  private readonly unmount: () => void;

  constructor(
    private readonly target: TraceListTarget,
    rows: TraceRecord[],
    nextCursor: string | null,
  ) {
    this.rows = mergeTraceRows([], rows, {
      direction: 'append',
      maxRows: MAX_RETAINED_ROWS,
      selectedKey: currentSelectedRootKey(),
    });
    this.nextCursor = nextCursor;
    this.target.scroller.dataset.traceVirtualList = 'active';
    this.target.content.dataset.traceVirtualContent = '';
    this.target.content.replaceChildren();
    this.refreshItems();

    this.virtualizer = new Virtualizer(this.virtualizerOptions());
    this.unmount = this.virtualizer._didMount();
    this.virtualizer._willUpdate();
    this.replaceOwnedMap();
    this.render(this.virtualizer);
    this.target.scroller.addEventListener('wheel', this.markWheelIntent, {
      passive: true,
    });
    this.target.scroller.addEventListener('touchstart', this.markTouchStart, {
      passive: true,
    });
    this.target.scroller.addEventListener('touchmove', this.markTouchIntent, {
      passive: true,
    });
    this.target.scroller.addEventListener(
      'pointerdown',
      this.markPointerIntent,
    );
    window.addEventListener('pointerup', this.clearPointerIntent);
    window.addEventListener('pointercancel', this.clearPointerIntent);
    this.target.scroller.addEventListener('keydown', this.markKeyIntent);
    this.target.scroller.addEventListener('scroll', this.handleScroll, {
      passive: true,
    });
    this.updateHistoryState();
  }

  isMountedOn(target: TraceListTarget): boolean {
    return (
      this.target.scroller === target.scroller &&
      this.target.content === target.content &&
      this.target.content.isConnected
    );
  }

  destroy(): void {
    this.invalidateRequests();
    this.target.scroller.removeEventListener('wheel', this.markWheelIntent);
    this.target.scroller.removeEventListener('touchmove', this.markTouchIntent);
    this.target.scroller.removeEventListener('touchstart', this.markTouchStart);
    this.target.scroller.removeEventListener(
      'pointerdown',
      this.markPointerIntent,
    );
    this.target.scroller.removeEventListener('keydown', this.markKeyIntent);
    this.target.scroller.removeEventListener('scroll', this.handleScroll);
    window.removeEventListener('pointerup', this.clearPointerIntent);
    window.removeEventListener('pointercancel', this.clearPointerIntent);
    this.unmount();
    this.target.scroller.removeAttribute('data-trace-virtual-list');
    this.target.content.removeAttribute('data-trace-virtual-content');
  }

  reassertOwnership(): void {
    if (traceWindow().__traceRowsByTraceId === this.ownedMap) return;
    traceWindow().__traceRowsByTraceId = this.ownedMap;
  }

  private invalidateRequests(): void {
    this.requestGeneration += 1;
    this.requestAbort.abort();
    this.requestAbort = new AbortController();
    this.fetching = false;
    this.searchPending = false;
    this.lastRequestedCursor = null;
    cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = 0;
  }

  syncFilters(): void {
    this.invalidateRequests();
    this.refreshItems();
    this.commitItems(true);
  }

  refreshNodeLabels(): void {
    this.refreshItems();
    this.commitItems(false);
  }

  previewSearchQuery(): void {
    // Immediately display local matches and cancel stale server pages; waiting
    // for the debounce must not temporarily filter an old server result set.
    this.invalidateRequests();
    this.searchRows = null;
    this.searchNextCursor = null;
    this.refreshItems();
    this.commitItems(true);
  }

  setSearchQuery(query: string): void {
    const normalized = query.trim().toLowerCase();
    if (
      normalized === this.searchQuery &&
      (this.searchRows !== null || this.searchPending || !normalized)
    ) {
      this.syncFilters();
      return;
    }
    this.invalidateRequests();
    this.searchQuery = normalized;
    this.searchRows = null;
    this.searchNextCursor = null;
    this.searchPending = false;
    this.lastRequestedCursor = null;
    this.fetching = false;
    this.refreshItems();
    this.commitItems(true);
    if (normalized) this.requestInitialSearch(normalized);
  }

  appendPage(rows: TraceRecord[], nextCursor: string | null): void {
    this.nextCursor = nextCursor;
    this.lastRequestedCursor = null;
    this.fetching = false;
    this.setRows(rows, 'history');
  }

  prependRows(rows: TraceRecord[]): void {
    const incoming = dedupeTraceRows(rows).filter((row) => !isBatchChild(row));
    if (!incoming.length) return;
    if (this.searchRows !== null) {
      this.rows = mergeTraceRows(this.rows, incoming, {
        direction: 'prepend',
        maxRows: MAX_RETAINED_ROWS,
        selectedKey: currentSelectedRootKey(),
      });
      const matching = incoming
        .filter(isDefaultTraceTableRowVisible)
        .filter(matchesCurrentFilters);
      if (matching.length) {
        this.searchRows = mergeTraceRows(this.searchRows, matching, {
          direction: 'prepend',
          maxRows: MAX_RETAINED_ROWS,
          selectedKey: currentSelectedRootKey(),
        });
      }
      this.lastMutation = 'live-incremental';
      this.refreshItems();
      this.commitItems(false);
      return;
    }
    if (this.canIncrementallyPrepend(incoming)) {
      this.prependUniqueRows(incoming);
      return;
    }
    this.lastMutation = 'rebuild';
    this.setRows(incoming, 'prepend');
  }

  replaceRows(rows: TraceRecord[], nextCursor = this.nextCursor): void {
    this.nextCursor = nextCursor;
    this.lastRequestedCursor = null;
    this.fetching = false;
    this.rows = mergeTraceRows([], rows, {
      direction: 'append',
      maxRows: MAX_RETAINED_ROWS,
      selectedKey: currentSelectedRootKey(),
    });
    this.lastMutation = 'replace';
    this.refreshItems();
    this.commitItems(false);
  }

  setNextCursor(nextCursor: string | null): void {
    if (nextCursor !== this.nextCursor) this.lastRequestedCursor = null;
    this.nextCursor = nextCursor;
    this.updateDiagnostics();
    this.updateHistoryState();
  }

  scrollToKey(key: string): void {
    const index = this.items.findIndex((item) => item.traceKey === key);
    if (index >= 0) this.virtualizer.scrollToIndex(index, { align: 'auto' });
  }

  scrollToTop(): void {
    this.target.scroller.scrollTo({ top: 0, behavior: 'smooth' });
  }

  moveFocus(direction: -1 | 1, hoverKey = ''): string {
    if (!this.items.length) return '';
    const target = traceWindow();
    const current = traceArrowAnchor(
      hoverKey,
      currentSelectedKey(),
      target.__traceKeyboardKey || '',
      hoverKey ? 'hover' : 'keyboard',
    );
    const currentIndex = this.items.findIndex(
      (item) => item.traceKey === current,
    );
    const nextIndex = nextTraceInteractionIndex(
      this.items.length,
      currentIndex,
      direction,
    );
    const key = nextIndex >= 0 ? (this.items[nextIndex]?.traceKey ?? '') : '';
    if (!key) return '';
    target.__traceKeyboardKey = key;
    this.applyHighlightedKey(key);
    this.virtualizer.scrollToIndex(nextIndex, { align: 'auto' });
    return key;
  }

  openFocused(hoverKey = ''): string {
    const key = hoverKey || traceWindow().__traceKeyboardKey || currentSelectedKey();
    if (key) this.select(key);
    return key;
  }

  diagnostics(): TraceListDiagnostics {
    return {
      retained: this.rows.length,
      filtered: this.filteredRows.length,
      items: this.items.length,
      mounted: this.mountedCount,
      range: this.range,
      nextCursor: this.nextCursor,
      lastMutation: this.lastMutation,
    };
  }

  select(key: string): void {
    const target = traceWindow();
    const row =
      this.ownedMap.get(key) ??
      [...this.ownedMap.values()].find(
        (candidate) => stableTraceKey(candidate) === key,
      );
    if (!row) return;
    key = stableTraceKey(row) || key;
    inspectorStore.dispatch({ type: 'select', key, row });
    target.__traceSelectedKey = key;
    target.__traceKeyboardKey = key;
    const shell = document.querySelector<HTMLElement>('.trxShell');
    shell?.classList.remove('closed');
    shell?.classList.add('detail-open');
    const hash = `trace=${encodeURIComponent(key)}`;
    if (location.hash.slice(1) !== hash) {
      try {
        history.replaceState(
          null,
          '',
          `${location.pathname}${location.search}#${hash}`,
        );
      } catch {
        location.hash = hash;
      }
    }
    for (const row of this.target.content.querySelectorAll<HTMLElement>(
      '.trxRow',
    )) {
      const active = row.dataset.traceKey === key;
      row.classList.toggle('selected', active);
      row.setAttribute('aria-selected', String(active));
    }
    document.dispatchEvent(
      new CustomEvent('trace:selection-change', { detail: { key } }),
    );
  }

  clearSelection(): void {
    inspectorStore.dispatch({ type: 'clear-selection' });
    const target = traceWindow();
    target.__traceSelectedKey = '';
    target.__traceKeyboardKey = '';
    this.applyHighlightedKey('');
    document.dispatchEvent(
      new CustomEvent('trace:selection-change', { detail: { key: '' } }),
    );
  }

  private applyHighlightedKey(key: string): void {
    for (const row of this.target.content.querySelectorAll<HTMLElement>(
      '.trxRow',
    )) {
      const active = Boolean(key) && row.dataset.traceKey === key;
      row.classList.toggle('selected', active);
      row.setAttribute('aria-selected', String(active));
    }
  }

  private setRows(rows: TraceRecord[], direction: TracePageDirection): void {
    const previousHeight = this.target.scroller.scrollHeight;
    const previousTop = this.target.scroller.scrollTop;
    this.rows = mergeTraceRows(this.rows, rows, {
      direction,
      maxRows: MAX_RETAINED_ROWS,
      selectedKey: currentSelectedRootKey(),
    });
    this.lastMutation = direction === 'history' ? 'history' : 'rebuild';
    this.refreshItems();
    this.commitItems(false);
    if (direction === 'prepend' && previousTop > 0) {
      this.target.scroller.scrollTop =
        previousTop +
        Math.max(0, this.target.scroller.scrollHeight - previousHeight);
    }
  }

  private refreshItems(): void {
    const sourceRows = this.searchRows ?? this.rows;
    this.visibleRows = sourceRows.filter(isDefaultTraceTableRowVisible);
    this.filteredRows = this.visibleRows.filter(matchesCurrentFilters);
    this.firstFilteredPosition = 0;
    this.items = flattenTraceItems(this.filteredRows, 0);
  }

  private commitItems(resetScroll: boolean): void {
    this.replaceOwnedMap();
    this.virtualizer.setOptions(this.virtualizerOptions());
    this.virtualizer._willUpdate();
    this.virtualizer.measure();
    if (resetScroll) this.virtualizer.scrollToOffset(0);
    this.render(this.virtualizer);
  }

  private replaceOwnedMap(): void {
    this.ownedMap = traceMapForRows(this.visibleRows);
    this.rootKeys = traceRootKeys(this.rows);
    currentFacets = traceFilterFacets(this.visibleRows);
    ensureTraceTableControls();
    renderTraceFilterPanel();
    traceWindow().__traceRowsByTraceId = this.ownedMap;
    inspectorStore.dispatch({
      type: 'rows-replaced',
      rows: dedupeTraceRows(this.ownedMap.values()),
    });
  }

  private canIncrementallyPrepend(rows: TraceRecord[]): boolean {
    if (this.rows.length + rows.length > MAX_RETAINED_ROWS) return false;
    return rows.every((row) => {
      const key = stableTraceKey(row);
      return Boolean(key && !this.rootKeys.has(key));
    });
  }

  private prependUniqueRows(rows: TraceRecord[]): void {
    const previousHeight = this.target.scroller.scrollHeight;
    const previousTop = this.target.scroller.scrollTop;
    const visibleIncoming = rows.filter(isDefaultTraceTableRowVisible);
    const matchingRows = visibleIncoming.filter(matchesCurrentFilters);
    const firstPosition = this.firstFilteredPosition - matchingRows.length;

    this.rows = [...rows, ...this.rows];
    this.visibleRows = [...visibleIncoming, ...this.visibleRows];
    this.filteredRows = [...matchingRows, ...this.filteredRows];
    this.items = [
      ...flattenTraceItems(matchingRows, firstPosition),
      ...this.items,
    ];
    this.firstFilteredPosition = firstPosition;
    for (const row of rows) this.rootKeys.add(stableTraceKey(row));
    addTraceRowsToMap(this.ownedMap, visibleIncoming);
    currentFacets = mergeTraceFilterFacets(
      currentFacets,
      traceFilterFacets(visibleIncoming),
    );
    ensureTraceTableControls();
    renderTraceFilterPanel();
    traceWindow().__traceRowsByTraceId = this.ownedMap;
    inspectorStore.dispatch({ type: 'rows-added', rows: visibleIncoming });

    this.lastMutation = 'live-incremental';
    this.virtualizer.setOptions(this.virtualizerOptions());
    this.virtualizer._willUpdate();
    this.virtualizer.measure();
    this.render(this.virtualizer);
    if (previousTop > 0) {
      this.target.scroller.scrollTop =
        previousTop +
        Math.max(0, this.target.scroller.scrollHeight - previousHeight);
    }
  }

  private virtualizerOptions(): VirtualizerOptions<
    HTMLElement,
    HTMLButtonElement
  > {
    return {
      count: this.items.length,
      getScrollElement: () => this.target.scroller,
      estimateSize: () => ESTIMATED_ROW_HEIGHT,
      getItemKey: (index) => this.items[index]?.key ?? index,
      overscan: OVERSCAN,
      scrollMargin: this.target.content.offsetTop,
      observeElementRect,
      observeElementOffset,
      scrollToFn: elementScroll,
      onChange: (instance) => this.render(instance),
    };
  }

  private render(instance: TraceVirtualizer): void {
    const virtualItems = instance.getVirtualItems();
    const fragment = document.createDocumentFragment();
    const selectedKey = currentHighlightedKey();
    const scrollMargin = instance.options.scrollMargin ?? 0;

    for (const virtualItem of virtualItems) {
      const item = this.items[virtualItem.index];
      if (!item) continue;
      fragment.append(
        createTraceRow(item, virtualItem, selectedKey, scrollMargin),
      );
    }

    this.target.content.style.height = `${Math.max(
      0,
      Math.ceil(instance.getTotalSize() - scrollMargin),
    )}px`;
    this.target.content.replaceChildren(fragment);
    this.mountedCount = virtualItems.length;
    const first = virtualItems.at(0)?.index;
    const last = virtualItems.at(-1)?.index;
    this.range =
      first === undefined || last === undefined ? 'empty' : `${first}-${last}`;
    this.updateDiagnostics();
    this.updateFooter(this.firstVisibleRootIndex(virtualItems));
    this.updateHistoryState();
  }

  private updateHistoryState(): void {
    this.target.scroller.setAttribute(
      'aria-busy',
      String(this.fetching || this.searchPending),
    );
  }

  private updateDiagnostics(): void {
    this.target.scroller.dataset.traceRetained = String(this.rows.length);
    this.target.scroller.dataset.traceTotal = String(this.visibleRows.length);
    this.target.scroller.dataset.traceFiltered = String(
      this.filteredRows.length,
    );
    this.target.scroller.dataset.traceItems = String(this.items.length);
    this.target.scroller.dataset.traceMounted = String(this.mountedCount);
    this.target.scroller.dataset.traceRange = this.range;
    this.target.scroller.dataset.traceNextCursor = this.nextCursor ?? '';
  }

  private updateFooter(firstVisibleRootIndex: number | null): void {
    const footer = this.target.scroller
      .closest('.trxTablePane')
      ?.querySelector<HTMLElement>('.trxFooter');
    if (!footer) return;
    prepareTraceFooter(footer);
    footer.dataset.traceVirtualFooter = '';
    const count = footer.querySelector<HTMLElement>('[data-trace-count]');
    if (count) count.textContent = String(this.visibleRows.length);
    const scrollTop = footer.querySelector<HTMLButtonElement>(
      '[data-trace-scroll-top]',
    );
    if (scrollTop) {
      scrollTop.hidden =
        firstVisibleRootIndex === null || firstVisibleRootIndex < 100;
    }
  }

  private firstVisibleRootIndex(
    virtualItems = this.virtualizer.getVirtualItems(),
  ): number | null {
    const scrollTop = this.target.scroller.scrollTop;
    const visible =
      virtualItems.find((item) => item.end > scrollTop) ?? virtualItems.at(0);
    const position = visible
      ? this.items[visible.index]?.rootPosition
      : undefined;
    return position === undefined
      ? null
      : position - this.firstFilteredPosition;
  }

  private lastVisibleRootIndex(
    virtualItems = this.virtualizer.getVirtualItems(),
  ): number | null {
    const itemIndex = virtualItems.at(-1)?.index;
    const position =
      itemIndex === undefined ? undefined : this.items[itemIndex]?.rootPosition;
    return position === undefined
      ? null
      : position - this.firstFilteredPosition;
  }

  private requestInitialSearch(query: string): void {
    const generation = this.requestGeneration;
    this.searchPending = true;
    this.updateHistoryState();
    this.target.scroller.dataset.traceSearch = 'loading';
    const event = new CustomEvent<TracePrefetchRequestDetail>(
      'trace:prefetch-request',
      {
        cancelable: true,
        detail: {
          cursor: 'latest',
          signal: this.requestAbort.signal,
          query,
          rowCount: this.rows.length,
          lastVirtualIndex: -1,
          accept: (rows, nextCursor) => {
            if (
              this.searchQuery !== query ||
              generation !== this.requestGeneration
            )
              return;
            this.searchPending = false;
            this.searchRows = mergeTraceRows([], rows, {
              direction: 'append',
              maxRows: MAX_RETAINED_ROWS,
              selectedKey: currentSelectedRootKey(),
            });
            this.searchNextCursor = nextCursor;
            this.lastRequestedCursor = null;
            this.target.scroller.dataset.traceSearch = 'ready';
            this.refreshItems();
            this.commitItems(true);
          },
          fail: () => {
            if (
              this.searchQuery !== query ||
              generation !== this.requestGeneration
            )
              return;
            this.searchPending = false;
            this.target.scroller.dataset.traceSearch = 'failed';
            this.updateHistoryState();
          },
        },
      },
    );
    document.dispatchEvent(event);
    queueMicrotask(() => {
      if (
        this.searchQuery !== query ||
        generation !== this.requestGeneration ||
        !this.searchPending
      )
        return;
      if (!event.defaultPrevented) {
        this.searchPending = false;
        this.target.scroller.dataset.traceSearch = 'unhandled';
        this.updateHistoryState();
      }
    });
  }

  private appendSearchPage(
    rows: TraceRecord[],
    nextCursor: string | null,
  ): void {
    this.searchNextCursor = nextCursor;
    this.lastRequestedCursor = null;
    this.fetching = false;
    this.searchRows = mergeTraceRows(this.searchRows ?? [], rows, {
      direction: 'history',
      maxRows: MAX_RETAINED_ROWS,
      selectedKey: currentSelectedRootKey(),
    });
    this.lastMutation = 'history';
    this.refreshItems();
    this.commitItems(false);
  }

  private maybeRequestNextPage(
    lastVirtualIndex: number | null,
    explicit = false,
  ): void {
    if (this.searchPending || Date.now() < this.retryHistoryAt) return;
    const searchActive = this.searchRows !== null;
    const nextCursor = searchActive ? this.searchNextCursor : this.nextCursor;
    if (
      nextCursor === this.lastRequestedCursor ||
      (!explicit &&
        !shouldPrefetchTracePage({
          lastVirtualIndex,
          rowCount: this.filteredRows.length,
          threshold: PREFETCH_THRESHOLD,
          nextCursor,
          fetching: this.fetching,
        })) ||
      this.fetching
    )
      return;

    const cursor = nextCursor;
    if (!cursor) return;
    const generation = this.requestGeneration;
    this.lastRequestedCursor = cursor;
    this.fetching = true;
    this.updateHistoryState();
    this.target.scroller.dataset.tracePrefetch = 'requested';
    const event = new CustomEvent<TracePrefetchRequestDetail>(
      'trace:prefetch-request',
      {
        cancelable: true,
        detail: {
          cursor,
          signal: this.requestAbort.signal,
          ...(searchActive ? { query: this.searchQuery } : {}),
          rowCount: this.visibleRows.length,
          lastVirtualIndex: lastVirtualIndex ?? -1,
          accept: (rows, cursorAfterPage) => {
            if (generation !== this.requestGeneration) return;
            if (searchActive) this.appendSearchPage(rows, cursorAfterPage);
            else this.appendPage(rows, cursorAfterPage);
          },
          fail: () => {
            if (generation !== this.requestGeneration) return;
            this.fetching = false;
            this.lastRequestedCursor = null;
            this.retryHistoryAt = Date.now() + 15_000;
            this.target.scroller.dataset.tracePrefetch = 'failed';
            this.updateHistoryState();
          },
        },
      },
    );
    document.dispatchEvent(event);
    queueMicrotask(() => {
      if (!this.fetching || generation !== this.requestGeneration) return;
      if (!event.defaultPrevented) this.fetching = false;
      this.target.scroller.dataset.tracePrefetch = event.defaultPrevented
        ? 'handled'
        : 'unhandled';
      this.updateHistoryState();
    });
  }
}

function flattenTraceItems(
  rows: TraceRecord[],
  startRootPosition = 0,
): VirtualTraceItem[] {
  const items: VirtualTraceItem[] = [];
  rows.forEach((row, index) => {
    const rootPosition = startRootPosition + index;
    const traceKey = stableTraceKey(row);
    items.push({
      key: `${traceKey}::trace`,
      traceKey,
      rootPosition,
      row,
      child: null,
    });
    for (const child of childTraceRecords(row)) {
      items.push({
        key: `${traceKey}::${child.__tracePath}`,
        traceKey: stableTraceKey(child),
        rootPosition,
        row,
        child,
      });
    }
  });
  return items;
}

function createTraceRow(
  item: VirtualTraceItem,
  virtualItem: VirtualItem,
  selectedKey: string,
  scrollMargin: number,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.className = item.child
    ? `trxRow trxNestedRow depth-${item.child.__traceDepth}`
    : 'trxRow';
  button.type = 'button';
  button.dataset.traceKey = item.traceKey;
  button.dataset.rowKey = item.key;
  button.dataset.virtualIndex = String(virtualItem.index);
  if (item.child) button.dataset.operationPath = item.child.__tracePath;
  const formatted = formatTraceTableRow(item.child ?? item.row);
  button.classList.toggle('is-error', formatted.isError);
  button.dataset.status = formatted.statusLabel;
  button.setAttribute('aria-selected', String(item.traceKey === selectedKey));
  button.classList.toggle('selected', item.traceKey === selectedKey);
  button.style.transform = `translateY(${Math.round(
    virtualItem.start - scrollMargin,
  )}px)`;

  if (item.child) appendChildCells(button, item.row, item.child);
  else appendRootCells(button, item.row);
  return button;
}

function appendRootCells(button: HTMLElement, row: TraceRecord): void {
  const branch = branchName(row);
  const formatted = formatTraceTableRow(row);
  const status = formatted.statusLabel;
  const sourceTool = clean(row.name ?? row.traceName ?? row.tool) || 'trace';
  applySessionColor(button, branch);

  appendCell(button, '', '', (cell) => {
    const check = document.createElement('span');
    check.className = 'trxCheck';
    cell.append(check);
  });
  appendCell(button, 'trxStart mono', formatTraceTime(row));
  appendCell(button, 'trxToolCell', '', (cell) => {
    setTraceTooltip(cell, `${formatted.toolLabel} · stored as ${sourceTool}`);
    const icon = document.createElement('span');
    icon.className = `trxToolIcon ${status}`;
    icon.textContent = '✤';
    const name = document.createElement('span');
    name.className = 'trxToolName';
    name.textContent = formatted.toolLabel;
    cell.append(icon, name);
  });
  appendCell(button, 'trxLatency', formatDuration(row.durationMs, row.latency));
  appendTokenCell(button, row);
  appendCell(
    button,
    'trxBranch',
    '',
    (cell) => {
      appendSessionLabel(cell, sessionPresentation(row));
      setTraceTooltip(cell, branch);
      applySessionColor(cell, branch);
      cell.dataset.traceSessionFilter = branch;
      cell.setAttribute('role', 'button');
      cell.setAttribute('aria-label', 'Filter to session ' + branch);
      cell.tabIndex = 0;
    },
  );
  appendCell(button, 'trxJson trxInputCell', formatted.inputLabel, (cell) => {
    setTraceTooltip(cell, formatTraceHoverPreview(row, 'input', formatted.inputLabel));
  });
  appendCell(button, 'trxJson trxOutputCell', formatted.outputLabel, (cell) =>
    setTraceTooltip(cell, formatTraceHoverPreview(row, 'output', formatted.outputLabel)),
  );
  appendNodeCell(
    button,
    formatted.nodeLabel,
    formatted.routeLabel,
    formatted.nodeId,
  );
  appendCell(button, 'trxJson trxTraceCell', itemTraceId(row));
  appendStatusCell(button, status);
  appendCell(button, 'trxCost', traceCostLabel(row));
}

function appendChildCells(
  button: HTMLElement,
  parent: TraceRecord,
  child: TraceChildRecord,
): void {
  const branch = branchName(parent);
  const formatted = formatTraceTableRow(child);
  const status = formatted.statusLabel;
  const sourceTool = clean(child.tool ?? child.name ?? child.label) || 'child';
  button.style.setProperty('--depth', String(child.__traceDepth));
  applySessionColor(button, branch);

  appendCell(button, 'trxTreeCell', '');
  appendCell(button, 'trxStart mono', '');
  appendCell(button, 'trxToolCell trxNestedToolCell', '', (cell) => {
    const connector = document.createElement('span');
    connector.className = 'trxNestedConnector';
    connector.setAttribute('aria-hidden', 'true');
    connector.textContent = '->';
    const name = document.createElement('span');
    name.className = 'trxToolName';
    name.textContent = formatted.toolLabel;
    setTraceTooltip(
      cell,
      `${formatted.toolLabel} · batch step stored as ${sourceTool}`,
    );
    cell.append(connector, name);
  });
  appendCell(
    button,
    'trxLatency',
    formatDuration(child.durationMs, child.latency),
  );
  appendTokenCell(button, child);
  appendCell(
    button,
    'trxBranch',
    '',
    (cell) => {
      appendSessionLabel(cell, sessionPresentation(parent));
      setTraceTooltip(cell, branch);
      applySessionColor(cell, branch);
      cell.dataset.traceSessionFilter = branch;
      cell.setAttribute('role', 'button');
      cell.setAttribute('aria-label', 'Filter to session ' + branch);
      cell.tabIndex = 0;
    },
  );
  appendCell(button, 'trxJson trxInputCell', formatted.inputLabel, (cell) => {
    setTraceTooltip(cell, formatTraceHoverPreview(child, 'input', formatted.inputLabel));
  });
  appendCell(button, 'trxJson trxOutputCell', formatted.outputLabel, (cell) =>
    setTraceTooltip(cell, formatTraceHoverPreview(child, 'output', formatted.outputLabel)),
  );
  appendNodeCell(
    button,
    formatted.nodeLabel,
    formatted.routeLabel,
    formatted.nodeId,
  );
  appendCell(button, 'trxJson trxTraceCell', clean(child.traceId));
  appendStatusCell(button, status);
  appendCell(button, 'trxCost', traceCostLabel(child));
}

function appendTokenCell(button: HTMLElement, row: TraceRecord): void {
  const usage = traceTokenUsage(row).total;
  appendCell(button, 'trxTokens', formatTokenCount(usage), (cell) => {
    setTraceTooltip(cell, usage.value === null
      ? 'Token count was not recorded for this call. New calls save their payload counters.'
      : `${usage.value.toLocaleString('en-US')} saved payload tokens`);
  });
}

function appendNodeCell(
  row: HTMLElement,
  nodeLabel: string,
  routeLabel: string,
  nodeId: string,
): void {
  appendCell(row, 'trxNode', '', (cell) => {
    const name = document.createElement('span');
    name.className = 'trxNodeName';
    name.textContent = nodeLabel || 'Not recorded';
    cell.append(name);
    setTraceTooltip(
      cell,
      [nodeLabel, routeLabel, nodeId].filter(Boolean).join(' · ') ||
        'Node identity was not recorded for this call.',
    );
  });
}

function appendCell(
  row: HTMLElement,
  className: string,
  text: string,
  decorate?: (cell: HTMLDivElement) => void,
): void {
  const cell = document.createElement('div');
  if (className) cell.className = className;
  if (text) cell.textContent = text;
  decorate?.(cell);
  row.append(cell);
}

function setTraceTooltip(cell: HTMLElement, value: string): void {
  const text = value.trim();
  if (!text) return;
  cell.dataset.traceTooltip = text;
}

function ensureTraceTableControls(): void {
  if (!fontPreferenceInitialized) {
    document.documentElement.classList.add('trace-system-font');
    fontPreferenceInitialized = true;
  }

  const pane = document.querySelector<HTMLElement>('.trxTablePane');
  if (!pane) return;
  let panel = pane.querySelector<HTMLElement>('.trxFilterPanel');
  if (!panel) {
    panel = document.createElement('aside');
    panel.className = 'trxFilterPanel';
    panel.setAttribute('aria-label', 'Trace filters');
    panel.innerHTML = `<header class="trxFilterHeader"><div><span>Filters</span><strong>Trace view</strong></div><div class="trxFilterHeaderActions"><button type="button" data-trace-font-toggle aria-label="Use original trace font" aria-pressed="true">Aa</button></div></header><label class="trxFilterSearch"><span aria-hidden="true"><svg viewBox="0 0 16 16" width="13" height="13"><circle cx="7" cy="7" r="4.25" fill="none" stroke="currentColor" stroke-width="1.5"></circle><path d="m10.2 10.2 3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg></span><input type="search" data-filter-search placeholder="Search filter values" aria-label="Search filter values"></label><div class="trxFilterContent" data-trace-filter-content></div><footer><button type="button" data-clear-filters>Clear filters</button><button type="button" data-trace-filter-close aria-label="Close filters">×</button></footer>`;
    pane.append(panel);
  }
  panel.hidden = !filterPanelOpen;
  pane.classList.toggle('trace-filters-open', filterPanelOpen);
  const fontButton = panel.querySelector<HTMLButtonElement>(
    '[data-trace-font-toggle]',
  );
  if (fontButton) {
    const systemFont =
      document.documentElement.classList.contains('trace-system-font');
    fontButton.setAttribute('aria-pressed', String(systemFont));
    fontButton.setAttribute(
      'aria-label',
      systemFont ? 'Use original trace font' : 'Use system font',
    );
    fontButton.title = fontButton.getAttribute('aria-label') ?? '';
  }
}

function syncActiveSessionChip(): void {
  const chip = document.querySelector<HTMLButtonElement>('[data-trace-active-session]');
  if (!chip) return;
  const active = filters.branches.size === 1 ? [...filters.branches][0] : '';
  chip.hidden = !active || active === NO_FILTER_MATCH;
  if (!chip.hidden) {
    chip.textContent = '×  ' + sessionLabelText(formatSessionIdentity(active));
    chip.setAttribute('aria-label', 'Clear session filter: ' + active);
    chip.title = 'Show all sessions';
  }
}

function renderTraceFilterPanel(): void {
  const panel = document.querySelector<HTMLElement>('.trxFilterPanel');
  const content = panel?.querySelector<HTMLElement>(
    '[data-trace-filter-content]',
  );
  if (!panel || !content) return;
  syncActiveSessionChip();
  const fragment = document.createDocumentFragment();
  fragment.append(
    createFilterSection('tools', 'Tools', currentFacets.tools),
    createFilterSection('branches', 'Sessions', currentFacets.branches),
    createFilterSection('nodes', 'Nodes', currentFacets.nodes),
    createFilterSection('routes', 'Routing', currentFacets.routes),
    createFilterSection('statuses', 'Status', currentFacets.statuses),
  );
  content.replaceChildren(fragment);
  const input = panel.querySelector<HTMLInputElement>('[data-filter-search]');
  if (input && input.value !== filterSearch) input.value = filterSearch;
}

function createFilterSection(
  kind: keyof TraceFilterFacets,
  title: string,
  facets: TraceFilterFacet[],
): HTMLElement {
  const section = document.createElement('section');
  section.className = 'trxFilterSection';
  section.dataset.filterSection = kind;
  const heading = document.createElement('h3');
  heading.textContent = title;
  section.append(heading);
  const query = filterSearch.trim().toLowerCase();
  const matching = query
    ? facets.filter((facet) => facet.value.toLowerCase().includes(query) || (kind === 'branches' && sessionLabelText(formatSessionIdentity(facet.value)).toLowerCase().includes(query)))
    : facets;
  const expanded = expandedFilterKinds.has(kind) || Boolean(query);
  const visible = expanded ? matching : matching.slice(0, FILTER_PREVIEW_COUNT);
  const selected = filterSet(kind);
  const allSelected = selected.size === 0;
  const list = document.createElement('div');
  list.className = 'trxFilterValues';
  for (const facet of visible) {
    const row = document.createElement('div');
    row.className = 'trxFilterValue';
    row.dataset.traceFilterValue = facet.value;
    row.dataset.traceFilterKind = kind;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.tabIndex = -1;
    checkbox.checked = allSelected || selected.has(facet.value);
    checkbox.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    if (kind === 'branches') {
      appendSessionLabel(label, formatSessionIdentity(facet.value));
      label.title = facet.value;
    } else label.textContent = facet.value;
    const count = document.createElement('small');
    count.textContent = String(facet.count);
    const only = document.createElement('button');
    only.type = 'button';
    only.textContent = 'Only';
    only.dataset.traceFilterOnly = facet.value;
    only.dataset.traceFilterKind = kind;
    only.setAttribute('aria-label', `Only show ${facet.value}`);
    row.append(checkbox, label, only, count);
    list.append(row);
  }
  section.append(list);
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.className = 'trxFilterEmpty';
    empty.textContent = 'No matching values';
    section.append(empty);
  }
  if (!query && matching.length > FILTER_PREVIEW_COUNT) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'trxFilterMore';
    more.dataset.traceFilterMore = kind;
    more.textContent = expanded
      ? 'Show fewer'
      : `Show ${matching.length - FILTER_PREVIEW_COUNT} more`;
    section.append(more);
  }
  return section;
}

function filterSet(kind: keyof TraceFilterFacets): Set<string> {
  return filters[kind];
}

function toggleFilterValue(kind: keyof TraceFilterFacets, value: string): void {
  const selected = filterSet(kind);
  const available = currentFacets[kind].map((facet) => facet.value);
  if (selected.size === 0) {
    for (const facetValue of available) selected.add(facetValue);
    selected.delete(value);
  } else if (selected.has(NO_FILTER_MATCH)) {
    selected.clear();
    selected.add(value);
  } else if (selected.has(value)) {
    selected.delete(value);
  } else {
    selected.add(value);
  }
  if (selected.size === 0) selected.add(NO_FILTER_MATCH);
  if (
    available.length &&
    available.every((facetValue) => selected.has(facetValue))
  ) {
    selected.clear();
  }
}

function showOnlyFilterValue(
  kind: keyof TraceFilterFacets,
  value: string,
): void {
  const selected = filterSet(kind);
  selected.clear();
  selected.add(value);
}

function matchesCurrentFilters(row: TraceRecord): boolean {
  return matchesTraceTableFilters(row, filters);
}

function formatCompact(value: unknown): string {
  const parsed = Number(value ?? 0);
  if (!Number.isFinite(parsed)) return '0';
  if (Math.abs(parsed) >= 1_000_000)
    return `${(parsed / 1_000_000).toFixed(2)}M`;
  if (Math.abs(parsed) >= 1_000) return `${(parsed / 1_000).toFixed(1)}K`;
  return String(Math.round(parsed));
}

function formatTraceTime(row: TraceRecord): string {
  const raw = clean(row.displayTime ?? row.time ?? row.startTime);
  if (!raw) return '—';
  if (/^\d{2}:\d{2}:\d{2}$/.test(raw)) return raw;
  if (/^\d{2}:\d{2}$/.test(raw)) return `${raw}:00`;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  const parts = TRACE_TIME_FORMATTER.formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '--';
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '--';
  const second = parts.find((part) => part.type === 'second')?.value ?? '--';
  return `${hour === '24' ? '00' : hour}:${minute}:${second}`;
}

function formatDuration(value: unknown, fallback: unknown): string {
  const duration = Number(value ?? Number.NaN);
  if (!Number.isFinite(duration)) return clean(fallback) || '—';
  if (duration >= 60_000) return `${(duration / 60_000).toFixed(1)}m`;
  if (duration >= 1_000) return `${(duration / 1_000).toFixed(2)}s`;
  return `${Math.round(duration)}ms`;
}

function itemTraceId(row: TraceRecord): string {
  return clean(row.traceId ?? row.trace ?? stableTraceKey(row));
}

function sessionLabelText(label: SessionPresentation): string {
  return label.stream ? `${label.stream} · ${label.title}` : label.title;
}

function appendSessionLabel(cell: HTMLElement, label: SessionPresentation): void {
  if (label.stream) {
    const stream = document.createElement('span');
    stream.className = 'trxSessionStream';
    stream.textContent = `${label.stream} · `;
    cell.append(stream);
  }
  const title = document.createElement('span');
  title.className = 'trxSessionTitle';
  title.textContent = label.title;
  cell.append(title);
}

function applySessionColor(element: HTMLElement, value: string): void {
  const tone = sessionColorTone(value);
  if (!tone) return;
  element.style.setProperty('--branch-color', tone.dark);
  element.style.setProperty('--branch-color-dark', tone.dark);
  element.style.setProperty('--branch-color-light', tone.light);
}

function appendStatusCell(row: HTMLElement, status: string): void {
  appendCell(row, '', '', (cell) => {
    const badge = document.createElement('span');
    badge.className = `trxStatus ${status}`;
    badge.textContent = status;
    cell.append(badge);
  });
}

function traceCostLabel(row: TraceRecord): string {
  const stored = clean(row.costLabel);
  if (stored && stored !== '$0.0000') return stored;
  const estimate = estimateTraceCost({
    tool: clean(row.name ?? row.traceName ?? row.tool ?? row.label),
    model: clean(row.model),
    provider: clean(row.provider),
    inputTokens: number(row.inputTokens),
    outputTokens: number(row.outputTokens),
    totalTokens: totalTokens(row),
    rawInputJson: costPayload(
      row.rawResolvedInputJson ?? row.rawInputJson ?? row.input,
    ),
    rawResolvedInputJson: costPayload(
      row.rawResolvedInputJson ?? row.resolvedInput,
    ),
    rawResultJson: costPayload(row.rawResultJson ?? row.result ?? row.data),
  });
  return estimate?.costLabel ?? '—';
}

function costPayload(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined || value === null) return '';
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function traceWindow(): TraceWindow {
  return window as TraceWindow;
}

function currentSelectedKey(): string {
  return inspectorStore.getSnapshot().selectedKey;
}

function currentHighlightedKey(): string {
  return traceWindow().__traceKeyboardKey || currentSelectedKey();
}

function prepareTraceFooter(footer: HTMLElement): void {
  if (footer.dataset.traceFooterPrepared === 'true') return;
  const liveStatus = footer.querySelector('[data-trace-live-status]');
  footer.replaceChildren();
  const filtersButton = document.createElement('button');
  filtersButton.type = 'button';
  filtersButton.dataset.showFilters = '';
  filtersButton.textContent = 'filters';
  const filterActions = document.createElement('div');
  filterActions.className = 'trxFooterFilterActions';
  const sessionChip = document.createElement('button');
  sessionChip.type = 'button';
  sessionChip.dataset.traceActiveSession = '';
  sessionChip.hidden = true;
  filterActions.append(filtersButton, sessionChip);
  const count = document.createElement('span');
  count.className = 'trxTraceTotal';
  const value = document.createElement('b');
  value.dataset.traceCount = '';
  value.textContent = '0';
  count.append(value, ' traces');
  if (liveStatus) count.append(liveStatus);
  const scrollTop = document.createElement('button');
  scrollTop.type = 'button';
  scrollTop.dataset.traceScrollTop = '';
  scrollTop.textContent = 'Scroll to top';
  scrollTop.setAttribute('aria-label', 'Scroll trace history to top');
  scrollTop.hidden = true;
  footer.append(filterActions, count, scrollTop);
  footer.dataset.traceFooterPrepared = 'true';
  syncActiveSessionChip();
}

function currentSelectedRootKey(): string {
  const key = currentSelectedKey();
  if (!key) return '';
  const selected = traceWindow().__traceRowsByTraceId?.get(key);
  return selected ? traceParentKey(selected) : key;
}

function initialRows(): TraceRecord[] {
  const map = traceWindow().__traceRowsByTraceId;
  if (map instanceof Map)
    return dedupeTraceRows(map.values()).filter((row) => !isBatchChild(row));
  return dedupeTraceRows(seedPayload().rows ?? []);
}

function initialCursor(rows: TraceRecord[]): string | null {
  const meta = seedPayload().meta;
  if (meta && Object.hasOwn(meta, 'nextCursor')) {
    const value = meta.nextCursor;
    return deriveTraceHistoryCursor(
      rows,
      typeof value === 'string' ? value : null,
    );
  }
  return deriveTraceHistoryCursor(rows);
}

function seedPayload(): TraceFeedPayload {
  const seed = document.getElementById('trace-seed-data');
  if (!seed?.textContent) return {};
  try {
    return JSON.parse(seed.textContent) as TraceFeedPayload;
  } catch {
    return {};
  }
}

function traceMapForRows(rows: TraceRecord[]): Map<string, TraceRecord> {
  const map = new Map<string, TraceRecord>();
  addTraceRowsToMap(map, rows);
  return map;
}

function addTraceRowsToMap(
  map: Map<string, TraceRecord>,
  rows: Iterable<TraceRecord>,
): void {
  for (const row of rows) {
    const stableKey = stableTraceKey(row);
    if (stableKey) map.set(stableKey, row);
    const traceId = clean(row.traceId ?? row.trace);
    if (traceId) map.set(traceId, row);
    for (const child of childTraceRecords(row)) {
      const childKey = stableTraceKey(child);
      if (childKey) map.set(childKey, child);
      const childTraceId = clean(child.traceId ?? child.trace);
      if (childTraceId && !map.has(childTraceId)) map.set(childTraceId, child);
    }
  }
}

function traceRootKeys(rows: Iterable<TraceRecord>): Set<string> {
  return new Set(
    [...rows].map(stableTraceKey).filter((key): key is string => Boolean(key)),
  );
}

function mergeTraceFilterFacets(
  current: TraceFilterFacets,
  incoming: TraceFilterFacets,
): TraceFilterFacets {
  return {
    tools: mergeFacetList(current.tools, incoming.tools),
    branches: mergeFacetList(current.branches, incoming.branches),
    nodes: mergeFacetList(current.nodes, incoming.nodes),
    routes: mergeFacetList(current.routes, incoming.routes),
    statuses: mergeFacetList(current.statuses, incoming.statuses),
  };
}

function mergeFacetList(
  current: TraceFilterFacet[],
  incoming: TraceFilterFacet[],
): TraceFilterFacet[] {
  const counts = new Map(current.map(({ value, count }) => [value, count]));
  for (const { value, count } of incoming) {
    counts.set(value, (counts.get(value) ?? 0) + count);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

function findTraceListTarget(): TraceListTarget | null {
  const explicit = document.querySelector<HTMLElement>(
    '[data-trace-virtual-list]',
  );
  if (explicit) {
    let content = explicit.querySelector<HTMLElement>(
      '[data-trace-virtual-content]',
    );
    if (!content) {
      content = document.createElement('div');
      explicit.append(content);
    }
    return { scroller: explicit, content };
  }

  const content = document.querySelector<HTMLElement>('[data-trace-rows]');
  const scroller = content?.closest<HTMLElement>('.trxTableScroll');
  return content && scroller ? { scroller, content } : null;
}

function resetFilters(): void {
  filters.query = '';
  filters.branches.clear();
  filters.tools.clear();
  filters.nodes.clear();
  filters.routes.clear();
  filters.statuses.clear();
  filterSearch = '';
  expandedFilterKinds.clear();
  for (const input of document.querySelectorAll<HTMLInputElement>(
    '[data-search], [data-filter-search]',
  )) {
    input.value = '';
  }
}

function filterKind(value: string | undefined): keyof TraceFilterFacets | null {
  return value === 'tools' ||
    value === 'branches' ||
    value === 'nodes' ||
    value === 'routes' ||
    value === 'statuses'
    ? value
    : null;
}

function ensureTraceHoverCard(): HTMLElement {
  let card = document.querySelector<HTMLElement>('.trxHoverCard');
  if (card) return card;
  card = document.createElement('div');
  card.className = 'trxHoverCard';
  card.id = 'trace-hover-detail';
  card.setAttribute('role', 'tooltip');
  card.hidden = true;
  document.body.append(card);
  return card;
}

function showTraceHoverCard(target: HTMLElement): void {
  if (
    !target.isConnected ||
    target === hoverSuppressedTarget ||
    performance.now() < hoverCooldownUntil
  ) return;
  const text = target.dataset.traceTooltip;
  if (!text) return;
  const rect = target.getBoundingClientRect();
  const list = target.closest<HTMLElement>('[data-trace-virtual-list]');
  const bounds = list?.getBoundingClientRect();
  // Virtual rows can leave the viewport while the pointer stays stationary.
  // Never pin a tooltip to the top-left for an off-screen former hover target.
  if (
    rect.bottom <= 0 || rect.top >= innerHeight ||
    rect.right <= 0 || rect.left >= innerWidth ||
    (bounds && (rect.bottom <= bounds.top || rect.top >= bounds.bottom))
  ) return;
  const card = ensureTraceHoverCard();
  card.textContent = text;
  hoverTarget = target;
  target.setAttribute('aria-describedby', card.id);
  card.hidden = false;
  const left = Math.max(
    12,
    Math.min(rect.left, window.innerWidth - card.offsetWidth - 12),
  );
  const below = rect.bottom + 8;
  const above = rect.top - card.offsetHeight - 8;
  const top = below + card.offsetHeight < window.innerHeight - 12
    ? below
    : above >= 12
      ? above
      : Math.max(12, Math.min(rect.top, window.innerHeight - card.offsetHeight - 12));
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
}

function hideTraceHoverCard(): void {
  const card = document.querySelector<HTMLElement>('.trxHoverCard');
  if (card) card.hidden = true;
  hoverTarget?.removeAttribute('aria-describedby');
  hoverTarget = null;
}

function dismissTraceHoverCard(suppress = false): void {
  window.clearTimeout(hoverOpenTimer);
  window.clearTimeout(hoverCloseTimer);
  if (suppress) {
    hoverSuppressedTarget = hoverTarget ?? hoverIntentTarget;
    hoverCooldownUntil = performance.now() + 480;
  }
  hideTraceHoverCard();
}

function scheduleTraceHoverOpen(target: HTMLElement, event: PointerEvent): void {
  window.clearTimeout(hoverOpenTimer);
  window.clearTimeout(hoverCloseTimer);
  if (target === hoverSuppressedTarget || performance.now() < hoverCooldownUntil) return;
  if (hoverTarget === target && !ensureTraceHoverCard().hidden) return;
  if (hoverIntentTarget !== target) {
    hoverIntentTarget = target;
    hoverPointerX = event.clientX;
    hoverPointerY = event.clientY;
    hoverLastX = event.clientX;
    hoverLastDirection = 0;
    hoverReversals = 0;
  }
  hoverOpenTimer = window.setTimeout(() => showTraceHoverCard(target), 850);
}

function scheduleTraceHoverClose(): void {
  window.clearTimeout(hoverOpenTimer);
  window.clearTimeout(hoverCloseTimer);
  hoverCloseTimer = window.setTimeout(hideTraceHoverCard, 180);
}

export function installTraceVirtualList(): () => void {
  let controller: TraceVirtualListController | null = null;
  let pendingReplacement: {
    rows: TraceRecord[];
    nextCursor?: string | null;
  } | null = null;
  let scheduled = false;
  let searchTimer = 0;
  let pendingLiveRows: TraceRecord[] = [];

  // Registry labels apply to old traces too; recorded IDs and route metadata
  // are untouched. A failed snapshot must not break trace history.
  const refreshNodeNames = () => {
    void fetch('/gateway/nodes/snapshot', {
      credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' },
    }).then(async (response) => {
      if (!response.ok) return;
      const snapshot: unknown = await response.json();
      if (typeof snapshot !== 'object' || snapshot === null || !('nodes' in snapshot) || !Array.isArray(snapshot.nodes)) return;
      setTraceNodeDisplayNames(snapshot.nodes);
      controller?.refreshNodeLabels();
    }).catch(() => {
      // The trace's recorded friendly name remains usable offline.
    });
  };
  refreshNodeNames();
  window.addEventListener('focus', refreshNodeNames);

  const applyQuery = (query: string) => {
    const normalized = query.trim().toLowerCase();
    filters.query = normalized;
    controller?.previewSearchQuery();
    window.clearTimeout(searchTimer);
    // One character is too broad to search the entire history; filter the
    // current memory window immediately and defer SQLite until two characters.
    if (normalized.length < 2) {
      controller?.setSearchQuery('');
      return;
    }
    searchTimer = window.setTimeout(() => {
      controller?.setSearchQuery(normalized);
    }, 240);
  };

  const sync = () => {
    scheduled = false;
    const target = findTraceListTarget();
    if (!target) return;
    if (!controller?.isMountedOn(target)) {
      controller?.destroy();
      const rows = initialRows();
      controller = new TraceVirtualListController(
        target,
        rows,
        initialCursor(rows),
      );
    } else {
      controller.reassertOwnership();
    }
    if (pendingReplacement) {
      controller.replaceRows(
        pendingReplacement.rows,
        pendingReplacement.nextCursor,
      );
      pendingReplacement = null;
    }
    if (pendingLiveRows.length) {
      controller.prependRows(pendingLiveRows);
      pendingLiveRows = [];
    }
  };

  const scheduleSync = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(sync);
  };

  const observer = new MutationObserver(scheduleSync);
  const observerRoot =
    document.querySelector<HTMLElement>('.trxShell, #tbmLiveTraceModal') ??
    document.documentElement;
  observer.observe(observerRoot, {
    childList: true,
    subtree: true,
  });

  const handlePointerOver = (event: PointerEvent) => {
    if ((event.target as HTMLElement).closest('.trxHoverCard')) {
      window.clearTimeout(hoverCloseTimer);
      return;
    }
    const target = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-trace-tooltip]',
    );
    if (target) scheduleTraceHoverOpen(target, event);
  };
  const handlePointerMove = (event: PointerEvent) => {
    if (hoverSuppressedTarget) {
      const beneathPointer = document.elementFromPoint(event.clientX, event.clientY);
      if (!beneathPointer || !hoverSuppressedTarget.contains(beneathPointer)) {
        // Re-arm only after genuinely leaving the dismissed target.
        hoverSuppressedTarget = null;
        hoverCooldownUntil = 0;
        hoverIntentTarget = null;
      }
      return;
    }
    const target = hoverIntentTarget;
    if (!target) return;
    if (!(event.target instanceof Element) || !target.contains(event.target)) return;
    const delta = event.clientX - hoverLastX;
    const direction = Math.abs(delta) >= 5 ? Math.sign(delta) : 0;
    if (direction && hoverLastDirection && direction !== hoverLastDirection) hoverReversals++;
    if (direction) hoverLastDirection = direction;
    hoverLastX = event.clientX;
    if (
      Math.hypot(event.clientX - hoverPointerX, event.clientY - hoverPointerY) > 35 ||
      hoverReversals >= 2
    ) dismissTraceHoverCard(true);
  };
  const handleScrollOrWheel = () => {
    if (hoverTarget || hoverIntentTarget) dismissTraceHoverCard(true);
  };
  const handlePointerOut = (event: PointerEvent) => {
    const card = (event.target as HTMLElement).closest('.trxHoverCard');
    if (card) {
      const related = event.relatedTarget;
      if (related instanceof Node && card.contains(related)) return;
      // Leaving the card entirely counts as an intentional exit, so a future
      // re-entry can show a new tooltip after a scroll dismissal.
      hoverSuppressedTarget = null;
      hoverCooldownUntil = 0;
      hoverIntentTarget = null;
      scheduleTraceHoverClose();
      return;
    }
    const target = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-trace-tooltip]',
    );
    if (!target) return;
    const related = event.relatedTarget;
    if (related instanceof Node && target.contains(related)) return;
    if (related instanceof Element && related.closest('.trxHoverCard')) return;
    if (target === hoverSuppressedTarget) {
      hoverSuppressedTarget = null;
      hoverCooldownUntil = 0;
    }
    if (target === hoverIntentTarget) hoverIntentTarget = null;
    scheduleTraceHoverClose();
  };
  document.addEventListener('pointerover', handlePointerOver);
  document.addEventListener('pointerout', handlePointerOut);
  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('scroll', handleScrollOrWheel, true);
  document.addEventListener('wheel', handleScrollOrWheel, { passive: true, capture: true });

  const activateSessionFilter = (session: string) => {
    if (!session) return;
    if (filters.branches.size === 1 && filters.branches.has(session)) {
      filters.branches.clear();
    } else {
      showOnlyFilterValue('branches', session);
    }
    dismissTraceHoverCard(true);
    syncActiveSessionChip();
    renderTraceFilterPanel();
    controller?.syncFilters();
  };
  const handleSessionKeyboard = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const cell = target.closest<HTMLElement>('[data-trace-session-filter]');
    if (!cell?.dataset.traceSessionFilter) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    activateSessionFilter(cell.dataset.traceSessionFilter);
  };
  document.addEventListener('keydown', handleSessionKeyboard, true);

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.matches('[data-filter-search]')) {
      filterSearch = target.value;
      renderTraceFilterPanel();
      return;
    }
    if (!target.matches('[data-search]')) return;
    applyQuery(target.value);
  });

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-trace-active-session]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        filters.branches.clear();
        syncActiveSessionChip();
        renderTraceFilterPanel();
        controller?.syncFilters();
        return;
      }
      const session = target.closest<HTMLElement>('[data-trace-session-filter]');
      if (session?.dataset.traceSessionFilter) {
        event.preventDefault();
        event.stopImmediatePropagation();
        activateSessionFilter(session.dataset.traceSessionFilter);
        return;
      }
      if (target.closest('[data-show-filters], [data-trace-filter-toggle]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        filterPanelOpen = !filterPanelOpen;
        ensureTraceTableControls();
        renderTraceFilterPanel();
        return;
      }
      if (target.closest('[data-trace-filter-close]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        filterPanelOpen = false;
        ensureTraceTableControls();
        return;
      }
      if (target.closest('[data-trace-font-toggle]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        document.documentElement.classList.toggle('trace-system-font');
        ensureTraceTableControls();
        return;
      }
      const only = target.closest<HTMLElement>('[data-trace-filter-only]');
      const filterValue = target.closest<HTMLElement>(
        '[data-trace-filter-value]',
      );
      const more = target.closest<HTMLElement>('[data-trace-filter-more]');
      if (only) {
        const kind = filterKind(only.dataset.traceFilterKind);
        const value = only.dataset.traceFilterOnly;
        if (kind && value) showOnlyFilterValue(kind, value);
        event.preventDefault();
        event.stopImmediatePropagation();
        renderTraceFilterPanel();
        controller?.syncFilters();
        return;
      }
      if (filterValue) {
        const kind = filterKind(filterValue.dataset.traceFilterKind);
        const value = filterValue.dataset.traceFilterValue;
        if (kind && value) toggleFilterValue(kind, value);
        event.preventDefault();
        event.stopImmediatePropagation();
        renderTraceFilterPanel();
        controller?.syncFilters();
        return;
      }
      if (more) {
        const kind = filterKind(more.dataset.traceFilterMore);
        if (kind) {
          if (expandedFilterKinds.has(kind)) expandedFilterKinds.delete(kind);
          else expandedFilterKinds.add(kind);
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        renderTraceFilterPanel();
        return;
      }
      const branch = target.closest<HTMLElement>('[data-filter-branch]');
      const tool = target.closest<HTMLElement>('[data-filter-tool]');
      const status = target.closest<HTMLElement>('[data-filter-status]');
      if (branch?.dataset.filterBranch)
        showOnlyFilterValue('branches', branch.dataset.filterBranch);
      if (tool?.dataset.filterTool)
        showOnlyFilterValue('tools', tool.dataset.filterTool);
      if (status?.dataset.filterStatus)
        showOnlyFilterValue('statuses', status.dataset.filterStatus);
      if (target.closest('[data-clear-filters], [data-cockpit-page]')) {
        resetFilters();
        applyQuery('');
        renderTraceFilterPanel();
      }
      if (target.closest('[data-trace-scroll-top]')) {
        event.preventDefault();
        controller?.scrollToTop();
        return;
      }
      if (branch || tool || status || target.closest('[data-clear-filters]')) {
        queueMicrotask(() => controller?.syncFilters());
      }

      const row = target.closest<HTMLElement>('.trxRow');
      if (row?.dataset.traceKey) {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller?.select(row.dataset.traceKey);
        return;
      }
      if (target.closest('[data-ti-back]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller?.clearSelection();
        return;
      }
    },
    true,
  );

  traceWindow().__traceVirtualList = {
    appendPage: (rows, nextCursor) => controller?.appendPage(rows, nextCursor),
    prependRows: (rows) => {
      if (controller) controller.prependRows(rows);
      else
        pendingLiveRows = mergeTraceRows(pendingLiveRows, rows, {
          direction: 'prepend',
          maxRows: MAX_RETAINED_ROWS,
        });
    },
    replaceRows: (rows, nextCursor) => {
      if (controller) controller.replaceRows(rows, nextCursor);
      else pendingReplacement = { rows, nextCursor };
    },
    setNextCursor: (nextCursor) => controller?.setNextCursor(nextCursor),
    scrollToKey: (key) => controller?.scrollToKey(key),
    scrollToTop: () => controller?.scrollToTop(),
    select: (key) => controller?.select(key),
    moveFocus: (direction, hoverKey) => controller?.moveFocus(direction, hoverKey) ?? '',
    openFocused: (hoverKey) => controller?.openFocused(hoverKey) ?? '',
    clearSelection: () => controller?.clearSelection(),
    openFilters: () => {
      filterPanelOpen = true;
      ensureTraceTableControls();
      renderTraceFilterPanel();
    },
    closeFilters: () => {
      filterPanelOpen = false;
      ensureTraceTableControls();
    },
    toggleFilters: () => {
      filterPanelOpen = !filterPanelOpen;
      ensureTraceTableControls();
      if (filterPanelOpen) renderTraceFilterPanel();
    },
    filtersOpen: () => filterPanelOpen,
    setQuery: (query) => {
      for (const input of document.querySelectorAll<HTMLInputElement>(
        '[data-search]',
      )) {
        if (input.value !== query) input.value = query;
      }
      applyQuery(query);
    },
    query: () => filters.query,
    diagnostics: () => controller?.diagnostics() ?? null,
  };

  const interval = window.setInterval(scheduleSync, 2_000);
  scheduleSync();
  return () => {
    window.clearInterval(interval);
    window.clearTimeout(searchTimer);
    window.removeEventListener('focus', refreshNodeNames);
    observer.disconnect();
    document.removeEventListener('pointerover', handlePointerOver);
    document.removeEventListener('pointerout', handlePointerOut);
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('scroll', handleScrollOrWheel, true);
    document.removeEventListener('wheel', handleScrollOrWheel, true);
    document.removeEventListener('keydown', handleSessionKeyboard, true);
    dismissTraceHoverCard();
    document.querySelector('.trxHoverCard')?.remove();
    controller?.destroy();
    delete traceWindow().__traceVirtualList;
  };
}
