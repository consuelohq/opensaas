import { z } from 'zod';

const requestFields = {
  requestId: z.string().min(1).optional(),
  taskSession: z.string().min(1).optional(),
};

const workSessionField = {
  workSession: z.string().min(1).optional(),
};

const dryRunField = {
  dryRun: z.boolean().optional(),
};

const branchField = {
  branch: z.string().min(1).optional(),
};

const optionalString = z.string().min(1).optional();
const prRefInput = z.union([z.number().int().positive(), z.string().min(1)]);
const stringArray = z.array(z.string().min(1)).optional();
const digitalEguideTemplate = z.enum(['research', 'spec', 'plan']).optional();

const browserDeviceFlags = {
  preset: z.enum(['desktop', 'mobile', 'tablet', 'ipad', 'iphone']).optional(),
  device: optionalString,
  provider: optionalString,
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  colorScheme: z.enum(['dark', 'light', 'no-preference']).optional(),
};

const requireCompleteBrowserViewport = (input: { width?: number; height?: number }) => (
  input.width === undefined && input.height === undefined
) || (
  input.width !== undefined && input.height !== undefined
);
const liveField = {
  live: z.boolean().optional(),
};

export const EmptyInput = z.object({
  ...requestFields,
  ...dryRunField,
});

export const BranchInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  pr: prRefInput.optional(),
  github: optionalString,
});


export const ArtifactsPublishInput = z.object({
  ...requestFields,
  ...dryRunField,
  target: optionalString,
  portlessName: optionalString,
  path: optionalString,
  name: optionalString,
  category: optionalString,
  template: digitalEguideTemplate,
  tailscaleBin: optionalString,
}).refine((input) => Boolean(input.target || input.portlessName), {
  message: 'provide either target or portlessName',
  path: ['target'],
});
export const ArtifactsInput = z.object({
  ...requestFields,
  ...dryRunField,
});

export const ArtifactsUiInput = z.object({
  ...requestFields,
  ...dryRunField,
  timeout: z.number().int().positive().optional(),
});

export const ArtifactsRefreshInput = z.object({
  ...requestFields,
  ...dryRunField,
  tailscaleBin: optionalString,
});

export const ArtifactsSessionInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...liveField,
  name: optionalString,
  prompt: optionalString,
  timeout: z.number().int().positive().optional(),
});
export const ArtifactsDigitalEguideInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...liveField,
  name: optionalString,
  prompt: optionalString,
  template: digitalEguideTemplate,
  timeout: z.number().int().positive().optional(),
});

export const DailySchedulesPublishInput = z.object({
  ...requestFields,
  ...dryRunField,
  kind: z.enum(['security-scan', 'security-workpad', 'self-healing-workpad']),
  sourceFile: optionalString,
  content: z.string().optional(),
  format: z.enum(['auto', 'json', 'markdown', 'text']).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  title: optionalString,
}).refine((input) => Boolean(input.sourceFile) !== (input.content !== undefined), {
  message: 'provide exactly one of sourceFile or content',
  path: ['sourceFile'],
});

const SvgRenderOptions = z.object({
  format: z.enum(['png']).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  scale: z.number().positive().optional(),
  background: z.string().min(1).optional(),
  colorScheme: z.enum(['light', 'dark', 'no-preference']).optional(),
}).passthrough();

const SvgDocumentSpec = z.object({
  width: z.union([z.number(), z.string()]).optional(),
  height: z.union([z.number(), z.string()]).optional(),
  viewBox: optionalString,
  attrs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  defs: z.array(z.string()).optional(),
  styles: z.array(z.string()).optional(),
  nodes: z.array(z.string()).optional(),
}).passthrough();

const SvgOperation = z.object({
  op: z.enum([
    'set-attr',
    'remove-attr',
    'set-style',
    'set-css-var',
    'replace-node',
    'wrap-node',
    'remove-node',
    'translate',
    'scale',
    'set-viewbox',
    'fit-visible-bbox',
    'center-visible-bbox',
    'set-text',
    'set-font-family',
    'set-font-size',
    'set-font-weight',
    'set-text-anchor',
  ]),
  selector: optionalString,
}).passthrough();

const SvgCheck = z.object({
  check: z.enum([
    'valid-svg',
    'renderable',
    'selector-exists',
    'no-missing-hrefs',
    'visible-bbox-centered',
    'visible-bbox-inside',
    'no-visible-clipping',
    'text-exists',
    'text-content-equals',
    'text-visible-bbox-inside',
    'font-family-declared',
    'font-renderable',
    'max-file-size',
    'no-unexpected-raster-embeds',
  ]),
  selector: optionalString,
}).passthrough();

export const MediaSvgInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['create', 'inspect', 'render', 'measure', 'edit', 'verify', 'snapshot', 'restore']),
  input: optionalString,
  output: optionalString,
  svg: z.string().optional(),
  svgFile: optionalString,
  document: SvgDocumentSpec.optional(),
  operations: z.array(SvgOperation).optional(),
  checks: z.array(SvgCheck).optional(),
  render: SvgRenderOptions.optional(),
  selectors: z.array(z.string().min(1)).optional(),
  snapshot: z.boolean().optional(),
  snapshotName: optionalString,
  restoreFrom: optionalString,
  timeout: z.number().int().positive().optional(),
});

export const MediaTranscribeInput = z.object({
  ...requestFields,
  ...dryRunField,
  input: z.string().min(1),
  mode: z.enum(['fixture', 'whisper.cpp', 'openai-whisper']).optional(),
  fixtureText: optionalString,
  language: optionalString,
  model: optionalString,
});


const MediaScaffoldInput = z.object({
  ...requestFields,
  ...dryRunField,
});
export const MediaAngleMeasureInput = MediaScaffoldInput;
export const MediaAudioExtractInput = MediaScaffoldInput;
export const MediaAudioNormalizeInput = MediaScaffoldInput;
export const MediaBreakdownPlanInput = MediaScaffoldInput;
export const MediaCameraMotionInput = MediaScaffoldInput;
export const MediaClipSearchInput = MediaScaffoldInput;
export const MediaComposeInput = MediaScaffoldInput;
export const MediaDoctorInput = MediaScaffoldInput;
export const MediaExportInput = MediaScaffoldInput;
export const MediaFramesExtractInput = MediaScaffoldInput;
export const MediaIngestInput = MediaScaffoldInput;
export const MediaInstallInput = MediaScaffoldInput;
export const MediaMotionTrackInput = MediaScaffoldInput;
export const MediaObjectTrackInput = MediaScaffoldInput;
export const MediaOverlayRenderInput = MediaScaffoldInput;
export const MediaPoseEstimateInput = MediaScaffoldInput;
export const MediaProbeInput = MediaScaffoldInput;
export const MediaQaInput = MediaScaffoldInput;
export const MediaSceneDetectInput = MediaScaffoldInput;
export const MediaSportsScienceMetricsInput = MediaScaffoldInput;
export const MediaTimelineValidateInput = MediaScaffoldInput;

export const CodeRunInput = z.object({
  ...requestFields,
  ...dryRunField,
  code: z.string().min(1),
  mode: z.enum(['read', 'edit', 'verify']).optional(),
  timeout: z.number().int().positive().optional(),
  memoryLimit: z.number().int().positive().optional(),
  maxOperations: z.number().int().positive().optional(),
  maxResultChars: z.number().int().positive().optional(),
});


export const CodeCallInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  workSession: z.string().min(1).optional(),
  language: z.string().min(1),
  code: z.string().min(1).optional(),
  codeFile: optionalString,
  stdin: z.string().optional(),
  stdinFile: optionalString,
  mode: z.enum(['read', 'edit', 'verify']),
  cwd: optionalString,
  timeout: z.number().int().positive().optional(),
  maxResultChars: z.number().int().positive().optional(),
  taskWorktree: optionalString,
}).refine((input) => Boolean(input.code) !== Boolean(input.codeFile), {
  message: 'provide exactly one of code or codeFile',
  path: ['code'],
}).refine((input) => !(input.stdin !== undefined && input.stdinFile), {
  message: 'provide at most one of stdin or stdinFile',
  path: ['stdin'],
}).refine((input) => !(input.taskSession && input.workSession), {
  message: 'provide taskSession or workSession, not both',
  path: ['workSession'],
});

export const WorkflowIntentInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['start', 'dispatch']),
  workflow: z.enum(['task', 'artifacts', 'media']).optional(),
  area: optionalString,
  title: optionalString,
  eventFile: optionalString,
});


const BatchStepInput = z.object({
  tool: z.string().min(1),
  input: z.record(z.string(), z.unknown()).optional(),
  args: z.record(z.string(), z.unknown()).optional(),
  parallel: z.boolean().optional(),
}).refine((step) => !(step.input && step.args), {
  message: 'provide either input or args, not both',
  path: ['input'],
});

export const BatchInput = z.object({
  ...requestFields,
  ...dryRunField,
  steps: z.array(BatchStepInput).min(1),
});

export const ToolsSearchInput = z.object({
  ...requestFields,
  query: z.string().min(1),
  limit: z.number().int().positive().max(5).optional(),
  category: optionalString,
  readOnly: z.boolean().optional(),
  mutating: z.boolean().optional(),
  detail: z.enum(['compact', 'full']).optional(),
}).refine((input) => !(input.readOnly && input.mutating), {
  message: 'readOnly and mutating cannot both be true',
  path: ['mutating'],
});

const FsReadFileInput = z.object({
  path: z.string().min(1),
  offset: z.number().int().positive().optional(),
  limit: z.number().int().positive().optional(),
  from: z.number().int().positive().optional(),
  to: z.number().int().positive().optional(),
  full: z.boolean().optional(),
});

