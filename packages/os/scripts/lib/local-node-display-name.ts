import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { deviceFamilyName } from './node-display-names';

export function detectLocalDeviceDisplayName(): string {
  const platform = os.platform();
  if (platform === 'darwin') {
    try {
      const output: unknown = JSON.parse(execFileSync('/usr/sbin/system_profiler', [
        'SPHardwareDataType', '-json', '-detailLevel', 'mini',
      ], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }));
      if (typeof output === 'object' && output !== null && 'SPHardwareDataType' in output) {
        const hardware = output.SPHardwareDataType;
        const model: unknown = Array.isArray(hardware) ? hardware[0]?.machine_name : undefined;
        if (typeof model === 'string' && model.trim()) return deviceFamilyName(platform, model);
      }
    } catch {
      // Hardware reporting is best-effort; never block installation on it.
    }
  }
  return deviceFamilyName(platform, os.hostname());
}
