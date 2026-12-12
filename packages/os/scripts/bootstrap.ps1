[CmdletBinding()]
param(
  [string]$BundleUrl = $env:CONSUELO_WINDOWS_BUNDLE_URL,
  [string]$BundleSha256 = $env:CONSUELO_WINDOWS_BUNDLE_SHA256,
  [Alias('Home')]
  [string]$ConsueloHome = (Join-Path $env:USERPROFILE '.consuelo'),
  [switch]$SkipBunInstall,
  [switch]$ResolveBunOnly
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Set-StrictMode -Version Latest

function Assert-SupportedWindowsHost {
  $isWindowsHost = if (Test-Path variable:IsWindows) { $IsWindows } else { $env:OS -eq 'Windows_NT' }
  if (-not $isWindowsHost) {
    throw 'Consuelo OS Windows bootstrap requires native Windows. WSL is not supported.'
  }
  $processor = Get-CimInstance Win32_Processor | Select-Object -First 1
  if (-not [Environment]::Is64BitOperatingSystem -or $processor.Architecture -ne 9) {
    throw 'Consuelo OS Windows bootstrap currently supports x64 hosts only.'
  }
  $operatingSystem = Get-CimInstance Win32_OperatingSystem
  $build = [int]$operatingSystem.BuildNumber
  if ($build -lt 19045) {
    throw "Unsupported Windows build $build. Use Windows 10 22H2, Windows 11, Windows Server 2022, or Windows Server 2025."
  }
  $principal = [Security.Principal.WindowsPrincipal]::new(
    [Security.Principal.WindowsIdentity]::GetCurrent()
  )
  if ($principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Close this administrator window. Open Consuelo Setup normally from Downloads in the account that will use Consuelo.'
  }
}

function Install-BunRuntime {
  param([switch]$SkipInstall)

  $ownedBun = Join-Path $env:USERPROFILE '.bun\bin\bun.exe'
  if (Test-Path -LiteralPath $ownedBun) {
    return (Resolve-Path -LiteralPath $ownedBun).Path
  }
  $existing = Get-Command bun.exe -ErrorAction SilentlyContinue
  if ($existing) {
    return $existing.Source
  }
  if ($SkipInstall) {
    throw "Bun was not found. Install Bun or remove -SkipBunInstall. Expected path: $ownedBun"
  }

  $installer = Join-Path ([IO.Path]::GetTempPath()) "consuelo-bun-$PID.ps1"
  try {
    Invoke-WebRequest -UseBasicParsing -Uri 'https://bun.sh/install.ps1' -OutFile $installer
    # Preserve the installer diagnostics without leaking output into the path returned by this function.
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $installer | Out-Host
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $ownedBun)) {
      throw 'The Bun-owned installer did not produce .bun\bin\bun.exe.'
    }
    return (Resolve-Path -LiteralPath $ownedBun).Path
  }
  finally {
    Remove-Item -LiteralPath $installer -Force -ErrorAction SilentlyContinue
  }
}

function Find-ConsueloPackageRoot {
  param([Parameter(Mandatory = $true)][string]$ExtractedRoot)
  $candidate = Get-ChildItem -LiteralPath $ExtractedRoot -Filter package.json -File -Recurse |
    Where-Object { Test-Path -LiteralPath (Join-Path $_.Directory.FullName 'scripts\lifecycle.ts') } |
    Select-Object -First 1
  if (-not $candidate) {
    throw 'Verified Windows bundle does not contain the Consuelo OS package root.'
  }
  return $candidate.Directory.FullName
}