export const FsReadInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...branchField,
  path: z.string().min(1).optional(),
  files: z.array(FsReadFileInput).min(1).optional(),
  offset: z.number().int().positive().optional(),
  limit: z.number().int().positive().optional(),
  from: z.number().int().positive().optional(),
  to: z.number().int().positive().optional(),
  full: z.boolean().optional(),
}).refine((input) => Boolean(input.path) !== Boolean(input.files), {
  message: 'provide exactly one of path or files',
  path: ['path'],
}).refine((input) => !input.files || (input.offset === undefined && input.limit === undefined && input.from === undefined && input.to === undefined && input.full === undefined), {
  message: 'top-level read fields cannot be used with files; put offset, limit, from, to, or full on each file entry instead',
  path: ['files'],
});

export const FsSearchInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...branchField,
  pattern: z.string().min(1),
  path: optionalString,
  paths: stringArray,
  include: optionalString,
  context: z.number().int().nonnegative().optional(),
  maxResults: z.number().int().positive().max(200).optional(),
}).refine((input) => !(input.path && input.paths), {
  message: 'provide either path or paths, not both',
  path: ['path'],
});

export const FsListInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...branchField,
  path: optionalString,
  pattern: optionalString,
  depth: z.number().int().positive().optional(),
  tree: z.boolean().optional(),
  dirs: z.boolean().optional(),
  files: z.boolean().optional(),
});

export const FsWriteInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...dryRunField,
  ...branchField,
  path: z.string().min(1),
  content: z.string().optional(),
  contentFile: optionalString,
  force: z.boolean().optional(),
  append: z.boolean().optional(),
  mkdirs: z.boolean().optional(),
}).superRefine((input, context) => {
  const hasContent = Object.prototype.hasOwnProperty.call(input, 'content') && input.content !== undefined;
  const hasContentFile = input.contentFile !== undefined;
  if (hasContent === hasContentFile) {
    context.addIssue({
      code: 'custom',
      message: 'provide exactly one of content or contentFile',
      path: ['content'],
    });
  }
  if (input.force === true && input.append === true) {
    context.addIssue({
      code: 'custom',
      message: 'force and append are conflicting write modes',
      path: ['force'],
    });
  }
});


export const FsApplyPatchInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...dryRunField,
  ...branchField,
  patchText: z.string().optional(),
  patchFile: optionalString,
}).refine((input) => Boolean(input.patchText) !== Boolean(input.patchFile), {
  message: 'provide exactly one of patchText or patchFile',
  path: ['patchText'],
});

export const FsHttpInput = z.object({
  ...requestFields,
  ...dryRunField,
  method: z.enum(['get', 'post', 'put', 'patch', 'delete', 'head']).optional(),
  url: z.url(),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.string().optional(),
});

export const FsTrashInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...dryRunField,
  ...branchField,
  path: z.string().min(1),
});

export const TaskStartInput = z.object({
  ...requestFields,
  ...dryRunField,
  area: optionalString,
  stream: optionalString,
  title: optionalString,
  workflow: z.enum(['task', 'artifacts', 'media']).optional(),
  description: optionalString,
  pr: prRefInput.optional(),
  github: optionalString,
  bodyFile: optionalString,
  startFrom: z.enum(['main', 'stream']).optional(),
}).refine((input) => Boolean(input.area || input.stream || input.pr || input.github), {
  message: 'provide area/stream or a PR reference',
  path: ['area'],
});

const SessionTaskStartInput = z.object({
  ...requestFields,
  ...dryRunField,
  kind: z.literal('task'),
  area: optionalString,
  stream: optionalString,
  title: z.string().min(1),
  workflow: z.enum(['task']).optional(),
  description: optionalString,
  bodyFile: optionalString,
  startFrom: z.enum(['main', 'stream']).optional(),
  createStream: z.boolean().optional(),
}).strict().refine((input) => Boolean(input.area || input.stream), {
  message: 'provide area or stream',
  path: ['area'],
});

const SessionWorkStartInput = z.object({
  ...requestFields,
  ...dryRunField,
  kind: z.literal('work'),
  path: optionalString,
  title: optionalString,
}).strict();

export const SessionStartInput = z.union([
  SessionTaskStartInput,
  SessionWorkStartInput,
]);

export const TaskInitInput = z.object({
  ...requestFields,
  ...dryRunField,
  area: z.string().min(1),
  branch: z.string().min(1),
  pr: prRefInput.optional(),
  github: optionalString,
  worktree: optionalString,
});

export const TaskPushInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  repo: optionalString,
  pr: prRefInput.optional(),
  github: optionalString,
  message: z.string().min(1),
  changed: z.boolean().optional(),
  files: stringArray,
  approved: z.boolean().optional(),
  reason: optionalString,
});

export const TaskPrInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  repo: optionalString,
  taskOnly: z.boolean().optional(),
  draft: z.boolean().optional(),
  ready: z.boolean().optional(),
  bodyTemplate: optionalString,
  ackWorkpadIncomplete: z.boolean().optional(),
  pr: prRefInput.optional(),
  github: optionalString,
});

export const TaskMergeInput = z.object({
  ...requestFields,
  ...dryRunField,
  pr: prRefInput.optional(),
  github: optionalString,
  wait: z.boolean().optional(),
  squash: z.boolean().optional(),
});

export const TaskCleanupInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  force: z.boolean().optional(),
  preview: z.boolean().optional(),
  merged: z.boolean().optional(),
  staleDays: z.number().int().positive().optional(),
  keep: optionalString,
});

export const TaskExecInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  command: z.array(z.string().min(1)).min(1),
  tddPhase: z.enum(['red', 'green', 'post']).optional(),
  timeout: z.number().int().positive().optional(),
});

export const MemorySearchInput = z.object({
  ...requestFields,
  keyword: z.string().min(1),
  limit: z.number().int().positive().optional(),
  category: optionalString,
});

export const MemoryFindInput = z.object({
  ...requestFields,
  keyword: z.string().min(1),
  limit: z.number().int().positive().optional(),
});

export const MemoryGetInput = z.object({
  ...requestFields,
  index: z.number().int().positive(),
  keyword: z.string().min(1),
});

export const MemoryListInput = z.object({
  ...requestFields,
  category: optionalString,
  limit: z.number().int().positive().optional(),
});

export const MemorySaveInput = z.object({
  ...requestFields,
  ...dryRunField,
  title: z.string().min(1),
  file: optionalString,
  content: optionalString,
  category: optionalString,
});

export const MemoryTraceInput = z.object({
  ...requestFields,
  traceId: optionalString,
  tool: optionalString,
  status: z.enum(['all', 'ok', 'error', 'blocked', 'timeout']).optional(),
  since: optionalString,
  until: optionalString,
  contains: optionalString,
  taskSession: optionalString,
  branch: optionalString,
  limit: z.number().int().positive().optional(),
  raw: z.boolean().optional(),
  db: optionalString,
});

export const MemoryInput = z.object({
  ...requestFields,
  ...dryRunField,
  operation: z.enum(['search', 'find', 'get', 'list', 'save', 'categories', 'trace']),
  keyword: optionalString,
  index: z.number().int().positive().optional(),
  category: optionalString,
  limit: z.number().int().positive().optional(),
  title: optionalString,
  file: optionalString,
  text: z.boolean().optional(),
  byTitle: z.boolean().optional(),
  traceId: optionalString,
  tool: optionalString,
  status: z.enum(['all', 'ok', 'error', 'blocked', 'timeout']).optional(),
  since: optionalString,
  until: optionalString,
  contains: optionalString,
  memoryTaskSession: optionalString,
  branch: optionalString,
  raw: z.boolean().optional(),
  db: optionalString,
}).superRefine((input, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [path],
    message,
  });

  if ((input.operation === 'search' || input.operation === 'find') && !input.keyword) {
    issue('keyword', `operation "${input.operation}" requires keyword`);
  }
  if (input.operation === 'get') {
    if (input.index === undefined) issue('index', 'operation "get" requires index');
    if (!input.keyword) issue('keyword', 'operation "get" requires keyword');
  }
  if (input.operation === 'save') {
    if (!input.title) issue('title', 'operation "save" requires title');
    if (!input.file && input.text !== true) issue('file', 'operation "save" requires file or text');
  }
});

export const ExploreInput = z.object({
  ...requestFields,
  query: z.string().min(1),
  limit: z.number().int().positive().optional(),
  changedOnly: z.boolean().optional(),
  reindex: z.boolean().optional(),
  detail: z.enum(['compact', 'full']).optional(),
});

export const DecideNextInput = z.object({
  ...requestFields,
  context: optionalString,
  markRead: optionalString,
  markRelevant: optionalString,
  markIrrelevant: optionalString,
});

export const ExploitInput = z.object({
  ...requestFields,
  query: optionalString,
  target: optionalString,
});

export const ConfirmInput = z.object({
  ...requestFields,
  verify: z.boolean().optional(),
  test: optionalString,
});

export const AuditInput = z.object({
  ...requestFields,
  scripts: z.boolean().optional(),
  docs: z.boolean().optional(),
  index: z.boolean().optional(),
});

export const StreamInput = z.object({
  ...requestFields,
  ...dryRunField,
  area: z.string().min(1),
  stream: optionalString,
  repo: optionalString,
});

export const StreamListInput = z.object({
  ...requestFields,
  repo: optionalString,
});

