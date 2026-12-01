import { describe, expect, it } from 'vitest';
import { deviceFamilyName, allocateNodeDisplayName, registeredNodeDisplayName, heartbeatNodeDisplayName } from '../scripts/lib/node-display-names';
import { traceNodeLabel, traceNodeId, traceRouteSource, setTraceNodeDisplayNames } from '../scripts/lib/trace-site-inspector/model';

describe('human-readable node identity', () => {
  it('uses device families without a suffix for the first device', () => {
    expect(deviceFamilyName('darwin', 'picasso’s mac mini')).toBe('Mac mini');
    expect(deviceFamilyName('darwin', 'MacBookAir9,1')).toBe('MacBook Air');
    expect(deviceFamilyName('darwin', 'MacBook Pro')).toBe('MacBook Pro');
    expect(deviceFamilyName('linux', 'Cloud node')).toBe('Cloud');
    expect(allocateNodeDisplayName('Mac mini', [])).toBe('Mac mini');
    expect(allocateNodeDisplayName('Mac mini', ['Mac mini', 'Mac mini 2'])).toBe('Mac mini 3');
    expect(allocateNodeDisplayName('MacBook Air', ['Mac mini'])).toBe('MacBook Air');
    expect(allocateNodeDisplayName('Cloud', ['Cloud node'])).toBe('Cloud 2');
  });

  it('preserves a registered name on reconnect instead of reallocating it', () => {
    expect(registeredNodeDisplayName({ existingName: 'Mac mini 2', requestedName: 'local', platform: 'darwin', occupiedNames: ['Mac mini'] })).toBe('Mac mini 2');
    expect(registeredNodeDisplayName({ requestedName: 'MacBook Air', platform: 'darwin', occupiedNames: ['MacBook Air'] })).toBe('MacBook Air 2');
  });

  it('migrates only generic names using an authenticated device family and preserves custom labels', () => {
    expect(heartbeatNodeDisplayName('local', 'darwin', 'Mac mini', ['Mac mini'])).toBe('Mac mini 2');
    expect(heartbeatNodeDisplayName('local', 'darwin', 'MacBook Air', [])).toBe('MacBook Air');
    expect(heartbeatNodeDisplayName('Cloud node', 'linux', undefined, [])).toBe('Cloud');
    expect(heartbeatNodeDisplayName('Mac mini 2', 'darwin', 'Mac mini', [])).toBe('Mac mini 2');
    expect(heartbeatNodeDisplayName('Travel Mac', 'darwin', 'MacBook Air', [])).toBe('Travel Mac');
    expect(heartbeatNodeDisplayName('local', 'darwin', undefined, [])).toBe('local');
    expect(heartbeatNodeDisplayName('local', 'linux', 'Mac mini', [])).toBe('local');
  });

  it('uses current registry names by ID without changing recorded identity or route', () => {
    setTraceNodeDisplayNames([{ nodeId: 'node_abc', displayName: 'Mac mini' }, { nodeId: 'node_def', displayName: 'MacBook Air' }]);
    try {
      const row = { resolvedNodeId: 'node_abc', resolvedNodeName: 'local', routeSource: 'default' };
      expect(traceNodeLabel(row)).toBe('Mac mini');
      expect(traceNodeId(row)).toBe('node_abc');
      expect(traceRouteSource(row)).toBe('default');
      expect(traceNodeLabel({ nodeId: 'node_def' })).toBe('MacBook Air');
      expect(traceNodeLabel({ nodeId: 'node_unrecognized' })).toBe('Unknown node');
      expect(traceNodeLabel({ nodeId: 'node_unrecognized', nodeName: 'local' })).toBe('Unknown node');
      expect(traceNodeLabel({})).toBe('');
    } finally { setTraceNodeDisplayNames([]); }
  });
});
