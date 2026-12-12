[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

if ($env:OS -ne 'Windows_NT') {
  throw 'Windows platform acceptance must run on native Windows.'
}

$packageRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$bootstrap = Join-Path $packageRoot 'scripts\bootstrap.ps1'
$platformCli = Join-Path $packageRoot 'scripts\windows-platform.ts'
$builtService = Join-Path $packageRoot 'native\windows-service\bin\Release\Consuelo.Windows.Service.exe'
if (-not (Test-Path -LiteralPath $builtService)) {
  throw "Windows service build output is missing: $builtService"
}

$originalProfile = $env:USERPROFILE
$originalHome = $env:HOME
$originalPath = $env:PATH
$testProfile = Join-Path $env:RUNNER_TEMP 'Consuelo Windows Profile'
$consueloHome = Join-Path $testProfile '.consuelo'
$serviceBun = Join-Path $consueloHome 'bin\bun.exe'
$serviceHost = Join-Path $consueloHome 'bin\Consuelo.Windows.Service.exe'
$bundleDigest = ('a' * 64)
$release = Join-Path $consueloHome "runtime\releases\sha256-$bundleDigest"
$current = Join-Path $consueloHome 'runtime\current'
$workspaceMarker = Join-Path $consueloHome 'workspace.json'
$contentMarker = Join-Path $consueloHome 'content\custom\owned-by-user.txt'
$installed = $false
$ownedBun = $null

try {
  Remove-Item -LiteralPath $testProfile -Recurse -Force -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Path $testProfile -Force | Out-Null
  $env:BUN_INSTALL = Join-Path $testProfile '.bun'
  $env:USERPROFILE = $testProfile
  $env:HOME = $testProfile
  $env:PATH = (($originalPath -split ';') | Where-Object { $_ -notmatch '(?i)bun' }) -join ';'

  Write-Host 'Checking Bun on a clean profile.'
  $ownedBun = & $bootstrap -ResolveBunOnly
  if ($ownedBun -isnot [string]) { throw 'Clean-profile Bun resolution must return exactly one executable path.' }
  $ownedBun = $ownedBun.Trim()
  if (-not (Test-Path -LiteralPath $ownedBun)) {
    throw 'Clean-profile Bun installation did not produce an executable.'
  }
  if (-not $ownedBun.StartsWith($testProfile, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Clean-profile Bun installation escaped USERPROFILE: $ownedBun"
  }

  $existingBun = (& $bootstrap -ResolveBunOnly -SkipBunInstall | Select-Object -Last 1).Trim()
  if ($existingBun -ne $ownedBun) {
    throw 'Existing-Bun resolution did not reuse the persisted Bun-owned executable.'
  }

  # Exercise the inbox Windows PowerShell used by the public install command.
  $legacyBun = (& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $bootstrap -ResolveBunOnly -SkipBunInstall | Select-Object -Last 1)
  if ($LASTEXITCODE -ne 0 -or $legacyBun.Trim() -ne $ownedBun) {
    throw 'Windows PowerShell 5.1 bootstrap preflight failed.'
  }

  New-Item -ItemType Directory -Path (Split-Path $serviceHost), (Join-Path $release 'scripts\server'), (Split-Path $contentMarker) -Force | Out-Null
  Copy-Item -LiteralPath $ownedBun -Destination $serviceBun -Force
  if ((Get-FileHash -LiteralPath $ownedBun -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $serviceBun -Algorithm SHA256).Hash) {
    throw 'Protected service Bun copy failed integrity verification.'
  }
  Copy-Item -LiteralPath $builtService -Destination $serviceHost -Force
  Set-Content -LiteralPath (Join-Path $release 'scripts\server\supervisor.ts') -Encoding utf8 -Value @'
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 46321,
  fetch() {
    return Response.json({ name: 'consuelo-os', version: 'windows-acceptance' });
  },
});
process.on('SIGTERM', () => server.stop(true));
'@
  New-Item -ItemType Junction -Path $current -Target $release | Out-Null
  Set-Content -LiteralPath $workspaceMarker -Encoding utf8 -Value '{"workspace":"preserve"}'
  Set-Content -LiteralPath $contentMarker -Encoding utf8 -Value 'preserve'

  # Recreate the previous direct grants inside the disposable test profile.
  # Keep the real profile and machine service registry out of this fixture.
  & {
    . $bootstrap -ResolveBunOnly -SkipBunInstall | Out-Null
    $sidOutput = (& sc.exe showsid ConsueloOS | Out-String)
    if ($sidOutput -notmatch 'S-1-5-80(?:-\d+){5}') { throw 'Missing legacy service SID.' }
    $sid = $Matches[0]
    $identity = [Security.Principal.SecurityIdentifier]::new($sid)
    $profileSecurity = Get-Acl -LiteralPath $testProfile
    $profileSecurity.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
      $identity, [Security.AccessControl.FileSystemRights]::Traverse, [Security.AccessControl.AccessControlType]::Allow))
    [IO.Directory]::SetAccessControl($testProfile, $profileSecurity)
    $homeSecurity = Get-Acl -LiteralPath $consueloHome
    $homeSecurity.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
      $identity, [Security.AccessControl.FileSystemRights]::Modify,
      [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit',
      [Security.AccessControl.PropagationFlags]::None, [Security.AccessControl.AccessControlType]::Allow))
    [IO.Directory]::SetAccessControl($consueloHome, $homeSecurity)
    $parentAcl = (Get-Acl -LiteralPath $testProfile).Sddl
    if (-not (Get-Acl -LiteralPath $consueloHome).Sddl.Contains($sid)) { throw 'Legacy grant fixture missing.' }
    Remove-ConsueloLegacyGrants -ResolvedHome $consueloHome -ServiceSid $sid
    if ((Get-Acl -LiteralPath $consueloHome).Sddl.Contains($sid)) { throw 'Legacy modify grant was not removed.' }
    if ((Get-Acl -LiteralPath $testProfile).Sddl -ne $parentAcl) { throw 'Legacy cleanup changed an unrelated parent ACL.' }
    Write-Host 'Standard-user legacy grant cleanup passed.'
  }

  Write-Host 'Starting native host.'
  & $ownedBun $platformCli install-service --home $consueloHome --bun $serviceBun --service-host $serviceHost --json
  if ($LASTEXITCODE -ne 0) { throw 'Native Windows service installation failed.' }
  $installed = $true

  # Prove the actual Windows file attributes pass the lifecycle trust reader.
  Write-Host 'Checking release trust.'
  $trustPath = Join-Path $consueloHome 'runtime\trusted-release-keys.json'
  $priorTrust = $env:CONSUELO_RELEASE_PUBLIC_KEYS_BASE64
  try {
    $fixture = '{"windows-acceptance":"-----BEGIN PUBLIC KEY-----\nfixture\n-----END PUBLIC KEY-----"}'
    $env:CONSUELO_RELEASE_PUBLIC_KEYS_BASE64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($fixture))
    & {
      . $bootstrap -ResolveBunOnly -SkipBunInstall | Out-Null
      Set-ConsueloReleaseTrust -ResolvedHome $consueloHome
    }
    if (-not (Get-Item -LiteralPath $trustPath).IsReadOnly) {
      throw 'Windows bootstrap trust file is not read-only.'
    }
    Push-Location $packageRoot
    try {
      & $ownedBun -e "import { trustedReleaseKeysFromEnvironment } from './scripts/lifecycle.ts'; import { join } from 'node:path'; const keys = trustedReleaseKeysFromEnvironment(join(process.env.USERPROFILE, '.consuelo')); if (!keys['windows-acceptance']) process.exit(1);"

      if ($LASTEXITCODE -ne 0) { throw 'Native Windows lifecycle rejected its bootstrap trust file.' }
    } finally {
      Pop-Location
    }
  } finally {
    $env:CONSUELO_RELEASE_PUBLIC_KEYS_BASE64 = $priorTrust
    if (Test-Path -LiteralPath $trustPath) {
      (Get-Item -LiteralPath $trustPath).IsReadOnly = $false
      Remove-Item -LiteralPath $trustPath -Force
    }
  }

  $deadline = [DateTime]::UtcNow.AddSeconds(30)
  do {
    try {
      $health = Invoke-RestMethod -Uri 'http://127.0.0.1:46321/health' -TimeoutSec 2
    }
    catch {
      $health = $null
      Start-Sleep -Milliseconds 500
    }
  } while (-not $health -and [DateTime]::UtcNow -lt $deadline)
  if (-not $health -or $health.name -ne 'consuelo-os') { throw 'Native Windows service health did not become ready.' }

  Write-Host 'Checking startup entry, restart and uninstall.'
  $startup = (Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').ConsueloOS
  if (-not $startup.Contains($serviceHost) -or -not $startup.Contains('--user-agent')) { throw 'No user sign-in entry.' }
  if (Get-Service ConsueloOS -ErrorAction SilentlyContinue) { throw 'Unexpected machine service.' }

  $status = & $ownedBun $platformCli status --home $consueloHome --bun $serviceBun --service-host $serviceHost --json | ConvertFrom-Json
  if ($status.state -ne 'running') { throw "Unexpected Windows service state: $($status.state)" }
  & $ownedBun $platformCli restart --home $consueloHome --bun $serviceBun --service-host $serviceHost --json | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Native Windows service restart failed.' }
  $diagnostics = & $ownedBun $platformCli diagnostics --home $consueloHome --bun $serviceBun --service-host $serviceHost --json | ConvertFrom-Json
  if ($diagnostics.bunExecutable -ne $serviceBun) { throw 'Diagnostics did not report the protected persisted Bun path.' }

  $acl = (& icacls.exe $consueloHome 2>&1 | Out-String)
  if ($acl -match 'NT SERVICE\\ConsueloOS') { throw 'Legacy service still has access.' }

  & $ownedBun $platformCli uninstall-service --home $consueloHome --bun $serviceBun --service-host $serviceHost --dry-run --json | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Windows uninstall dry run failed.' }
  if ((& $ownedBun $platformCli status --home $consueloHome --json | ConvertFrom-Json).state -ne 'running') { throw 'Dry-run uninstall mutated the service.' }

  & $ownedBun $platformCli uninstall-service --home $consueloHome --bun $serviceBun --service-host $serviceHost --json | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Windows service uninstall failed.' }
  $installed = $false
  if (-not (Test-Path -LiteralPath $workspaceMarker) -or -not (Test-Path -LiteralPath $contentMarker)) {
    throw 'Default Windows uninstall removed preserved workspace or user content.'
  }
  if ((Test-Path -LiteralPath $serviceBun) -or (Test-Path -LiteralPath $serviceHost)) {
    throw 'Default Windows uninstall retained service-owned executables.'
  }

  Copy-Item -LiteralPath $ownedBun -Destination $serviceBun -Force
  Copy-Item -LiteralPath $builtService -Destination $serviceHost -Force
  Write-Host 'Starting native host.'
  & $ownedBun $platformCli install-service --home $consueloHome --bun $serviceBun --service-host $serviceHost --json | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Windows service reinstall failed.' }
  $installed = $true
  & $ownedBun $platformCli uninstall-service --home $consueloHome --bun $serviceBun --service-host $serviceHost --json | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Final Windows service cleanup failed.' }
  $installed = $false

  Write-Output 'Windows platform acceptance passed.'
}
finally {
  if ($installed -and (Test-Path -LiteralPath $ownedBun)) {
    & $ownedBun $platformCli uninstall-service --home $consueloHome --bun $serviceBun --service-host $serviceHost --json 2>$null | Out-Null
  }
  $env:USERPROFILE = $originalProfile
  $env:HOME = $originalHome
  $env:PATH = $originalPath
  Remove-Item -LiteralPath $testProfile -Recurse -Force -ErrorAction SilentlyContinue
}