export const StreamCreateInput = z.object({
  ...requestFields,
  ...dryRunField,
  area: z.string().min(1),
  sourceBranch: optionalString,
  repo: optionalString,
});

export const ReviewInput = z.object({
  ...requestFields,
  ...branchField,
  fix: z.boolean().optional(),
  all: z.boolean().optional(),
  base: optionalString,
  strict: z.boolean().optional(),
  mine: z.boolean().optional(),
  noTests: z.boolean().optional(),
});
export const VerifyInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  base: optionalString,
  noStamp: z.boolean().optional(),
});

export const PrReviewInput = z.object({
  ...requestFields,
  ...dryRunField,
  pr: z.number().int().positive().optional(),
  stdout: z.boolean().optional(),
});

export const AiReviewInput = z.object({
  ...requestFields,
  ...dryRunField,
  pr: z.number().int().positive().optional(),
  noPost: z.boolean().optional(),
});

export const GhInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.string().min(1),
  args: stringArray,
});

export const ComputerUseInput = z.object({
  ...requestFields,
  ...dryRunField,
  target: z.enum(['desktop', 'browser']).optional(),
  timeout: z.number().int().min(1).max(600_000).optional(),
  action: z.enum(['status', 'apps', 'windows', 'launch', 'open', 'snapshot', 'screenshot', 'click', 'fill', 'press', 'scroll', 'close', 'confirm', 'deny']),
  confirmationId: z.uuid().optional(),
  approved: z.literal(true).optional(),
  app: z.string().trim().min(1).max(200).regex(/^[^\s-][^\x00-\x1f/\\]*$/).optional(),
  windowId: z.string().regex(/^[\w.-]{1,80}$/).refine(value => !value.startsWith('-')).optional(),
  surface: z.enum(['window', 'menubar', 'menu', 'sheet', 'alert', 'focused']).optional(),
  browser: z.enum(['dia', 'chromium']).optional(),
  session: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,39}$/).optional(),
  headed: z.boolean().optional(),
  url: z.url({ protocol: /^https?$/ }).optional(),
  ref: z.string().max(100).optional(),
  text: z.string().max(32_768).optional(),
  key: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9+_-]{0,59}$/).optional(),
  direction: z.enum(['up', 'down', 'left', 'right']).optional(),
}).superRefine((input, ctx) => {
  const browser = input.target === 'browser';
  const decision = input.action === 'confirm' || input.action === 'deny';
  if (decision && (!browser || !input.confirmationId || (input.action === 'confirm' && !input.approved))) {
    ctx.addIssue({ code: 'custom', message: 'Browser decisions need the pending confirmationId. Confirm only with explicit operator approval (approved:true).' });
  }
  const allows: Record<string, boolean> = {
    app: !browser && ['windows', 'launch', 'snapshot', 'screenshot', 'press'].includes(input.action),
    windowId: !browser && ['snapshot', 'screenshot', 'press'].includes(input.action),
    surface: !browser && input.action === 'snapshot',
    browser, session: browser, confirmationId: browser && decision, approved: browser && input.action === 'confirm',
    url: browser && input.action === 'open',
    ref: ['click', 'fill'].includes(input.action) || (!browser && input.action === 'scroll'),
    text: input.action === 'fill', key: input.action === 'press', direction: input.action === 'scroll',
  };
  for (const [field, allowed] of Object.entries(allows)) {
    if (!allowed && input[field as keyof typeof input] !== undefined) {
      ctx.addIssue({ code: 'custom', path: [field], message: field + ' does not apply to this target and action' });
    }
  }
});

export const GoogleInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['status', 'connect', 'run']),
  args: stringArray,
  account: z.string().min(3).optional(),
  mode: z.enum(['read', 'write']).optional(),
  approved: z.boolean().optional(),
  approvalReason: z.string().optional(),
  timeoutMs: z.number().int().positive().max(10 * 60_000).optional(),
});


export const GithubInput = z.object({
  ...requestFields,
  ...dryRunField,
  operation: z.enum([
    'pr.view',
    'pr.checks',
    'pr.reviews',
    'pr.files',
    'pr.diff',
    'pr.list',
    'pr.merge',
    'branch.compare',
    'repo.view',
    'raw',
  ]),
  repo: z.string().optional(),
  pr: z.number().int().positive().optional(),
  branch: z.string().optional(),
  base: z.string().optional(),
  head: z.string().optional(),
  preset: z.enum(['summary', 'review', 'merge', 'checks', 'files', 'full']).optional(),
  fields: stringArray,
  limit: z.number().int().positive().optional(),
  state: z.enum(['open', 'closed', 'merged', 'all']).optional(),
  body: z.string().optional(),
  bodyFile: z.string().optional(),
  wait: z.boolean().optional(),
  squash: z.boolean().optional(),
  full: z.boolean().optional(),
  mergeMethod: z.enum(['merge', 'squash', 'rebase']).optional(),
  rawArgs: stringArray,
  args: stringArray,
  reason: z.string().optional(),
});

export const GitDiffInput = z.object({
  ...requestFields,
  ...branchField,
  base: optionalString,
  head: optionalString,
  paths: stringArray,
  stat: z.boolean().optional(),
  files: z.boolean().optional(),
  hunks: z.boolean().optional(),
  patch: z.boolean().optional(),
  nameOnly: z.boolean().optional(),
  context: z.number().int().nonnegative().optional(),
  maxBytes: z.number().int().positive().optional(),
});

export const BrowserInput = z.object({
  ...requestFields,
  ...dryRunField,
  command: optionalString,
  url: optionalString,
  args: stringArray,
});

export const BrowserOpenInput = z.object({
  ...requestFields,
  ...dryRunField,
  url: z.url(),
  headed: z.boolean().optional(),
  full: z.boolean().optional(),
  ...browserDeviceFlags,
}).refine(requireCompleteBrowserViewport, {
  message: 'provide both width and height for browser viewport overrides',
  path: ['width'],
});

export const BrowserHeadedInput = z.object({
  ...requestFields,
  ...dryRunField,
  url: z.url(),
  provider: optionalString,
});

export const BrowserPageInput = z.object({
  ...requestFields,
  ...dryRunField,
  headed: z.boolean().optional(),
  full: z.boolean().optional(),
  ...browserDeviceFlags,
}).refine(requireCompleteBrowserViewport, {
  message: 'provide both width and height for browser viewport overrides',
  path: ['width'],
});

export const BrowserScreenshotInput = z.object({
  ...requestFields,
  ...dryRunField,
  name: optionalString,
  full: z.boolean().optional(),
  ...browserDeviceFlags,
}).refine(requireCompleteBrowserViewport, {
  message: 'provide both width and height for browser viewport overrides',
  path: ['width'],
});

export const BrowserElementInput = z.object({
  ...requestFields,
  ...dryRunField,
  ref: z.string().min(1),
});

export const BrowserFillInput = z.object({
  ...requestFields,
  ...dryRunField,
  ref: z.string().min(1),
  text: z.string(),
});

export const BrowserEvalInput = z.object({
  ...requestFields,
  ...dryRunField,
  js: z.string().min(1),
});

export const BrowserRawInput = z.object({
  ...requestFields,
  ...dryRunField,
  args: z.array(z.string().min(1)).min(1),
});

export const BrowserGetInput = z.object({
  ...requestFields,
  ...dryRunField,
  target: z.enum(['text', 'html', 'value', 'attribute', 'title', 'url']),
  selector: optionalString,
  attribute: optionalString,
});

export const BrowserFindInput = z.object({
  ...requestFields,
  ...dryRunField,
  by: z.enum(['role', 'text', 'label', 'placeholder', 'alt', 'title', 'testid']),
  value: z.string().min(1),
  action: z.enum(['click', 'fill', 'type', 'hover', 'focus', 'check', 'text']),
  text: optionalString,
  name: optionalString,
}).refine(
  (input) => !['fill', 'type'].includes(input.action) || input.text !== undefined,
  {
    message: 'BrowserFindInput requires text when action is fill or type',
    path: ['text'],
  },
);

export const BrowserWaitInput = z.object({
  ...requestFields,
  ...dryRunField,
  target: optionalString,
  text: optionalString,
  url: optionalString,
  load: optionalString,
  conditionScript: optionalString,
  download: z.boolean().optional(),
});

export const BrowserDownloadInput = z.object({
  ...requestFields,
  ...dryRunField,
  ref: z.string().min(1),
  path: z.string().min(1),
});

export const BrowserTabsInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['list', 'new', 'select', 'switch', 'close']).optional(),
  target: optionalString,
  url: optionalString,
  label: optionalString,
});

export const BrowserCookiesInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['list', 'set', 'clear']).optional(),
  name: optionalString,
  value: optionalString,
});

export const BrowserNetworkInput = z.object({
  ...requestFields,
  ...dryRunField,
  args: z.array(z.string().min(1)).min(1),
});

export const BrowserDialogInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['accept', 'dismiss']),
  text: optionalString,
});

export const BrowserTraceInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['start', 'stop']),
  path: optionalString,
});

export const BrowserClipboardInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['read', 'write']),
  text: optionalString,
});



export const LinearSearchInput = z.object({
  ...requestFields,
  search: optionalString,
  team: optionalString,
  first: z.number().int().positive().optional(),
  after: optionalString,
  filter: optionalString,
});

export const LinearIssueInput = z.object({
  ...requestFields,
  identifier: z.string().min(1),
});