function Set-ConsueloReleaseTrust {
  param([Parameter(Mandatory = $true)][string]$ResolvedHome)

  $encoded = '__CONSUELO_RELEASE_PUBLIC_KEYS_BASE64__'
  if ($encoded.StartsWith('__CONSUELO_')) {
    $encoded = $env:CONSUELO_RELEASE_PUBLIC_KEYS_BASE64
  }
  if ([string]::IsNullOrWhiteSpace($encoded)) {
    if ($env:CONSUELO_RELEASE_PUBLIC_KEYS_JSON) { return }
    throw 'Trusted release public keys are missing from the Windows bootstrap.'
  }
  $json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($encoded))
  $parsed = ConvertFrom-Json -InputObject $json
  if ($null -eq $parsed -or @($parsed.PSObject.Properties).Count -eq 0) {
    throw 'Trusted release public keys are empty.'
  }
  foreach ($property in $parsed.PSObject.Properties) {
    if ($property.Value -isnot [string] -or -not $property.Value.Contains('-----BEGIN PUBLIC KEY-----')) {
      throw 'Invalid trusted release public key.'
    }
  }
  $runtimeDirectory = Join-Path $ResolvedHome 'runtime'
  New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null
  $path = Join-Path $runtimeDirectory 'trusted-release-keys.json'
  if (Test-Path -LiteralPath $path) {
    $existing = Get-Item -LiteralPath $path -Force
    if ($existing.PSIsContainer -or ($existing.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
      throw 'Trusted release key file must be a regular file.'
    }
    if ([IO.File]::ReadAllText($path).Trim() -cne $json.Trim()) {
      throw 'Existing trusted release keys differ from the hosted installer; explicit trust-key rotation is required.'
    }
  } else {
    [IO.File]::WriteAllText($path, $json, [Text.UTF8Encoding]::new($false))
  }
  (Get-Item -LiteralPath $path -Force).IsReadOnly = $true
}

