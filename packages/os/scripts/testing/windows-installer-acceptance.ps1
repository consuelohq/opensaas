[CmdletBinding()]
param([string]$Origin = 'https://install.consuelohq.com')

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
if ($principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) -or
    $principal.Identity.Name -ne "$env:COMPUTERNAME\Consuelo Setup Test" -or
    $env:RUNNER_ENVIRONMENT -ne 'github-hosted') { throw 'Expected a disposable standard Windows user.' }
$profileRoot = $env:USERPROFILE
$installHome = Join-Path $profileRoot '.consuelo'
$launcher = Join-Path $profileRoot 'Consuelo Setup.cmd'
if (Test-Path $installHome) { throw 'Expected a clean Windows profile.' }
# Use the same download and file association as Explorer. Avoid a CI-provided
# Bun masking the first-install dependency path.
$env:PATH = (($env:PATH -split ';') | Where-Object { $_ -and -not (Test-Path -LiteralPath (Join-Path $_ 'bun.exe')) }) -join ';'
Invoke-WebRequest -UseBasicParsing -Uri "$Origin/os.cmd" -OutFile $launcher
$stable = Invoke-RestMethod -UseBasicParsing -Uri "$Origin/os/releases/channels/stable.json"
$expected = $stable.payload.version
Write-Host "Testing Windows setup for signed release $expected"

# A headless runner has no interactive device approval. The clean-profile run
# must reach the real onboarding terminal check before the local-only retry.
$firstLog = Join-Path $profileRoot 'first-install.log'
& cmd.exe /d /c "call ""$launcher"" <nul >""$firstLog"" 2>&1"
$firstExit = $LASTEXITCODE
if ($firstExit -eq 0 -or -not (Select-String -LiteralPath $firstLog -SimpleMatch 'interactive Consuelo OS setup needs a real terminal' -Quiet)) {
  Get-Content -LiteralPath $firstLog -Tail 45
  throw "Clean Windows setup did not reach interactive onboarding (exit $firstExit)."
}
# This local config stands in for the completed account selection. No workspace
# credentials or remote connector are required to test activation and health.
$config = Join-Path $installHome 'consuelo.yaml'
Set-Content -LiteralPath $config -Encoding Ascii -Value 'version: 1'
foreach ($attempt in 1..2) {
  & cmd.exe /d /c "call ""$launcher"" <nul"
  if ($LASTEXITCODE -ne 0) {
    $logDir = Join-Path $installHome 'node\logs'
    if (Test-Path $logDir) { Get-ChildItem $logDir -Filter 'windows-service*.log' | ForEach-Object { Get-Content $_.FullName -Tail 15 } }
    throw "Windows setup failed on local activation attempt $attempt."
  }
  if (Get-Service ConsueloOS -ErrorAction SilentlyContinue) { throw 'Setup installed a machine service.' }
  $hostProcess = Get-Process -Name 'Consuelo.Windows.Service' -ErrorAction Stop | Select-Object -First 1
  $owner = Invoke-CimMethod -InputObject (Get-CimInstance Win32_Process -Filter "ProcessId=$($hostProcess.Id)") -MethodName GetOwnerSid
  if ($owner.Sid -ne $principal.Identity.User.Value) { throw 'Agent owner differs from signed-in user.' }
  $health = Invoke-RestMethod 'http://127.0.0.1:46321/health' -TimeoutSec 5
  if ($health.name -ne 'consuelo-os') {
    throw 'The released Windows agent did not become healthy.'
  }
  $runtime = Join-Path $installHome 'runtime\current'
  $installed = Get-Content -Raw -LiteralPath (Join-Path $runtime 'runtime-bundle.manifest.json') | ConvertFrom-Json
  if ($installed.version -ne $expected) { throw "Unexpected active runtime $($installed.version)." }
  if ((Get-Content -LiteralPath $config -Raw).Trim() -ne 'version: 1') { throw 'Retry replaced user configuration.' }
  Write-Host "Windows setup attempt $attempt passed user agent health on $expected."
}

$stop = Start-Process (Join-Path $installHome 'bin\Consuelo.Windows.Service.exe') -ArgumentList ('--stop --config "' + (Join-Path $installHome 'node\service\windows-service.json') + '"') -PassThru -Wait
if ($stop.ExitCode -ne 0) { throw 'Failed to stop the user agent.' }