export const LinearCreateIssueInput = z.object({
  ...requestFields,
  ...dryRunField,
  title: optionalString,
  description: optionalString,
  pr: prRefInput.optional(),
  github: optionalString,
  team: optionalString,
  state: optionalString,
  labels: stringArray,
  priority: z.number().int().min(0).max(4).optional(),
  assignee: optionalString,
  project: optionalString,
  cycle: optionalString,
  parent: optionalString,
});

export const LinearUpdateIssueInput = z.object({
  ...requestFields,
  ...dryRunField,
  issueId: z.string().min(1),
  title: optionalString,
  description: optionalString,
  state: optionalString,
  labels: stringArray,
  priority: z.number().int().min(0).max(4).optional(),
  assignee: optionalString,
  project: optionalString,
  cycle: optionalString,
  parent: optionalString,
});

export const LinearListInput = z.object({
  ...requestFields,
  first: z.number().int().positive().optional(),
  after: optionalString,
});

export const LinearTeamScopedListInput = z.object({
  ...requestFields,
  team: optionalString,
});

export const LinearCreateCommentInput = z.object({
  ...requestFields,
  ...dryRunField,
  issueId: z.string().min(1),
  body: z.string().min(1).max(20000),
});

export const LinearIssueListInput = z.object({
  ...requestFields,
  issueId: z.string().min(1),
  first: z.number().int().min(1).max(100).optional(),
  after: optionalString,
});

export const LinearCreateRelationInput = z.object({
  ...requestFields,
  ...dryRunField,
  issueId: z.string().min(1),
  relatedIssueId: z.string().min(1),
  type: z.enum(['blocks', 'related', 'duplicate', 'similar']),
});

export const LinearDeleteRelationInput = z.object({
  ...requestFields,
  ...dryRunField,
  relationId: z.string().uuid(),
});

export const LinearTriageIssueInput = z.object({
  ...requestFields,
  ...dryRunField,
  issueId: z.string().min(1),
  action: z.enum(['intake', 'accept', 'decline']),
});

export const SentryConfigInput = z.object({
  ...requestFields,
  verify: z.boolean().optional(),
});

export const PosthogConfigInput = z.object({
  ...requestFields,
});

export const PosthogProjectsInput = z.object({
  ...requestFields,
  limit: z.number().int().min(1).max(100).optional(),
});

export const PosthogQueryInput = z.object({
  ...requestFields,
  sql: z.string().min(1).max(5000),
  projectId: optionalString,
  limit: z.number().int().min(1).max(100).optional(),
});

export const PosthogCaptureInput = z.object({
  ...requestFields,
  ...dryRunField,
  event: z.string().min(1).max(128),
  distinctId: z.string().min(1).max(128),
  propertiesJson: z.string().max(10000).optional(),
});

export const SentryProjectsInput = z.object({
  ...requestFields,
  limit: z.number().int().positive().optional(),
  cursor: optionalString,
});

export const SentryIssuesInput = z.object({
  ...requestFields,
  query: optionalString,
  project: optionalString,
  environment: stringArray,
  sort: optionalString,
  statsPeriod: optionalString,
  start: optionalString,
  end: optionalString,
  cursor: optionalString,
  limit: z.number().int().positive().optional(),
  expand: stringArray,
  collapse: stringArray,
});

export const SentryIssueInput = z.object({
  ...requestFields,
  identifier: z.string().min(1),
  expand: stringArray,
});

export const SentryIssueEventInput = z.object({
  ...requestFields,
  issueId: z.string().min(1),
  eventId: optionalString,
  full: z.boolean().optional(),
});

export const SentryEventInput = z.object({
  ...requestFields,
  eventId: z.string().min(1),
  project: optionalString,
});

export const SentryTraceInput = z.object({
  ...requestFields,
  traceId: z.string().min(1),
  project: optionalString,
  query: optionalString,
  statsPeriod: optionalString,
  dataset: optionalString,
  field: stringArray,
  cursor: optionalString,
  limit: z.number().int().positive().optional(),
});

export const WaitInput = z.object({
  ...requestFields,
  seconds: z.number().int().positive().optional(),
  duration: z.string().min(1).optional(),
  detached: z.boolean().optional(),
  status: z.string().min(1).optional(),
  list: z.boolean().optional(),
  reason: optionalString,
  deploy: z.boolean().optional(),
  pr: z.number().int().positive().optional(),
});

export const TmpInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.string().min(1),
  name: optionalString,
  content: optionalString,
  ext: optionalString,
});



export const MediaSvgConvertInput = z.object({
  ...requestFields,
  ...dryRunField,
  input: z.string().min(1),
  out: z.string().min(1),
  strategy: z.enum(['wrapper', 'trace', 'both', 'auto']).optional(),
  traceEngine: z.enum(['auto', 'color', 'mono']).optional(),
  optimize: z.boolean().optional(),
});

export const MediaScreenshotRenderInput = z.object({
  ...requestFields,
  ...dryRunField,
  input: z.string().min(1),
  out: z.string().min(1),
  width: z.number().int().min(800).max(4096).optional(),
  height: z.number().int().min(450).max(4096).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  accent: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  background: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  padding: z.number().int().min(32).optional(),
  fit: z.enum(['contain', 'cover']).optional(),
  pattern: z.enum(['grid', 'lines', 'none']).optional(),
});

export const ResearchIngestInput = z.object({
  ...requestFields,
  ...dryRunField,
  source: z.string().min(1),
  question: optionalString,
  mode: z.enum(['quick', 'standard', 'deep']).optional(),
  visual: z.boolean().optional(),
  slidesMax: z.number().int().positive().optional(),
  videoMode: z.enum(['auto', 'transcript', 'understand']).optional(),
  keep: z.boolean().optional(),
  outDir: optionalString,
  summarizeBin: optionalString,
  memoryTitle: optionalString,
  memoryCategory: optionalString,
  noMemorySave: z.boolean().optional(),
});

const DeploymentProvider = z.enum(['railway', 'vercel', 'cloudflare']);
const deploymentCommonFields = {
  ...requestFields,
  provider: DeploymentProvider,
  timeout: z.number().int().positive().optional(),
};
const deploymentApprovalFields = {
  approved: z.boolean().optional(),
  approvalReason: optionalString,
};

export const DeploymentDetectInput = z.object({
  ...deploymentCommonFields,
});

export const DeploymentContextInput = z.object({
  ...deploymentCommonFields,
  action: z.enum(['auth', 'current']),
});

export const DeploymentListInput = z.object({
  ...deploymentCommonFields,
  resource: z.enum(['projects', 'services', 'deployments', 'domains']),
  projectId: optionalString,
  environment: optionalString,
  serviceId: optionalString,
  cursor: optionalString,
  limit: z.number().int().positive().max(1000).optional(),
});

export const DeploymentStatusInput = z.object({
  ...deploymentCommonFields,
  deploymentId: z.string().min(1),
  serviceId: optionalString,
  environment: optionalString,
});

export const DeploymentLogsInput = z.object({
  ...deploymentCommonFields,
  deploymentId: optionalString,
  serviceId: optionalString,
  environment: optionalString,
  cursor: optionalString,
  limit: z.number().int().positive().max(1000).optional(),
  since: optionalString,
  until: optionalString,
  filter: optionalString,
  kind: z.enum(['runtime', 'build']).optional(),
  latest: z.boolean().optional(),
});

export const DeploymentDeployInput = z.object({
  ...deploymentCommonFields,
  ...dryRunField,
  ...deploymentApprovalFields,
  action: z.enum(['deploy', 'redeploy', 'promote']),
  target: optionalString,
  projectId: optionalString,
  serviceId: optionalString,
  source: optionalString,
  deploymentId: optionalString,
  environment: optionalString,
  wait: z.boolean().optional(),
});

export const DeploymentEnvironmentInput = z.object({
  ...deploymentCommonFields,
  ...dryRunField,
  ...deploymentApprovalFields,
  action: z.enum(['list', 'set', 'delete']),
  name: optionalString,
  value: z.string().min(1).optional(),
  scope: optionalString,
  projectId: optionalString,
  environment: optionalString,
  serviceId: optionalString,
  skipDeploys: z.boolean().optional(),
});

export const DeploymentRawInput = z.object({
  ...deploymentCommonFields,
  ...dryRunField,
  ...deploymentApprovalFields,
  args: z.array(z.string().min(1)).min(1),
});

export const RailwayLogsInput = z.object({
  ...requestFields,
  service: optionalString,
  build: z.boolean().optional(),
  errors: z.boolean().optional(),
  network: z.boolean().optional(),
  raw: z.boolean().optional(),
  status: z.boolean().optional(),
  filter: optionalString,
  lines: z.number().int().positive().optional(),
});

export const RailwayRedeployInput = z.object({
  ...requestFields,
  ...dryRunField,
  service: optionalString,
  all: z.boolean().optional(),
  wait: z.boolean().optional(),
});

export const WebsiteDeployInput = z.object({
  ...requestFields,
  ...dryRunField,
  preview: z.boolean().optional(),
  buildOnly: z.boolean().optional(),
});

export const LifecycleUpdateInput = z.object({
  ...requestFields,
  ...dryRunField,
  channel: z.enum(['stable', 'beta', 'canary', 'dev', 'nightly']).optional(),
  version: z.string().regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/).optional(),
});

const ReleaseStartInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.literal('start').optional(),
  pr: z.number().int().positive(),
  repo: z.string().min(1).optional(),
  channel: z.enum(['dev', 'canary', 'beta', 'stable']).optional(),
  mergeMethod: z.enum(['merge', 'squash', 'rebase']).optional(),
  releaseOnly: z.boolean().optional(),
  operationId: z.never().optional(),
  tailLines: z.never().optional(),
});