function Install-VerifiedWindowsConnectorDependencies {
  param([string]$ResolvedHome, [string]$Staging)
  $binDirectory = Join-Path $ResolvedHome 'bin'
  $dependencies = @(
    @{
      Name = 'cloudflared.exe'; Asset = 'cloudflared-windows-amd64.exe'
      Url = 'https://github.com/cloudflare/cloudflared/releases/download/2026.6.1/cloudflared-windows-amd64.exe'
      AssetSha256 = '5253e66f1f493c4e13539749f1aa86fd0c61e3072900fec29a44ba046a6d97e2'
      ExeSha256 = '5253e66f1f493c4e13539749f1aa86fd0c61e3072900fec29a44ba046a6d97e2'
    }
    @{
      Name = 'caddy.exe'; Asset = 'caddy_2.11.4_windows_amd64.zip'
      Url = 'https://github.com/caddyserver/caddy/releases/download/v2.11.4/caddy_2.11.4_windows_amd64.zip'
      AssetSha256 = '1708333f79e274c7697285afe6d592ab39314e0b131e9ec6bea08ad27df62ebf'
      ExeSha256 = '5cb9ab71e5756ce72840b8234177a2f40c8b4ab47a806b8e841e2b784e9df62b'
    }
  )
  $verifiedFiles = @()
  foreach ($dependency in $dependencies) {
    $destination = Join-Path $binDirectory $dependency.Name
    if (Test-Path -LiteralPath $destination) {
      $existing = Get-Item -LiteralPath $destination -Force
      if ($existing.PSIsContainer -or ($existing.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw "Managed Windows dependency must be a regular file: $($dependency.Name)"
      }
      if ((Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash -eq $dependency.ExeSha256) { continue }
    }
    Write-Host "Downloading verified Windows dependency: $($dependency.Name)"
    $assetPath = Join-Path $Staging $dependency.Asset
    Invoke-WebRequest -UseBasicParsing -Uri $dependency.Url -OutFile $assetPath
    if ((Get-FileHash -LiteralPath $assetPath -Algorithm SHA256).Hash -ne $dependency.AssetSha256) {
      throw "Windows dependency checksum mismatch: $($dependency.Name)"
    }
    $source = $assetPath
    if ($dependency.Asset.EndsWith('.zip')) {
      $dependencyDirectory = Join-Path $Staging 'caddy-verified'
      Expand-Archive -LiteralPath $assetPath -DestinationPath $dependencyDirectory
      $source = Join-Path $dependencyDirectory $dependency.Name
    }
    if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ne $dependency.ExeSha256) {
      throw "Windows dependency executable checksum mismatch: $($dependency.Name)"
    }
    $verifiedFiles += @{ Source = $source; Destination = $destination; Sha256 = $dependency.ExeSha256 }
  }
  return $verifiedFiles
}

function Assert-ConsueloStartupPath {
  param([string]$ResolvedHome)
  $exe = Join-Path $ResolvedHome 'bin\Consuelo.Windows.Service.exe'
  $cfg = Join-Path $ResolvedHome 'node\service\windows-service.json'
  if ($exe -match '\s') { $exe = '"' + $exe + '"' }
  if ($cfg -match '\s') { $cfg = '"' + $cfg + '"' }
  $command = "$exe --user-agent --config $cfg"
  if ($command.Length -gt 260) { throw 'The Windows startup path is too long. Choose a shorter installation folder.' }
  $startup = Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name ConsueloOS -ErrorAction SilentlyContinue
  if ($startup -and $startup.ConsueloOS -ne $command) { throw 'Another installation already owns the Consuelo startup entry.' }
}

function Remove-ConsueloLegacyService {
  param([string]$ResolvedHome)
  $serviceKey = 'HKLM:\SYSTEM\CurrentControlSet\Services\ConsueloOS'
  if (-not (Test-Path -LiteralPath $serviceKey)) { return }
  $registered = Get-ItemProperty -LiteralPath $serviceKey
  $exe = Join-Path $ResolvedHome 'bin\Consuelo.Windows.Service.exe'
  $cfg = Join-Path $ResolvedHome 'node\service\windows-service.json'
  if ($registered.ObjectName -ne 'NT SERVICE\ConsueloOS' -or
      $registered.ImagePath -ne ('"' + $exe + '" --config "' + $cfg + '"')) {
    throw 'The old Windows service belongs to a different installation. Sign in to its original Windows account and open Consuelo Setup there.'
  }

  # Only the fixed SCM delete operation can be elevated. Never run a downloaded
  # script, the installer, Bun, or anything from the profile with the admin token.
  $sc = Join-Path ([Environment]::SystemDirectory) 'sc.exe'
  $sidOutput = (& $sc showsid ConsueloOS | Out-String)
  if ($sidOutput -notmatch 'S-1-5-80(?:-\d+){5}') { throw 'Could not resolve the old Windows service SID.' }
  $serviceSid = $Matches[0]
  $old = Get-Service -Name ConsueloOS
  $wasRunning = $old.Status -ne 'Stopped'
  if ($wasRunning) {
    Stop-Service -InputObject $old -ErrorAction Stop
    $old.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
  }
  $old.Dispose()
  try {
    Write-Host 'Windows will ask once to remove the old Consuelo background service. Your workspace and sign-in will be kept.'
    $child = Start-Process -FilePath $sc -ArgumentList 'delete ConsueloOS' -Verb RunAs -Wait -PassThru -ErrorAction Stop
    if ($child.ExitCode -ne 0) { throw "Service retirement failed (exit $($child.ExitCode))." }
  } catch {
    if ($wasRunning) {
      try {
        Start-Service -Name ConsueloOS -ErrorAction Stop
        (Get-Service -Name ConsueloOS).WaitForStatus('Running', [TimeSpan]::FromSeconds(30))
      } catch {
        throw 'Windows could not restart the previous service. Reopen Consuelo Setup to finish the upgrade.'
      }
    }
    throw 'The old service could not be removed. Open Consuelo Setup again and approve the one-time Windows prompt.'
  }
  Remove-ConsueloLegacyGrants -ResolvedHome $ResolvedHome -ServiceSid $serviceSid
}

function Revoke-ConsueloServiceAccess {
  param([string]$Directory, [Security.Principal.SecurityIdentifier]$Sid)
  # After SCM deletion this SID may not resolve to a name. Work directly
  # with security identifiers and preserve unrelated, inherited and deny ACEs.
  $acl = Get-Acl -LiteralPath $Directory
  $changed = $false
  foreach ($rule in $acl.GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier])) {
    if ($rule.IdentityReference.Value -eq $Sid.Value -and
        $rule.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow) {
      $acl.RemoveAccessRuleSpecific($rule)
      $changed = $true
    }
  }
  if ($changed) {
    if ($PSVersionTable.PSEdition -eq 'Desktop') {
      [IO.Directory]::SetAccessControl($Directory, $acl)
    } else {
      [IO.FileSystemAclExtensions]::SetAccessControl([IO.DirectoryInfo]::new($Directory), $acl)
    }
  }
}

