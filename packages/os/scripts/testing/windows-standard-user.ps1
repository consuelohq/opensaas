[CmdletBinding()]
param([ValidateSet('Platform','Candidate','Published')][string]$Test, [switch]$Child)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$account = if ($Test -eq 'Platform') { 'Consuelo Host Test' } else { 'Consuelo Setup Test' }
if ($Child) {
  $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = [Security.Principal.WindowsPrincipal]::new($identity)
  if ($identity.Name -ne "$env:COMPUTERNAME\$account" -or $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Expected the disposable standard Windows account.'
  }
  $env:USERPROFILE = [Environment]::GetFolderPath('UserProfile')
  $env:HOME = $env:USERPROFILE
  $env:TEMP = [Environment]::GetFolderPath('LocalApplicationData') + '\Temp'
  $env:TMP = $env:TEMP
  $env:RUNNER_TEMP = $env:TEMP
  $env:RUNNER_OS = 'Windows'
  $env:RUNNER_ENVIRONMENT = 'github-hosted'
  $env:PSModulePath = Join-Path ([Environment]::SystemDirectory) 'WindowsPowerShell\v1.0\Modules'
  $env:BUN_INSTALL = Join-Path $env:USERPROFILE '.bun'
  $env:BUN_INSTALL_CACHE_DIR = Join-Path $env:BUN_INSTALL 'install\cache'
  New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
  Set-Location -LiteralPath (Join-Path $PSScriptRoot '..\..')
  if ($Test -eq 'Platform') {
    & "$PSScriptRoot\windows-platform-acceptance.ps1"
  } elseif ($Test -eq 'Candidate') {
    # Build and serve the signed fixture in a profile owned by this account.
    # The checkout and the administrator's Bun cache stay private.
    $fixtureRoot = Join-Path $env:TEMP 'release-input'
    New-Item -ItemType Directory -Path $fixtureRoot | Out-Null
    $runnerBun = Join-Path $fixtureRoot 'bun.exe'
    Copy-Item -LiteralPath "$env:PUBLIC\ConsueloTestBun\bun.exe" -Destination $runnerBun
    & tar.exe -xf "$env:PUBLIC\ConsueloTestBun\candidate.tar" -C $fixtureRoot
    if ($LASTEXITCODE -ne 0) { throw 'Could not unpack the Windows test inputs.' }
    Set-Location -LiteralPath (Join-Path $fixtureRoot 'packages\os')
    & $runnerBun install --production --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw 'Could not prepare the Windows fixture dependencies.' }
    & $runnerBun .\scripts\testing\windows-installer-fixture.ts
    exit $LASTEXITCODE
  } else {
    & "$PSScriptRoot\windows-installer-acceptance.ps1"
  }
  exit 0
}

if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows') {
  throw 'Standard-user installation requires a disposable GitHub-hosted Windows runner.'
}
$password = ConvertTo-SecureString (([guid]::NewGuid().ToString('N')) + 'aA9!') -AsPlainText -Force
$user = New-LocalUser -Name $account -Password $password
try {
  if (-not (Get-LocalGroupMember -SID 'S-1-5-32-545' | Where-Object { $_.SID -eq $user.SID })) {
    Add-LocalGroupMember -SID 'S-1-5-32-545' -Member $user
  }
  if ($Test -eq 'Candidate') {
    $tools = Join-Path $env:PUBLIC 'ConsueloTestBun'
    New-Item -ItemType Directory -Force -Path $tools | Out-Null
    Copy-Item -LiteralPath (Get-Command bun.exe).Source -Destination (Join-Path $tools 'bun.exe')
    $repo = (Resolve-Path -LiteralPath "$PSScriptRoot\..\..\..\..").Path
    & tar.exe -cf "$tools\candidate.tar" --exclude node_modules --exclude .git --exclude '.env*' -C $repo packages/os packages/workspace/scripts/os-release-install.ts packages/diff-cockpit/src/index.ts
    if ($LASTEXITCODE -ne 0) { throw 'Could not stage the Windows release inputs.' }
  }
  $cred = [Management.Automation.PSCredential]::new("$env:COMPUTERNAME\$account", $password)
  $stdout = Join-Path $env:RUNNER_TEMP 'consuelo-user-output.txt'
  $stderr = Join-Path $env:RUNNER_TEMP 'consuelo-user-errors.txt'
  $childProcess = Start-Process powershell.exe -Credential $cred -LoadUserProfile -WorkingDirectory $env:PUBLIC -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File ""$PSCommandPath"" -Test $Test -Child"
  $null = $childProcess.Handle
  $deadline = [DateTime]::UtcNow.AddMinutes($(if ($Test -eq 'Platform') { 3 } else { 11 }))
  while (-not $childProcess.WaitForExit(30000)) {
    Get-Content -LiteralPath $stdout -Tail 3
    Get-Content -LiteralPath $stderr -Tail 3
    if ([DateTime]::UtcNow -gt $deadline) { throw 'Standard-user Windows test timed out.' }
  }
  $childProcess.WaitForExit()
  Get-Content -LiteralPath $stdout -Tail 55
  Get-Content -LiteralPath $stderr -Tail 45
  if ($childProcess.ExitCode -ne 0) { throw "$Test failed in the standard Windows user session." }
} finally {
  Remove-LocalUser -SID $user.SID
}
