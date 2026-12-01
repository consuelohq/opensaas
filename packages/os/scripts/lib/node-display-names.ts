/** Display names are independent of routing IDs and device keys. */
export function deviceFamilyName(platform: string | undefined, name: string | undefined): string {
  const value = (name ?? '').trim();
  const compact = value.toLowerCase().replace(/[\s_-]+/g, '');
  if (compact.includes('macbookair')) return 'MacBook Air';
  if (compact.includes('macbookpro')) return 'MacBook Pro';
  if (compact.includes('macmini')) return 'Mac mini';
  if (compact.includes('macstudio')) return 'Mac Studio';
  if (compact.includes('macpro')) return 'Mac Pro';
  if (compact.includes('imac')) return 'iMac';
  if (compact.includes('macbook')) return 'MacBook';
  if (/^cloud(?:node)?(?:\d+)?$/.test(compact)) return 'Cloud';
  if (platform === 'darwin') return 'Mac';
  if (platform === 'linux') return 'Linux';
  if (platform === 'win32' || platform === 'windows') return 'Windows';
  return value || 'Unknown node';
}

export function isGenericNodeName(name: string | undefined): boolean {
  const value = (name ?? '').trim();
  return !value || /^(local(?:host)?|unknown(?: node)?|node[_-].*|node)$/i.test(value);
}

/** Names are allocated once, not derived from the ordering of a live node list. */
export function allocateNodeDisplayName(base: string, occupiedNames: readonly string[]): string {
  const normalized = (value: string) => value.trim().replace(/^Cloud node(?=\s|$)/i, 'Cloud').toLowerCase();
  const occupied = new Set(occupiedNames.map(normalized));
  if (!occupied.has(normalized(base))) return base;
  let suffix = 2;
  while (occupied.has(normalized(`${base} ${suffix}`))) suffix++;
  return `${base} ${suffix}`;
}

export function registeredNodeDisplayName(input: {
  existingName?: string;
  requestedName?: string;
  platform?: string;
  occupiedNames: readonly string[];
}): string {
  if (input.existingName?.trim().toLowerCase() === 'cloud node') {
    return allocateNodeDisplayName('Cloud', input.occupiedNames);
  }
  if (input.existingName && !isGenericNodeName(input.existingName)) return input.existingName;
  const requested = input.requestedName?.trim() || input.existingName;
  const family = deviceFamilyName(input.platform, requested);
  // An old client may provide no hardware information. Keep explicit names
  // supplied by older clients rather than misclassifying an arbitrary device.
  const base = family === 'Mac' && requested && !isGenericNodeName(requested)
    ? requested
    : family;
  if (isGenericNodeName(base)) return input.existingName || base;
  return allocateNodeDisplayName(base, input.occupiedNames);
}

/** Only repair legacy placeholder names, not operator-assigned names. */
export function heartbeatNodeDisplayName(
  existing: string,
  platform: string | undefined,
  reported: string | undefined,
  occupied: readonly string[],
): string {
  if (existing.trim().toLowerCase() === 'cloud node' && platform === 'linux') {
    return allocateNodeDisplayName('Cloud', occupied);
  }
  if (!isGenericNodeName(existing) || !reported) return existing;
  if (platform === 'darwin' && /^(Mac mini|MacBook Air|MacBook Pro|Mac Studio|Mac Pro|iMac|MacBook)$/.test(reported)) {
    return allocateNodeDisplayName(reported, occupied);
  }
  return existing;
}