function Remove-ConsueloLegacyGrants {
  param([string]$ResolvedHome, [string]$ServiceSid)
  # Private state must lose the old modify grant. Its parent may be shared,
  # managed by an administrator or even the root of a drive.
  $sid = [Security.Principal.SecurityIdentifier]::new($ServiceSid)
  Revoke-ConsueloServiceAccess -Directory $ResolvedHome -Sid $sid
  $parent = Split-Path -Parent $ResolvedHome
  $profileDirectory = [Environment]::GetFolderPath('UserProfile')
  if ($parent -eq $profileDirectory -and $parent -ne [IO.Path]::GetPathRoot($ResolvedHome)) {
    try {
      Revoke-ConsueloServiceAccess -Directory $parent -Sid $sid
    } catch {
      Write-Warning 'Windows kept the retired service traversal entry on the profile. Setup will continue.'
    }
  }
}

function Stop-ConsueloUserAgent {
  param([string]$ResolvedHome)
  $exe = Join-Path $ResolvedHome 'bin\Consuelo.Windows.Service.exe'
  $cfg = Join-Path $ResolvedHome 'node\service\windows-service.json'
  if ((Test-Path -LiteralPath $exe) -and (Test-Path -LiteralPath $cfg)) {
    $config = Get-Content -LiteralPath $cfg -Raw | ConvertFrom-Json
    if ($config.PSObject.Properties['userSid']) {
      if ($config.userSid -ne [Security.Principal.WindowsIdentity]::GetCurrent().User.Value) {
        throw 'Open Consuelo Setup in the Windows account that owns this installation.'
      }
      $child = Start-Process -FilePath $exe -ArgumentList ('--stop --config "' + $cfg + '"') -PassThru -Wait
      if ($child.ExitCode -ne 0) { throw 'Could not stop the current Windows user agent.' }
    }
  }
}

function Install-ConsueloVerifiedFiles {
  param([array]$verifiedFiles)
  foreach ($file in $verifiedFiles) {
    Copy-Item -LiteralPath $file.Source -Destination $file.Destination -Force
    if ((Get-FileHash -LiteralPath $file.Destination -Algorithm SHA256).Hash -ne $file.Sha256) {
      throw "Integrity verification failed for $($file.Destination)."
    }
  }
}