const ReleaseOperationInput = z.object({
  ...requestFields,
  action: z.enum(['status', 'logs', 'attach', 'resume']),
  operationId: z.string().regex(/^release-[a-f0-9]{8,64}$/),
  tailLines: z.number().int().min(1).max(500).optional(),
  pr: z.never().optional(),
  repo: z.never().optional(),
  channel: z.never().optional(),
  mergeMethod: z.never().optional(),
  releaseOnly: z.never().optional(),
  dryRun: z.never().optional(),
});

export const ReleaseInput = z.union([ReleaseStartInput, ReleaseOperationInput]);

export const ServerInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['status', 'consuelo-reload', 'reload', 'restart', 'stop', 'start', 'logs']),
});

export const CheckFilesInput = z.object({
  ...requestFields,
  ...branchField,
  files: z.array(z.string().min(1)).min(1),
  stopOnFirstError: z.boolean().optional(),
});

export const EditFlowInput = z.object({
  ...requestFields,
  ...dryRunField,
  ...branchField,
  searchPattern: z.string().min(1),
  searchPaths: z.array(z.string().min(1)).min(1),
  from: z.number().int().positive(),
  to: z.number().int().positive(),
  contentFile: z.string().min(1),
});

export const MacExecInput = z.object({
  ...requestFields,
  ...dryRunField,
  command: optionalString,
  executable: optionalString,
  args: z.array(z.string()).optional(),
  scriptFile: optionalString,
  stdin: z.string().optional(),
  stdinFile: optionalString,
  cwd: optionalString,
  timeout: z.number().int().positive().max(2_147_483_647).optional(),
  maxResultChars: z.number().int().min(1).max(200_000).optional(),
  fallbackReason: z.string().min(1).max(1000).optional(),
  relatedTaskSession: z.string().regex(/^tsk_[A-Za-z0-9_-]{1,150}$/).optional(),
}).refine(input => [input.command, input.executable, input.scriptFile].filter(Boolean).length === 1, {
  message: 'provide exactly one of command, executable or scriptFile',
}).refine(input => !(input.command && input.args !== undefined), {
  message: 'args require executable or scriptFile',
}).refine(input => !(input.stdin !== undefined && input.stdinFile), {
  message: 'provide at most one of stdin or stdinFile',
});

export const MacReadInput = z.object({
  ...requestFields,
  path: z.string().min(1),
});

export const MacWriteInput = z.object({
  ...requestFields,
  ...dryRunField,
  path: z.string().min(1),
  content: z.string().optional(),
  contentFile: optionalString,
});

export const MacSearchInput = z.object({
  ...requestFields,
  pattern: z.string().min(1),
  path: optionalString,
  include: optionalString,
});

export const MacListInput = z.object({
  ...requestFields,
  path: optionalString,
  depth: z.number().int().positive().optional(),
});

export const MacProcessInput = z.object({
  ...requestFields,
  ...dryRunField,
  action: z.enum(['list', 'kill']),
  pid: z.number().int().positive().optional(),
  name: optionalString,
});

export const MacPortInput = z.object({
  ...requestFields,
  action: z.enum(['check', 'find']),
  port: z.number().int().positive().optional(),
});

export const SubagentInput = z.object({
  ...requestFields,
  ...workSessionField,
  ...dryRunField,
  action: z.enum(['run', 'start', 'status', 'wait', 'logs', 'cancel', 'sessions', 'history', 'resume', 'handoff']).optional(),
  provider: z.enum(['codex', 'pi', 'opencode', 'grok']).optional(),
  model: optionalString,
  reasoningEffort: z.enum(['minimal', 'low', 'medium', 'high', 'xhigh']).optional(),
  bundle: z.enum(['core', 'media']).optional(),
  policy: z.enum(['read', 'edit']).optional(),
  instructionPath: optionalString,
  cwd: optionalString,
  runId: optionalString,
  conversationId: z.string().min(1).max(256).optional(),
  query: z.string().max(200).optional(),
  limit: z.number().int().min(1).max(50).optional(),
  persistSession: z.boolean().optional(),
  waitMs: z.number().int().nonnegative().max(1_800_000).optional(),
  timeoutMs: z.number().int().positive().max(1_800_000).optional(),
  outputFormat: z.enum(['text', 'json']).optional(),
  workspaceOnly: z.union([z.boolean(), z.enum(['preferred', 'strict'])]).optional(),
}).superRefine((input, ctx) => {
  const action = input.action || 'run';
  if (action === 'run' || action === 'start') {
    if (!input.provider) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['provider'], message: 'provider is required for run/start' });
    if (!input.instructionPath) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['instructionPath'], message: 'instructionPath is required for run/start' });
  }
  if (action === 'status' || action === 'wait' || action === 'logs' || action === 'cancel') {
    if (!input.runId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['runId'], message: 'runId is required for attachment actions' });
  }
  const conversationAction = action === 'sessions' || action === 'history' || action === 'resume' || action === 'handoff';
  if (conversationAction && !input.provider) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['provider'], message: 'provider is required for conversation actions' });
  if (conversationAction && action !== 'sessions' && !input.conversationId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['conversationId'], message: 'conversationId from sessions is required' });
  if (action === 'resume') {
    if (!input.instructionPath) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['instructionPath'], message: 'instructionPath is required for resume' });
    if (!input.requestId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['requestId'], message: 'requestId is required for resume' });
  }
  if (input.conversationId && (!conversationAction || action === 'sessions')) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['conversationId'], message: 'conversationId is only valid for history, resume, or handoff' });
  if (input.query !== undefined && action !== 'sessions') ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['query'], message: 'query is only valid for sessions' });
  if (input.limit !== undefined && (!conversationAction || action === 'resume')) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['limit'], message: 'limit is only valid for sessions, history, or handoff' });
  if (input.persistSession !== undefined && (action !== 'run' || input.provider !== 'pi')) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['persistSession'], message: 'persistSession is only valid for a new Pi run' });
  if (input.waitMs !== undefined && action !== 'wait') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['waitMs'], message: 'waitMs is only valid for wait' });
  }
});

export const schemaRegistry = {
  EmptyInput,
  BranchInput,
  ArtifactsPublishInput,
  ArtifactsRefreshInput,
  ArtifactsInput,
  ArtifactsUiInput,
  ArtifactsSessionInput,
  ArtifactsDigitalEguideInput,
  DailySchedulesPublishInput,
  MediaSvgInput,
  MediaAngleMeasureInput,
  MediaAudioExtractInput,
  MediaAudioNormalizeInput,
  MediaBreakdownPlanInput,
  MediaCameraMotionInput,
  MediaClipSearchInput,
  MediaComposeInput,
  MediaDoctorInput,
  MediaExportInput,
  MediaFramesExtractInput,
  MediaIngestInput,
  MediaInstallInput,
  MediaMotionTrackInput,
  MediaObjectTrackInput,
  MediaOverlayRenderInput,
  MediaPoseEstimateInput,
  MediaProbeInput,
  MediaQaInput,
  MediaSceneDetectInput,
  MediaSportsScienceMetricsInput,
  MediaTimelineValidateInput,
  MediaTranscribeInput,
  CodeRunInput,
  CodeCallInput,
  WorkflowIntentInput,
  BatchInput,
  ToolsSearchInput,
  FsReadInput,
  FsSearchInput,
  FsListInput,
  FsWriteInput,
  FsApplyPatchInput,
  FsHttpInput,
  HttpInput: FsHttpInput,
  FsTrashInput,
  SessionStartInput,
  TaskStartInput,
  TaskInitInput,
  TaskPushInput,
  TaskPrInput,
  TaskMergeInput,
  TaskCleanupInput,
  TaskExecInput,
  MemoryInput,
  MemorySearchInput,
  MemoryFindInput,
  MemoryGetInput,
  MemoryListInput,
  MemorySaveInput,
  MemoryTraceInput,
  ExploreInput,
  DecideNextInput,
  ExploitInput,
  ConfirmInput,
  AuditInput,
  StreamInput,
  StreamListInput,
  StreamCreateInput,
  ReviewInput,
  VerifyInput,
  PrReviewInput,
  AiReviewInput,
  GhInput,
  ComputerUseInput,
  GoogleInput,
  GithubInput,
  GitDiffInput,
  BrowserInput,
  BrowserOpenInput,
  BrowserHeadedInput,
  BrowserPageInput,
  BrowserScreenshotInput,
  BrowserElementInput,
  BrowserFillInput,
  BrowserEvalInput,
  BrowserRawInput,
  BrowserGetInput,
  BrowserFindInput,
  BrowserWaitInput,
  BrowserDownloadInput,
  BrowserTabsInput,
  BrowserCookiesInput,
  BrowserNetworkInput,
  BrowserDialogInput,
  BrowserTraceInput,
  BrowserClipboardInput,
  LinearSearchInput,
  LinearIssueInput,
  LinearCreateIssueInput,
  LinearUpdateIssueInput,
  LinearListInput,
  LinearTeamScopedListInput,
  LinearCreateCommentInput,
  LinearIssueListInput,
  LinearCreateRelationInput,
  LinearDeleteRelationInput,
  LinearTriageIssueInput,
  SentryConfigInput,
  PosthogConfigInput,
  PosthogProjectsInput,
  PosthogQueryInput,
  PosthogCaptureInput,
  SentryProjectsInput,
  SentryIssuesInput,
  SentryIssueInput,
  SentryIssueEventInput,
  SentryEventInput,
  SentryTraceInput,
  WaitInput,
  TmpInput,
  MediaSvgConvertInput,
  MediaScreenshotRenderInput,
  ResearchIngestInput,
  DeploymentDetectInput,
  DeploymentContextInput,
  DeploymentListInput,
  DeploymentStatusInput,
  DeploymentLogsInput,
  DeploymentDeployInput,
  DeploymentEnvironmentInput,
  DeploymentRawInput,
  RailwayLogsInput,
  RailwayRedeployInput,
  WebsiteDeployInput,
  LifecycleUpdateInput,
  ReleaseInput,
  ServerInput,
  CheckFilesInput,
  EditFlowInput,
  MacExecInput,
  MacReadInput,
  MacWriteInput,
  MacSearchInput,
  MacListInput,
  MacProcessInput,
  MacPortInput,
  SubagentInput,
} satisfies Record<string, z.ZodType<unknown>>;

