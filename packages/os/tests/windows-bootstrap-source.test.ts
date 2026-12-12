import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const osRoot = resolve(import.meta.dirname, '..');
const source = (path: string): string =>
  readFileSync(resolve(osRoot, path), 'utf8');

describe('Windows PowerShell bootstrap source', () => {
  it('provisions digest-verified native ingress and tunnel dependencies before registering the service', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    expect(bootstrap).toContain('cloudflared-windows-amd64.exe');
    expect(bootstrap).toContain('5253e66f1f493c4e13539749f1aa86fd0c61e3072900fec29a44ba046a6d97e2');
    expect(bootstrap).toContain('1708333f79e274c7697285afe6d592ab39314e0b131e9ec6bea08ad27df62ebf');
    expect(bootstrap).toContain('5cb9ab71e5756ce72840b8234177a2f40c8b4ab47a806b8e841e2b784e9df62b');
    expect(bootstrap.indexOf('Install-VerifiedWindowsConnectorDependencies -ResolvedHome')).toBeLessThan(bootstrap.indexOf('install-service `'));
    expect(source('scripts/server/supervisor.ts')).toContain('startWindowsSupervisedSidecars');
  });
  it('only elevates a fixed legacy removal after account and path checks', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    expect(bootstrap.match(/-Verb RunAs/g)).toHaveLength(1);
    expect(bootstrap).toContain("Start-Process -FilePath $sc -ArgumentList 'delete ConsueloOS' -Verb RunAs");
    expect(bootstrap.indexOf('$registered.ImagePath -ne')).toBeLessThan(bootstrap.indexOf('Stop-Service'));
    expect(bootstrap).toContain("$registered.ObjectName -ne 'NT SERVICE\\ConsueloOS'");
    expect(bootstrap).toContain('Start-Service -Name ConsueloOS -ErrorAction Stop');
    expect(bootstrap.indexOf('Assert-ConsueloStartupPath -ResolvedHome')).toBeGreaterThan(0);
    expect(bootstrap.indexOf('Assert-ConsueloStartupPath -ResolvedHome')).toBeLessThan(bootstrap.indexOf('Remove-ConsueloLegacyService -ResolvedHome'));
    expect(bootstrap).not.toContain('/grant');
    expect(bootstrap).not.toContain('Run as administrator');
  });

  it('does not require a user to edit a custom home parent or drive ACL during migration', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    expect(bootstrap).not.toContain('foreach ($directory in @($ResolvedHome, (Split-Path -Parent $ResolvedHome)))');
    expect(bootstrap).toContain('if ($parent -eq $profileDirectory');
    expect(bootstrap).toContain('GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier])');
    expect(bootstrap).toContain('$acl.RemoveAccessRuleSpecific($rule)');
    expect(bootstrap).not.toContain('/remove:g');
    expect(bootstrap).toContain('Remove-ConsueloLegacyGrants -ResolvedHome $ResolvedHome');
    expect(source('scripts/testing/windows-platform-acceptance.ps1')).toContain('Legacy cleanup changed an unrelated parent ACL.');
  });

  it('preserves the public Home flag without shadowing PowerShell HOME', () => {
    const bootstrap = source('scripts/bootstrap.ps1');

    expect(bootstrap).not.toMatch(/\[string\]\$Home\b/);
    expect(bootstrap).toContain("[Alias('Home')]");
    expect(bootstrap).toContain('[string]$ConsueloHome');
    expect(bootstrap).toContain('GetFullPath($ConsueloHome)');
  });

  it('rejects unsupported hosts before any download, directory, Bun, or service mutation', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    const main = bootstrap.slice(
      bootstrap.indexOf('function Invoke-ConsueloWindowsBootstrap'),
    );

    expect(main.indexOf('Assert-SupportedWindowsHost')).toBeGreaterThan(-1);
    expect(main.indexOf('Assert-SupportedWindowsHost')).toBeLessThan(
      main.indexOf('New-Item'),
    );
    expect(main.indexOf('Assert-SupportedWindowsHost')).toBeLessThan(
      main.indexOf('Invoke-WebRequest'),
    );
    expect(main.indexOf('Assert-SupportedWindowsHost')).toBeLessThan(
      main.indexOf('Install-BunRuntime'),
    );
    expect(main.indexOf('Assert-SupportedWindowsHost')).toBeLessThan(
      main.indexOf('install-service'),
    );
  });

  it('detects native Windows safely under Windows PowerShell 5.1 strict mode', () => {
    const bootstrap = source('scripts/bootstrap.ps1');

    expect(bootstrap).toContain('Test-Path variable:IsWindows');
    expect(bootstrap).toContain("$env:OS -eq 'Windows_NT'");
    expect(bootstrap).not.toContain('if (-not $IsWindows');
    expect(bootstrap).not.toContain('[System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture');
    expect(bootstrap).toContain('Get-CimInstance Win32_Processor');
    expect(bootstrap).toContain('[Environment]::Is64BitOperatingSystem');
  });

  it('provisions the baked trust anchor before lifecycle activation', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    expect(bootstrap).toContain('__CONSUELO_RELEASE_PUBLIC_KEYS_BASE64__');
    expect(bootstrap).toContain('trusted-release-keys.json');
    expect(bootstrap).toContain('IsReadOnly = $true');
    expect(bootstrap.indexOf('Set-ConsueloReleaseTrust -ResolvedHome')).toBeLessThan(bootstrap.indexOf('Remove-ConsueloLegacyService -ResolvedHome'));
    expect(bootstrap.indexOf('Set-ConsueloReleaseTrust -ResolvedHome')).toBeLessThan(bootstrap.lastIndexOf("scripts\\lifecycle.ts"));
  });

  it('downloads Consuelo bytes to a temporary file and verifies SHA-256 before extraction or execution', () => {
    const bootstrap = source('scripts/bootstrap.ps1');

    expect(bootstrap).toContain('Get-FileHash');
    expect(bootstrap).toContain('-Algorithm SHA256');
    expect(bootstrap).toContain('CONSUELO_WINDOWS_BUNDLE_SHA256');
    expect(bootstrap).toContain('checksum mismatch');
    expect(bootstrap.indexOf('Get-FileHash')).toBeLessThan(
      bootstrap.indexOf('tar.exe'),
    );
    expect(bootstrap).not.toContain('Invoke-Expression');
  });

  it('uses the Bun-owned installer path, copies a verified service executable into the protected home, and never requires WSL', () => {
    const bootstrap = source('scripts/bootstrap.ps1');

    expect(bootstrap).toContain('https://bun.sh/install.ps1');
    expect(bootstrap).toContain('.bun\\bin\\bun.exe');
    expect(bootstrap).toContain("Join-Path $binDirectory 'bun.exe'");
    expect(bootstrap).toContain('Copy-Item -LiteralPath $file.Source');
    expect(bootstrap).toContain('$sourceHash');
    expect(bootstrap).toContain('Get-FileHash -LiteralPath $file.Destination');
    expect(bootstrap).toContain('--bun $serviceBunExecutable');
    expect(bootstrap).toContain('BUN_BIN');
    expect(bootstrap).not.toMatch(/\bwsl\.exe\b/i);
  });

  it('keeps the Bun install output out of the returned executable path', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    expect(bootstrap).toContain('& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $installer | Out-Host');
    expect(bootstrap).toContain('if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $ownedBun))');
  });

  it('installs bootstrap dependencies from the verified lockfile before running the lifecycle', () => {
    const bootstrap = source('scripts/bootstrap.ps1');
    const install = bootstrap.indexOf('install --frozen-lockfile --production');
    expect(install).toBeGreaterThan(bootstrap.indexOf('checksum mismatch'));
    expect(install).toBeLessThan(bootstrap.lastIndexOf("scripts\\lifecycle.ts"));
  });

  it('provides actionable execution-policy guidance without a dead browser helper', () => {
    const bootstrap = source('scripts/bootstrap.ps1');

    expect(bootstrap).not.toContain('function Open-ConsueloAuthorization');
    expect(bootstrap).toContain('Set-ExecutionPolicy -Scope Process Bypass');
    expect(bootstrap).toContain(
      'powershell.exe -NoProfile -ExecutionPolicy Bypass -File',
    );
  });
});