function Invoke-ConsueloWindowsBootstrap {
  Assert-SupportedWindowsHost
  if ($ResolveBunOnly) {
    $resolvedBun = Install-BunRuntime -SkipInstall:$SkipBunInstall
    Write-Output $resolvedBun
    return
  }
  if ([string]::IsNullOrWhiteSpace($BundleUrl)) {
    throw 'CONSUELO_WINDOWS_BUNDLE_URL or -BundleUrl is required.'
  }
  if ($BundleSha256 -notmatch '^[a-fA-F0-9]{64}$') {
    throw 'CONSUELO_WINDOWS_BUNDLE_SHA256 or -BundleSha256 must be a SHA-256 digest.'
  }

  $resolvedHome = [IO.Path]::GetFullPath($ConsueloHome)
  Assert-ConsueloStartupPath -ResolvedHome $resolvedHome
  $staging = Join-Path ([IO.Path]::GetTempPath()) ('consuelo-windows-' + [guid]::NewGuid())
  $archive = Join-Path $staging 'consuelo-os.tar.gz'
  $extracted = Join-Path $staging 'extracted'
  New-Item -ItemType Directory -Path $staging, $extracted -Force | Out-Null

  try {
    $sourceBunExecutable = Install-BunRuntime -SkipInstall:$SkipBunInstall

    Invoke-WebRequest -UseBasicParsing -Uri $BundleUrl -OutFile $archive
    $actualDigest = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualDigest -ne $BundleSha256.ToLowerInvariant()) {
      throw "Consuelo Windows bundle checksum mismatch. Expected $BundleSha256, received $actualDigest."
    }

    & tar.exe -xzf $archive -C $extracted
    if ($LASTEXITCODE -ne 0) {
      throw 'Verified Consuelo Windows bundle extraction failed.'
    }
    $packageRoot = Find-ConsueloPackageRoot -ExtractedRoot $extracted

    Push-Location -LiteralPath $packageRoot
    try {
      & $sourceBunExecutable install --frozen-lockfile --production
      if ($LASTEXITCODE -ne 0) { throw 'Could not install the dependencies in the verified Consuelo release.' }
    } finally {
      Pop-Location
    }

    $serviceSource = @(
      (Join-Path $packageRoot 'native\windows-service\bin\Release\Consuelo.Windows.Service.exe'),
      (Join-Path $packageRoot 'bin\windows\Consuelo.Windows.Service.exe')
    ) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    if (-not $serviceSource) {
      throw 'The verified Windows bundle is missing Consuelo.Windows.Service.exe. Use a Windows release artifact produced by the distribution pipeline.'
    }

    $binDirectory = Join-Path $resolvedHome 'bin'
    New-Item -ItemType Directory -Path $binDirectory -Force | Out-Null
    # A rolling publication can briefly pair a new bootstrap with the old signed archive.
    if (-not (Select-String -LiteralPath (Join-Path $packageRoot 'scripts\lib\windows-platform.ts') -SimpleMatch '--register' -Quiet)) {
      throw 'The Windows user-session release is still being published. Open Consuelo Setup again shortly.'
    }
    $dependencies = @(Install-VerifiedWindowsConnectorDependencies -ResolvedHome $resolvedHome -Staging $staging)
    Set-ConsueloReleaseTrust -ResolvedHome $resolvedHome
    Stop-ConsueloUserAgent -ResolvedHome $resolvedHome
    Remove-ConsueloLegacyService -ResolvedHome $resolvedHome
    Install-ConsueloVerifiedFiles -verifiedFiles $dependencies
    $serviceBunExecutable = Join-Path $binDirectory 'bun.exe'
    $serviceHost = Join-Path $binDirectory 'Consuelo.Windows.Service.exe'
    foreach ($file in @(
      @{ Source = $sourceBunExecutable; Destination = $serviceBunExecutable }
      @{ Source = $serviceSource; Destination = $serviceHost }
    )) {
      $sourceHash = (Get-FileHash -LiteralPath $file.Source -Algorithm SHA256).Hash
      if ((Test-Path -LiteralPath $file.Destination) -and
          (Get-FileHash -LiteralPath $file.Destination -Algorithm SHA256).Hash -eq $sourceHash) {
        continue
      }
      Copy-Item -LiteralPath $file.Source -Destination $file.Destination -Force
      if ((Get-FileHash -LiteralPath $file.Destination -Algorithm SHA256).Hash -ne $sourceHash) {
        throw "Integrity verification failed for $($file.Destination)."
      }
    }
    $env:BUN_BIN = $serviceBunExecutable

    & $serviceBunExecutable (Join-Path $packageRoot 'scripts\windows-platform.ts') install-service `
      --home $resolvedHome `
      --bun $serviceBunExecutable `
      --service-host $serviceHost `
      --defer-start `
      --json
    if ($LASTEXITCODE -ne 0) {
      throw 'Consuelo could not enable startup for your Windows account.'
    }

    & $serviceBunExecutable (Join-Path $packageRoot 'scripts\lifecycle.ts') install --home $resolvedHome
    if ($LASTEXITCODE -ne 0) {
      throw 'Consuelo lifecycle installation failed. Open Consuelo Setup again to retry.'
    }
  }
  catch [System.Management.Automation.PSSecurityException] {
    throw "PowerShell blocked the bootstrap. Run 'Set-ExecutionPolicy -Scope Process Bypass', then execute 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\bootstrap.ps1'."
  }
  finally {
    Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue
  }
}

Invoke-ConsueloWindowsBootstrap