export type SchemaName = keyof typeof schemaRegistry;

export function getInputSchema(name: string): z.ZodType<unknown> | null {
  return name in schemaRegistry ? schemaRegistry[name as SchemaName] : null;
}

export const schemaTypeSignatures: Record<string, string> = {
  EmptyInput: '{ requestId?: string; taskSession?: string; dryRun?: boolean }',
  BranchInput: '{ branch?: string; pr?: string | number; github?: string; requestId?: string; taskSession?: string; dryRun?: boolean }',
  ArtifactsPublishInput: '{ target?: string; portlessName?: string; path?: string; name?: string; category?: string; template?: "research" | "spec" | "plan"; tailscaleBin?: string; requestId?: string; taskSession?: string; dryRun?: boolean }',
  ArtifactsRefreshInput: '{ tailscaleBin?: string; requestId?: string; taskSession?: string; dryRun?: boolean }',
  ArtifactsInput: '{ requestId?: string; taskSession?: string; dryRun?: boolean }',
  ArtifactsUiInput: '{ requestId?: string; taskSession?: string; dryRun?: boolean; timeout?: number }',
  ArtifactsSessionInput: '{ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }',
  ArtifactsDigitalEguideInput: '{ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; template?: "research" | "spec" | "plan"; timeout?: number }',
  DailySchedulesPublishInput: '{ kind: "security-scan" | "security-workpad" | "self-healing-workpad"; sourceFile?: string; content?: string; format?: "auto" | "json" | "markdown" | "text"; date?: string; title?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaSvgInput: '{ action: \"create\" | \"inspect\" | \"render\" | \"measure\" | \"edit\" | \"verify\" | \"snapshot\" | \"restore\"; input?: string; output?: string; svg?: string; svgFile?: string; document?: Record<string, unknown>; operations?: Array<Record<string, unknown>>; checks?: Array<Record<string, unknown>>; render?: { format?: \"png\"; width?: number; height?: number; scale?: number; background?: string; colorScheme?: \"light\" | \"dark\" | \"no-preference\" }; selectors?: string[]; snapshot?: boolean; snapshotName?: string; restoreFrom?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaAngleMeasureInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaAudioExtractInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaAudioNormalizeInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaBreakdownPlanInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaCameraMotionInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaClipSearchInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaComposeInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaDoctorInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaExportInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaFramesExtractInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaIngestInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaInstallInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaMotionTrackInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaObjectTrackInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaOverlayRenderInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaPoseEstimateInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaProbeInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaQaInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaSceneDetectInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaSportsScienceMetricsInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaTimelineValidateInput: '{ dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaTranscribeInput: '{ input: string; mode?: \"fixture\" | \"whisper.cpp\" | \"openai-whisper\"; fixtureText?: string; language?: string; model?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  CodeCallInput: '{ language: string; code?: string; codeFile?: string; stdin?: string; stdinFile?: string; mode: \"read\" | \"edit\" | \"verify\"; cwd?: string; timeout?: number; maxResultChars?: number; taskWorktree?: string; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }',
  CodeRunInput: '{ code: string; mode?: \"read\" | \"edit\" | \"verify\"; timeout?: number; memoryLimit?: number; maxOperations?: number; maxResultChars?: number; dryRun?: boolean; requestId?: string; taskSession?: string }',
  WorkflowIntentInput: '{ action: \"start\" | \"dispatch\"; workflow?: \"task\" | \"artifacts\" | \"media\"; area?: string; title?: string; eventFile?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BatchInput: '{ steps: Array<{ tool: string; input?: Record<string, unknown>; args?: Record<string, unknown>; parallel?: boolean }>; dryRun?: boolean; requestId?: string; taskSession?: string }',
  ToolsSearchInput: '{ query: string; limit?: number; category?: string; readOnly?: boolean; mutating?: boolean; detail?: \"compact\" | \"full\"; requestId?: string; taskSession?: string }',
  FsReadInput: '({ path: string; files?: never; offset?: number; limit?: number; from?: number; to?: number; full?: boolean; branch?: string; requestId?: string; taskSession?: string; workSession?: string } | { files: Array<{ path: string; offset?: number; limit?: number; from?: number; to?: number; full?: boolean }>; path?: never; offset?: never; limit?: never; from?: never; to?: never; full?: never; branch?: string; requestId?: string; taskSession?: string; workSession?: string })',
  FsSearchInput: '{ pattern: string; path?: string; paths?: string[]; include?: string; context?: number; maxResults?: number; branch?: string; requestId?: string; taskSession?: string; workSession?: string }',
  FsListInput: '{ path?: string; pattern?: string; depth?: number; tree?: boolean; dirs?: boolean; files?: boolean; branch?: string; requestId?: string; taskSession?: string; workSession?: string }',
  FsWriteInput: '{ path: string; content?: string; contentFile?: string; force?: boolean; append?: boolean; mkdirs?: boolean; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }',
  FsApplyPatchInput: '{ patchText?: string; patchFile?: string; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }',
  FsHttpInput: '{ url: string; method?: "get" | "post" | "put" | "patch" | "delete" | "head"; headers?: Record<string, string>; body?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  HttpInput: '{ url: string; method?: "get" | "post" | "put" | "patch" | "delete" | "head"; headers?: Record<string, string>; body?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  FsTrashInput: '{ path: string; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }',
  SessionStartInput: '({ kind: "task"; stream?: string; area?: string; title?: string; workflow?: "task" | "artifacts" | "media"; bodyFile?: string; startFrom?: "main" | "stream"; dryRun?: boolean; requestId?: string; taskSession?: string } | { kind: "work"; path?: string; title?: string; dryRun?: boolean; requestId?: string; taskSession?: string })',
  TaskStartInput: '{ stream?: string; area?: string; title?: string; workflow?: "task" | "artifacts" | "media"; description?: string; pr?: string | number; github?: string; bodyFile?: string; startFrom?: "main" | "stream"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  TaskInitInput: '{ area: string; branch: string; pr?: string | number; github?: string; worktree?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  TaskPushInput: '{ branch?: string; repo?: string; pr?: string | number; github?: string; message: string; changed?: boolean; files?: string[]; approved?: boolean; reason?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  TaskPrInput: '{ branch?: string; repo?: string; pr?: string | number; github?: string; taskOnly?: boolean; draft?: boolean; ready?: boolean; bodyTemplate?: string; ackWorkpadIncomplete?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  TaskMergeInput: '{ pr?: string | number; github?: string; wait?: boolean; squash?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  TaskCleanupInput: '{ branch?: string; force?: boolean; preview?: boolean; merged?: boolean; staleDays?: number; keep?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  TaskExecInput: '{ branch?: string; command: string[]; tddPhase?: "red" | "green" | "post"; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MemoryInput: '{ operation: "search" | "find" | "get" | "list" | "save" | "categories" | "trace"; keyword?: string; index?: number; category?: string; limit?: number; title?: string; file?: string; text?: boolean; byTitle?: boolean; traceId?: string; tool?: string; status?: "all" | "ok" | "error" | "blocked" | "timeout"; since?: string; until?: string; contains?: string; memoryTaskSession?: string; branch?: string; raw?: boolean; db?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MemorySearchInput: '{ keyword: string; limit?: number; category?: string; requestId?: string; taskSession?: string }',
  MemoryFindInput: '{ keyword: string; limit?: number; requestId?: string; taskSession?: string }',
  MemoryGetInput: '{ index: number; keyword: string; requestId?: string; taskSession?: string }',
  MemoryListInput: '{ category?: string; limit?: number; requestId?: string; taskSession?: string }',
  MemorySaveInput: '{ title: string; file?: string; content?: string; category?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MemoryTraceInput: '{ traceId?: string; tool?: string; status?: "all" | "ok" | "error" | "blocked" | "timeout"; since?: string; until?: string; contains?: string; taskSession?: string; branch?: string; limit?: number; raw?: boolean; db?: string; requestId?: string }',
  ExploreInput: '{ query: string; limit?: number; changedOnly?: boolean; reindex?: boolean; detail?: \"compact\" | \"full\"; requestId?: string; taskSession?: string }',
  DecideNextInput: '{ context?: string; markRead?: string; markRelevant?: string; markIrrelevant?: string; requestId?: string; taskSession?: string }',
  ExploitInput: '{ query?: string; target?: string; requestId?: string; taskSession?: string }',
  ConfirmInput: '{ verify?: boolean; test?: string; requestId?: string; taskSession?: string }',
  AuditInput: '{ scripts?: boolean; docs?: boolean; index?: boolean; requestId?: string; taskSession?: string }',
  StreamInput: '{ area: string; stream?: string; repo?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  StreamListInput: '{ repo?: string; requestId?: string; taskSession?: string }',
  StreamCreateInput: '{ area: string; sourceBranch?: string; repo?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  ReviewInput: "{ branch?: string; fix?: boolean; all?: boolean; base?: string; strict?: boolean; mine?: boolean; noTests?: boolean; requestId?: string; taskSession?: string }",
  VerifyInput: '{ branch?: string; base?: string; noStamp?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  PrReviewInput: '{ pr?: number; stdout?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  AiReviewInput: '{ pr?: number; noPost?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  GhInput: '{ action: string; args?: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }',
  ComputerUseInput: '{ action: "status" | "apps" | "windows" | "launch" | "open" | "snapshot" | "screenshot" | "click" | "fill" | "press" | "scroll" | "close" | "confirm" | "deny"; confirmationId?: string; approved?: true; target?: "desktop" | "browser"; timeout?: number; app?: string; windowId?: string; surface?: "window" | "menubar" | "menu" | "sheet" | "alert" | "focused"; browser?: "dia" | "chromium"; session?: string; headed?: boolean; url?: string; ref?: string; text?: string; key?: string; direction?: "up" | "down" | "left" | "right"; requestId?: string; taskSession?: string; dryRun?: boolean }',
  GoogleInput: '{ action: "status" | "connect" | "run"; args?: string[]; account?: string; mode?: "read" | "write"; approved?: boolean; approvalReason?: string; timeoutMs?: number; requestId?: string; taskSession?: string }',
  GithubInput: '{ operation: \"pr.view\" | \"pr.checks\" | \"pr.reviews\" | \"pr.files\" | \"pr.diff\" | \"pr.list\" | \"pr.merge\" | \"branch.compare\" | \"repo.view\" | \"raw\"; repo?: string; pr?: number; branch?: string; base?: string; head?: string; preset?: \"summary\" | \"review\" | \"merge\" | \"checks\" | \"files\" | \"full\"; fields?: string[]; limit?: number; state?: \"open\" | \"closed\" | \"merged\" | \"all\"; body?: string; bodyFile?: string; wait?: boolean; squash?: boolean; full?: boolean; mergeMethod?: \"merge\" | \"squash\" | \"rebase\"; rawArgs?: string[]; args?: string[]; reason?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  GitDiffInput: '{ branch?: string; base?: string; head?: string; paths?: string[]; stat?: boolean; files?: boolean; hunks?: boolean; patch?: boolean; nameOnly?: boolean; context?: number; maxBytes?: number; requestId?: string; taskSession?: string }',
  BrowserInput: '{ command?: string; url?: string; args?: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserOpenInput: '{ url: string; headed?: boolean; full?: boolean; preset?: \"desktop\" | \"mobile\" | \"tablet\" | \"ipad\" | \"iphone\"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: \"dark\" | \"light\" | \"no-preference\"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserHeadedInput: '{ url: string; provider?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserPageInput: '{ headed?: boolean; full?: boolean; preset?: \"desktop\" | \"mobile\" | \"tablet\" | \"ipad\" | \"iphone\"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: \"dark\" | \"light\" | \"no-preference\"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserScreenshotInput: '{ name?: string; full?: boolean; preset?: \"desktop\" | \"mobile\" | \"tablet\" | \"ipad\" | \"iphone\"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: \"dark\" | \"light\" | \"no-preference\"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserElementInput: '{ ref: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserFillInput: '{ ref: string; text: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserEvalInput: '{ js: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserRawInput: '{ args: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserGetInput: '{ target: "text" | "html" | "value" | "attribute" | "title" | "url"; selector?: string; attribute?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserFindInput: '{ by: "role" | "text" | "label" | "placeholder" | "alt" | "title" | "testid"; value: string; action: "click" | "fill" | "type" | "hover" | "focus" | "check" | "text"; text?: string; name?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserWaitInput: '{ target?: string; text?: string; url?: string; load?: string; conditionScript?: string; download?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserDownloadInput: '{ ref: string; path: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserTabsInput: '{ action?: "list" | "new" | "select" | "switch" | "close"; target?: string; url?: string; label?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserCookiesInput: '{ action?: "list" | "set" | "clear"; name?: string; value?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserNetworkInput: '{ args: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserDialogInput: '{ action: "accept" | "dismiss"; text?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserTraceInput: '{ action: "start" | "stop"; path?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  BrowserClipboardInput: '{ action: "read" | "write"; text?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LinearSearchInput: '{ search?: string; team?: string; first?: number; after?: string; filter?: string; requestId?: string; taskSession?: string }',
  LinearIssueInput: '{ identifier: string; requestId?: string; taskSession?: string }',
  LinearCreateIssueInput: '{ title: string; description?: string; team?: string; state?: string; labels?: string[]; priority?: number; assignee?: string; project?: string; cycle?: string; parent?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LinearUpdateIssueInput: '{ issueId: string; title?: string; description?: string; state?: string; labels?: string[]; priority?: number; assignee?: string; project?: string; cycle?: string; parent?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LinearListInput: '{ first?: number; after?: string; requestId?: string; taskSession?: string }',
  LinearTeamScopedListInput: '{ team?: string; requestId?: string; taskSession?: string }',
  LinearCreateCommentInput: '{ issueId: string; body: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LinearIssueListInput: '{ issueId: string; first?: number; after?: string; requestId?: string; taskSession?: string }',
  LinearCreateRelationInput: '{ issueId: string; relatedIssueId: string; type: "blocks" | "related" | "duplicate" | "similar"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LinearDeleteRelationInput: '{ relationId: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LinearTriageIssueInput: '{ issueId: string; action: "intake" | "accept" | "decline"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  SentryConfigInput: '{ verify?: boolean; requestId?: string; taskSession?: string }',
  PosthogConfigInput: '{ requestId?: string; taskSession?: string }',
  PosthogProjectsInput: '{ limit?: number; requestId?: string; taskSession?: string }',
  PosthogQueryInput: '{ sql: string; projectId?: string; limit?: number; requestId?: string; taskSession?: string }',
  PosthogCaptureInput: '{ event: string; distinctId: string; propertiesJson?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  SentryProjectsInput: '{ limit?: number; cursor?: string; requestId?: string; taskSession?: string }',
  SentryIssuesInput: '{ query?: string; project?: string; environment?: string[]; sort?: string; statsPeriod?: string; start?: string; end?: string; cursor?: string; limit?: number; expand?: string[]; collapse?: string[]; requestId?: string; taskSession?: string }',
  SentryIssueInput: '{ identifier: string; expand?: string[]; requestId?: string; taskSession?: string }',
  SentryIssueEventInput: '{ issueId: string; eventId?: string; full?: boolean; requestId?: string; taskSession?: string }',
  SentryEventInput: '{ eventId: string; project?: string; requestId?: string; taskSession?: string }',
  SentryTraceInput: '{ traceId: string; project?: string; query?: string; statsPeriod?: string; dataset?: string; field?: string[]; cursor?: string; limit?: number; requestId?: string; taskSession?: string }',
  WaitInput: '{ seconds?: number; duration?: string; detached?: boolean; status?: string; list?: boolean; reason?: string; deploy?: boolean; pr?: number; requestId?: string; taskSession?: string }',
  TmpInput: '{ action: string; name?: string; content?: string; ext?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaSvgConvertInput: '{ input: string; out: string; strategy?: \"wrapper\" | \"trace\" | \"both\" | \"auto\"; traceEngine?: \"auto\" | \"color\" | \"mono\"; optimize?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MediaScreenshotRenderInput: '{ input: string; out: string; width?: number; height?: number; theme?: \"dark\" | \"light\"; accent?: string; background?: string; padding?: number; fit?: \"contain\" | \"cover\"; pattern?: \"grid\" | \"lines\" | \"none\"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  ResearchIngestInput: '{ source: string; question?: string; mode?: "quick" | "standard" | "deep"; visual?: boolean; slidesMax?: number; videoMode?: "auto" | "transcript" | "understand"; keep?: boolean; outDir?: string; summarizeBin?: string; memoryTitle?: string; memoryCategory?: string; noMemorySave?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  DeploymentDetectInput: '{ provider: "railway" | "vercel" | "cloudflare"; timeout?: number; requestId?: string; taskSession?: string }',
  DeploymentContextInput: '{ provider: "railway" | "vercel" | "cloudflare"; action: "auth" | "current"; timeout?: number; requestId?: string; taskSession?: string }',
  DeploymentListInput: '{ provider: "railway" | "vercel" | "cloudflare"; resource: "projects" | "services" | "deployments" | "domains"; projectId?: string; environment?: string; serviceId?: string; cursor?: string; limit?: number; timeout?: number; requestId?: string; taskSession?: string }',
  DeploymentStatusInput: '{ provider: "railway" | "vercel" | "cloudflare"; deploymentId: string; serviceId?: string; environment?: string; timeout?: number; requestId?: string; taskSession?: string }',
  DeploymentLogsInput: '{ provider: "railway" | "vercel" | "cloudflare"; deploymentId?: string; serviceId?: string; environment?: string; cursor?: string; limit?: number; since?: string; until?: string; filter?: string; kind?: "runtime" | "build"; latest?: boolean; timeout?: number; requestId?: string; taskSession?: string }',
  DeploymentDeployInput: '{ provider: "railway" | "vercel" | "cloudflare"; action: "deploy" | "redeploy" | "promote"; target?: string; projectId?: string; serviceId?: string; source?: string; deploymentId?: string; environment?: string; wait?: boolean; approved?: boolean; approvalReason?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }',
  DeploymentEnvironmentInput: '{ provider: "railway" | "vercel" | "cloudflare"; action: "list" | "set" | "delete"; name?: string; value?: string; scope?: string; projectId?: string; environment?: string; serviceId?: string; skipDeploys?: boolean; approved?: boolean; approvalReason?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }',
  DeploymentRawInput: '{ provider: "railway" | "vercel" | "cloudflare"; args: string[]; approved?: boolean; approvalReason?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }',
  RailwayLogsInput: '{ service?: string; build?: boolean; errors?: boolean; network?: boolean; raw?: boolean; status?: boolean; filter?: string; lines?: number; requestId?: string; taskSession?: string }',
  RailwayRedeployInput: '{ service?: string; all?: boolean; wait?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  WebsiteDeployInput: '{ preview?: boolean; buildOnly?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }',
  LifecycleUpdateInput: '{ channel?: "stable" | "beta" | "canary" | "dev" | "nightly"; version?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  ReleaseInput: '{ action?: "start"; pr: number; repo?: string; channel?: "dev" | "canary" | "beta" | "stable"; mergeMethod?: "merge" | "squash" | "rebase"; releaseOnly?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string } | { action: "status" | "logs" | "attach" | "resume"; operationId: string; tailLines?: number; requestId?: string; taskSession?: string }',
  ServerInput: '{ action: "status" | "consuelo-reload" | "reload" | "restart" | "stop" | "start" | "logs"; dryRun?: boolean; requestId?: string; taskSession?: string }',
  CheckFilesInput: '{ branch?: string; files: string[]; stopOnFirstError?: boolean; requestId?: string; taskSession?: string }',
  EditFlowInput: '{ branch?: string; searchPattern: string; searchPaths: string[]; from: number; to: number; contentFile: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MacExecInput: '{ command?: string; executable?: string; args?: string[]; scriptFile?: string; stdin?: string; stdinFile?: string; cwd?: string; timeout?: number; maxResultChars?: number; fallbackReason?: string; relatedTaskSession?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MacReadInput: '{ path: string; requestId?: string; taskSession?: string }',
  MacWriteInput: '{ path: string; content?: string; contentFile?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MacSearchInput: '{ pattern: string; path?: string; include?: string; requestId?: string; taskSession?: string }',
  MacListInput: '{ path?: string; depth?: number; requestId?: string; taskSession?: string }',
  MacProcessInput: '{ action: "list" | "kill"; pid?: number; name?: string; dryRun?: boolean; requestId?: string; taskSession?: string }',
  MacPortInput: '{ action: "check" | "find"; port?: number; requestId?: string; taskSession?: string }',
  SubagentInput: '{ action?: "run" | "start" | "status" | "wait" | "logs" | "cancel" | "sessions" | "history" | "resume" | "handoff"; provider?: "codex" | "pi" | "opencode" | "grok"; model?: string; reasoningEffort?: "minimal" | "low" | "medium" | "high" | "xhigh"; bundle?: "core" | "media"; policy?: "read" | "edit"; instructionPath?: string; cwd?: string; runId?: string; conversationId?: string; query?: string; limit?: number; persistSession?: boolean; waitMs?: number; taskSession?: string; workSession?: string; timeoutMs?: number; outputFormat?: "text" | "json"; workspaceOnly?: boolean | "preferred" | "strict"; dryRun?: boolean; requestId?: string }',
};

export const outputTypeSignatures: Record<string, string> = {
  RawOutput: '{ raw?: string; [key: string]: unknown } | null',
  MacCallOutput: '{ stdout: string; stderr: string; cwd: string; executionMode: "shell" | "argv" | "script"; stdoutChars: number; stderrChars: number; truncated: boolean; stdoutLogPath?: string; stderrLogPath?: string; stdoutLogTruncated?: boolean; stderrLogTruncated?: boolean; stdoutLogError?: string; stderrLogError?: string; failureKind?: "exit" | "signal" | "timeout" | "runtime_missing" | "spawn" | "stdin" | "invalid_cwd" | "input_file"; signal?: string; fallbackReason?: string; relatedTaskSession?: string } | { command: string; resolvedArgs: Record<string, unknown> } | null',
  MediaScreenshotResult: '{ schema: \"media.screenshot-result.v1\"; ok: true; id: string; source: { path: string }; output: { path: string; width: number; height: number; format: \"png\"; fileSizeBytes: number }; template: { theme: \"dark\" | \"light\"; accent: string; background: string; padding: number; fit: \"contain\" | \"cover\"; pattern: \"grid\" | \"lines\" | \"none\" }; toolVersions: Record<string, string>; deterministic: true }',
  BatchOutput: '{ results: Array<ToolResult<unknown>>; completed: number }',
  FsReadOutput: '({ type: "text-full"; path: string; mime: string; encoding: "utf8"; sizeBytes: number; lines: number; content: string } | { type: "text-page"; path: string; mime: string; encoding: "utf8"; offset: number; limit: number; content: string; truncated: boolean; next?: number; totalLines?: number } | { type: "binary"; path: string; mime?: string; sizeBytes: number; message: string } | { type: "media"; path: string; mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp"; sizeBytes: number; encoding: "base64"; content: string }) | { type: "error"; code: string; path?: string; message: string } | { results: Array<{ path: string; ok: true; page: ({ type: "text-full"; path: string; mime: string; encoding: "utf8"; sizeBytes: number; lines: number; content: string } | { type: "text-page"; path: string; mime: string; encoding: "utf8"; offset: number; limit: number; content: string; truncated: boolean; next?: number; totalLines?: number } | { type: "binary"; path: string; mime?: string; sizeBytes: number; message: string } | { type: "media"; path: string; mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp"; sizeBytes: number; encoding: "base64"; content: string }) } | { path: string; ok: false; error: { type: "error"; code: string; path?: string; message: string } }> }',
  FsSearchOutput: '{ type: "search-results"; pattern: string; root: string; matches: Array<{ type: "match"; path: string; line: number; text: string; before?: Array<{ line: number; text: string }>; after?: Array<{ line: number; text: string }> }>; truncated: boolean; limit: number; reads?: Array<{ path: string; ok: true; ranges: Array<{ from: number; to: number }>; page: ({ type: "text-page"; path: string; mime: string; encoding: "utf8"; offset: number; limit: number; content: string; truncated: boolean; next?: number; totalLines?: number } | { type: "binary"; path: string; mime?: string; sizeBytes: number; message: string } | { type: "media"; path: string; mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp"; sizeBytes: number; encoding: "base64"; content: string }) } | { path: string; ok: false; ranges: Array<{ from: number; to: number }>; error: { type: "error"; code: string; path?: string; message: string } }> }',
  TaskCurrentOutput: '{ branch: string; area: string; prNumber?: number; worktree: string } | null',
  TaskPinOutput: '{ branch: string }',
  TaskEnsureSyncedOutput: '{ synced: boolean; branch: string; area: string; behind?: number; action?: string }',
  SubagentOutput: '{ action?: "run" | "start" | "status" | "wait" | "logs" | "cancel" | "sessions" | "history" | "resume" | "handoff"; runId?: string; requestId?: string; conversationId?: string; nativeSessionId?: string; conversations?: Array<{ conversationId: string; nativeId: string; provider: "codex" | "pi" | "opencode" | "grok"; title: string; cwd: string; updatedAt: string; source?: string }>; conversation?: { conversationId: string; nativeId: string; provider: "codex" | "pi" | "opencode" | "grok"; title: string; cwd: string; updatedAt: string; source?: string }; history?: { messages: Array<{ role: "user" | "assistant"; text: string }>; truncated: boolean }; handoff?: { source: { conversationId: string; nativeId: string; provider: "codex" | "pi" | "opencode" | "grok"; title: string; cwd: string; updatedAt: string; source?: string }; history: { messages: Array<{ role: "user" | "assistant"; text: string }>; truncated: boolean }; guidance: string }; provider: "codex" | "pi" | "opencode" | "grok"; model?: string; reasoningEffort?: "minimal" | "low" | "medium" | "high" | "xhigh"; bundle: "core" | "media"; outputFormat: "text" | "json"; mode: "work"; policy: "read" | "edit"; status: "starting" | "running" | "completed" | "failed" | "cancelled" | "completion_unknown" | "not_configured" | "not_supported" | "timed_out"; capabilities?: { modelSelection: boolean; reasoningEffort: boolean; strictWorkspaceOnly: boolean; edit: boolean; detachedExecution: boolean }; unsupportedCapabilities?: string[]; cwd: string; instructionPath: string; command: string[]; stdout: string; stderr: string; exitCode: number; finalMessage?: string; summary?: { traceId: string; compact: string; filesRead: string[]; filesEdited: string[]; toolsCalled: string[]; traceEvents: Array<{ tool: string; status: string; input?: string; output?: string; traceId?: string }> }; rawLogPath?: string; stdoutLogPath?: string; stderrLogPath?: string; stdoutChars?: number; stderrChars?: number; usage?: { inputTokens?: number; cachedInputTokens?: number; outputTokens?: number; reasoningOutputTokens?: number }; durationMs: number; audit: { taskSession?: string; workSession?: string; branch?: string; workspaceOnly: "preferred" | "strict" | false; rawShellUsed: boolean } }',
  ToolsSearchOutput: '{ query: string; confidence: \"high\" | \"medium\" | \"low\"; ambiguous: boolean; retrievalMode: \"exact\" | \"deterministic\" | \"semantic-fallback\" | \"abstain\"; recommended?: string; matches: Array<{ name: string; category?: string; description?: string; capabilities: { readOnly: boolean; mutating: boolean }; inputSignature?: string; sessionRequired?: boolean }>; diagnostics?: Record<string, unknown> }',
};

