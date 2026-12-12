[CmdletBinding()]
param([string]$Origin = 'https://install.consuelohq.com', [switch]$CheckHandoff)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if ($CheckHandoff) {
  $principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
  if ($principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Expected a standard user token.' }
  # CI cannot click the secure desktop. Capture the actual request at the UAC
  # boundary and return the Windows cancellation error to the downloaded script.
  function Start-Process {
    [CmdletBinding()]
    param($FilePath, $Verb, [switch]$Wait, [switch]$PassThru, $ArgumentList)
    if ($Verb -ne 'RunAs' -or -not $Wait -or -not $PassThru -or
        $FilePath -ne (Join-Path ([Environment]::SystemDirectory) 'WindowsPowerShell\v1.0\powershell.exe') -or
        -not $ArgumentList.Contains([Security.Principal.WindowsIdentity]::GetCurrent().User.Value)) {
      throw 'Invalid prompt or account binding.'
    }
    throw [ComponentModel.Win32Exception]::new(1223)
  }
  try { & ([ScriptBlock]::Create((Invoke-RestMethod -UseBasicParsing "$Origin/os.ps1"))) }
  catch { if ($_.Exception.Message -like '*cancelled at the Windows permission prompt*') { exit 0 }; throw }
  throw 'Setup continued after a cancelled prompt.'
}
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows') {
  throw 'This test registers a machine service and requires a disposable GitHub-hosted Windows runner.'
}
if (Get-Service ConsueloOS -ErrorAction SilentlyContinue) { throw 'ConsueloOS already exists on this runner.' }
$username = 'ConsueloSetupTest'
$password = ConvertTo-SecureString (([guid]::NewGuid().ToString('N')) + 'aA9!') -AsPlainText -Force
New-LocalUser -Name $username -Password $password | Out-Null
try {
  $credential = [Management.Automation.PSCredential]::new("$env:COMPUTERNAME\$username", $password)
  # The scratch account only needs read access to this particular test script.
  $probe = Join-Path $env:PUBLIC ('consuelo-setup-test-' + [guid]::NewGuid() + '.ps1')
  Copy-Item -LiteralPath $PSCommandPath -Destination $probe
  $child = Start-Process powershell.exe -Credential $credential -LoadUserProfile -WorkingDirectory $env:PUBLIC -Wait -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File ""$probe"" -Origin $Origin -CheckHandoff"
  if ($child.ExitCode -ne 0) { throw "Standard-user elevation handoff failed (exit $($child.ExitCode))." }
  if (Get-Service ConsueloOS -ErrorAction SilentlyContinue) { throw 'Cancelled setup registered the service.' }
  Write-Host 'Standard-user setup requested elevation and stopped cleanly on cancellation.'
} finally {
  if ($probe) { Remove-Item -LiteralPath $probe -ErrorAction SilentlyContinue }
  Remove-LocalUser -Name $username
}
$profileRoot = Join-Path $env:RUNNER_TEMP 'Consuelo Customer Profile'
$env:USERPROFILE = $profileRoot
$env:HOME = $profileRoot
$installHome = Join-Path $profileRoot '.consuelo'
$launcher = Join-Path $profileRoot 'Consuelo Setup.cmd'
New-Item -ItemType Directory -Path $profileRoot | Out-Null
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
  $service = Get-Service ConsueloOS
  $health = Invoke-RestMethod 'http://127.0.0.1:46321/health' -TimeoutSec 5
  if ($service.Status -ne 'Running' -or $health.name -ne 'consuelo-os') {
    throw 'The released Windows service did not become healthy.'
  }
  $runtime = Join-Path $installHome 'runtime\current'
  $installed = Get-Content -Raw -LiteralPath (Join-Path $runtime 'runtime-bundle.manifest.json') | ConvertFrom-Json
  if ($installed.version -ne $expected) { throw "Unexpected active runtime $($installed.version)." }
  if ((Get-Content -LiteralPath $config -Raw).Trim() -ne 'version: 1') { throw 'Retry replaced user configuration.' }
  Write-Host "Windows setup attempt $attempt passed service health on $expected."
}
