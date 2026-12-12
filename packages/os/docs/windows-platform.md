# Windows platform support

Consuelo OS supports native x64 Windows hosts beginning with Windows 10 22H2 (build 19045), Windows 11, Windows Server 2022, and Windows Server 2025. WSL is not an installation target. Unsupported operating-system builds and CPU architectures fail preflight before Consuelo directories, runtime state, Bun, or service registration are changed.

## Installation boundary

The Windows bootstrap is `scripts/bootstrap.ps1`. It downloads the Windows release artifact into a temporary directory, verifies its required SHA-256 digest, and only then extracts or executes release content. It reuses Bun when present or invokes Bun's official PowerShell installer, then creates a hash-verified service copy at `%USERPROFILE%\.consuelo\bin\bun.exe`. The service persists that protected absolute path, so startup never depends on an interactive user's `PATH` or access to the user's `.bun` directory.

Download [Consuelo Setup](https://install.consuelohq.com/os.cmd) and open it normally from Downloads. Setup opens Windows PowerShell automatically. Use the account that owns your files. New installations do not need administrator rights.

## Runtime and startup

The Windows host starts at sign-in via the current user's Run key. It uses that user's normal interactive token and profile for the supervisor, tools, worker processes and network helpers. Signing out stops availability until the next sign-in. Windows permissions, protected folders, and Consuelo work-session boundaries still apply. No password is stored and the host rejects an elevated token. The installation lives in %USERPROFILE%\.consuelo unless explicitly overridden. Changing this path does not relocate the user's visible Consuelo\Steering folder.

The native host retains bounded recovery restarts and a Windows Job Object to clean up child processes. Configuration contains paths and the owner's SID. The sign-in entry holds only the executable and arguments. Setup protects the private home and leaves user project permissions intact.

## Upgrading the earlier Windows service

Open the current setup download in the same Windows account. After verifying the release, setup checks the old service account and executable path. Windows asks once for permission to remove that machine registration. Only the fixed service deletion command runs as administrator. If you cancel, setup tries to restart the previous service and reports any restart failure. Retry by opening Setup again. A different account's installation is left alone.

## Shared lifecycle ownership

Windows does not implement a separate updater. `scripts/lifecycle.ts` remains the single authority for signed release manifests, bundle verification, activation, health acceptance, update, rollback, repair, retention, and ownership-safe uninstall. Windows activation uses directory junctions, and digest bundle identities are mapped to Windows-safe release directory names without changing their signed manifest identity.

Default uninstall removes the Consuelo sign-in entry, agent configuration, native host, protected Bun copy, and runtime-owned paths while preserving workspace membership, node identity, provider authorization state, and user-modified content. Destructive node or user-content removal remains explicit through the shared lifecycle flags.

## Authentication and diagnostics

Device authorization is browser-first through native PowerShell `Start-Process`. When browser launch is unavailable, the installer prints the complete verification URL and code and attempts to copy the full URL with `clip.exe`.

Use:

```powershell
bun run windows-platform -- status --json
bun run windows-platform -- diagnostics --json
bun run lifecycle -- status --json
```

Startup failures are recorded in windows-host.err.log. Agent stdout and stderr are written under `%USERPROFILE%\.consuelo\node\logs`. The platform diagnostics report the resolved Bun executable, service host, service configuration, active runtime junction, and log directory.

## Release and signing boundary

The task-owned CI lane compiles and behaviorally validates the Windows service host on `windows-2025`. Public distribution, Authenticode signing, timestamping, installer reputation, and final release-artifact assembly remain the downstream distribution and signing gate. An unsigned locally built service host is suitable only for CI and development validation.

## Real-device checkpoint

On a disposable supported Windows workstation, open Setup normally, complete browser sign-in, and check get_steering. Start a work session in an ordinary project folder and verify a file round trip. Sign out and back in and confirm the node reconnects. On a legacy installation, check that cancelling the one-time prompt leaves the existing service running, then approve on retry. Confirm the workspace identity and existing content are preserved.