describe('Windows native acceptance source', () => {
  it('does not forward stale compression metadata from either decoded fixture proxy hop', () => {
    const fixture = source('scripts/testing/windows-installer-fixture.ts');
    expect(fixture.match(/headers\.set\('accept-encoding',\s*'identity'\)/g)).toHaveLength(2);
    expect(fixture.match(/responseHeaders\.delete\('content-encoding'\)/g)).toHaveLength(2);
    expect(fixture.match(/responseHeaders\.delete\('content-length'\)/g)).toHaveLength(2);
  });
  it('isolates the inbox PowerShell module path from the PowerShell 7 parent', () => {
    const fixture = source('scripts/testing/windows-installer-fixture.ts');

    expect(fixture).toContain("name.toLowerCase() !== 'psmodulepath'");
    expect(fixture).toContain("PSModulePath: join(legacyPowerShellRoot, 'Modules')");
    expect(fixture).toContain("join(legacyPowerShellRoot, 'powershell.exe')");
  });

  it('does not shadow PowerShell HOME with a case-insensitive local variable', () => {
    const acceptance = source(
      'scripts/testing/windows-platform-acceptance.ps1',
    );

    expect(acceptance).not.toMatch(/^\s*\$home\s*=/im);
    expect(acceptance).toContain(
      "$consueloHome = Join-Path $testProfile '.consuelo'",
    );
    expect(acceptance).toContain('--home $consueloHome');
  });

  it('preserves the intended readiness error when the health response stays null', () => {
    const acceptance = source(
      'scripts/testing/windows-platform-acceptance.ps1',
    );

    expect(acceptance).toContain(
      "if (-not $health -or $health.name -ne 'consuelo-os')",
    );
  });
});

describe('Windows browser-first device authorization', () => {
  it('opens the verification URL and copies fallback text with native Windows tools', () => {
    const installer = source('scripts/install.ts');

    expect(installer).toContain("process.platform === 'win32'");
    expect(installer).toContain("'rundll32.exe'");
    expect(installer).toContain("'url.dll,FileProtocolHandler'");
    expect(installer).not.toContain('Start-Process -FilePath $args[0]');
    expect(installer).toContain("'clip.exe'");
    expect(installer).toContain('if (!input.browserOpened)');
    expect(installer).toContain('Open this link to continue:');
    expect(installer).not.toContain('Full URL: ${sanitizedVerificationUrl}');
  });
});
