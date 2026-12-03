# Consuelo OS typed tools

This file is the human-readable tool catalog for the Consuelo OS facade. It is generated from `packages/os/manifests/generated/tool.manifest.json`, so tool additions and schema changes update this reference through the generator.

The workspace app exposes two MCP entrypoints:

- `workspace.get_steering()` for bootstrap context
- `workspace.call({ tool, input, taskSession, timeout })` for every typed operation

Use the tables below to understand what each tool does, which runtime it wraps, and what envelope shape to expect.

## call contract

Every operation is called through the same envelope:

```ts
await workspace.call({
  tool: "fs.read",
  input: { path: "packages/workspace/package.json" },
  timeout: 120,
})
```

Task-scoped work must pass the `taskSession` returned by `task.start`. The facade resolves the session to the correct task worktree and branch before invoking the underlying script.

## tool index

| Category | Tools |
| --- | ---: |
| artifacts | 22 |
| codemode | 2 |
| composed | 3 |
| computer | 1 |
| decision engine | 6 |
| deployment | 8 |
| filesystem | 6 |
| generation | 2 |
| git | 1 |
| github | 2 |
| google | 1 |
| http | 1 |
| lifecycle | 2 |
| linear | 14 |
| mac | 8 |
| media | 25 |
| memory | 1 |
| observability | 1 |
| posthog | 4 |
| release | 1 |
| review | 4 |
| security | 1 |
| sentry | 7 |
| session lifecycle | 1 |
| stream | 4 |
| subagent | 1 |
| task lifecycle | 11 |
| tooling | 1 |
| utilities | 32 |

## tools by category

## artifacts

### workspace.artifacts.check

run artifacts package boundary and Railway checks

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.check({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts check` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.check",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.generateDemo

create a headless Open Design work order for a demo artifact; pass live=true only for a headed UI session

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.generateDemo({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts generate-demo` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.generateDemo",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.generateDigitalEguide

create a headless Open Design work order for a digital e-guide artifact, optionally using a named Consuelo e-guide template

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.generateDigitalEguide({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; template?: "research" &#124; "spec" &#124; "plan"; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts generate-digital-eguide` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.generateDigitalEguide",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.generateEmail

create a headless Open Design work order for a email artifact; pass live=true only for a headed UI session

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.generateEmail({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts generate-email` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.generateEmail",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.generateImageBrief

create a headless Open Design work order for a image/media artifact; pass live=true only for a headed UI session

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.generateImageBrief({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts generate-image-brief` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.generateImageBrief",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.generateMotionFrame

create a headless Open Design work order for a motion-frame artifact; pass live=true only for a headed UI session

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.generateMotionFrame({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts generate-motion-frame` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.generateMotionFrame",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.generateWebsite

create a headless Open Design work order for a website artifact; pass live=true only for a headed UI session

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.generateWebsite({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts generate-website` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.generateWebsite",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.getDesignSystem

return base Consuelo DESIGN.md and artifacts AGENTS.md only

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.getDesignSystem({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts get-design-system` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.getDesignSystem",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.listDesignSystems

list Consuelo default design system and upstream reference systems

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.listDesignSystems({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts list-design-systems` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.listDesignSystems",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.listSkills

list upstream Open Design skills and Consuelo workflow mappings

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.listSkills({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts list-skills` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.listSkills",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.odBuild

build the vendored Open Design daemon CLI through the Bun facade

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.odBuild({ requestId?: string; taskSession?: string; dryRun?: boolean; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts od:build` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.odBuild",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.publish

publish a design artifact through private Tailscale Serve and update the artifact catalog

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.publish({ target?: string; portlessName?: string; path?: string; name?: string; category?: string; template?: "research" &#124; "spec" &#124; "plan"; tailscaleBin?: string; requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts publish` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.publish",
  "input": {
    "portlessName": "design.localhost",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.railwayCheck

verify artifacts is excluded from Railway deploy paths

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.railwayCheck({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts railway:check` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.railwayCheck",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.refresh

regenerate and publish the existing Consuelo Artifacts archive without adding an artifact

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.refresh({ tailscaleBin?: string; requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts refresh` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.refresh",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.renderHyperframes

create a headless Open Design work order for a HyperFrames render artifact; pass live=true only for a headed UI session

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.renderHyperframes({ requestId?: string; taskSession?: string; dryRun?: boolean; live?: boolean; name?: string; prompt?: string; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts render-hyperframes` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.renderHyperframes",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.run

start Open Design daemon and web UI in the foreground through the Bun facade

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.run({ requestId?: string; taskSession?: string; dryRun?: boolean; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts run` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.run",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.uiBg

start Open Design managed runtimes in the background through the Bun facade

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.uiBg({ requestId?: string; taskSession?: string; dryRun?: boolean; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts ui:bg` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.uiBg",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.uiLogs

show Open Design managed runtime logs through the Bun facade

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.uiLogs({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts ui:logs` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.uiLogs",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.uiStatus

show Open Design managed runtime status through the Bun facade

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.uiStatus({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts ui:status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.uiStatus",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.uiStop

stop Open Design managed runtimes through the Bun facade

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.uiStop({ requestId?: string; taskSession?: string; dryRun?: boolean; timeout?: number }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts ui:stop` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.uiStop",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.artifacts.upstreamStatus

show vendored Open Design metadata and runtime requirements

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.artifacts.upstreamStatus({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `OS artifacts upstream-status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "artifacts.upstreamStatus",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.dailySchedules.publish

publish one dated security or self-healing report/workpad into the private Daily Schedules artifact and refresh its link index

| Field | Value |
| --- | --- |
| Category | artifacts |
| Signature | `workspace.dailySchedules.publish({ kind: "security-scan" &#124; "security-workpad" &#124; "self-healing-workpad"; sourceFile?: string; content?: string; format?: "auto" &#124; "json" &#124; "markdown" &#124; "text"; date?: string; title?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo durable artifact catalog` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "dailySchedules.publish",
  "input": {
    "kind": "security-workpad",
    "sourceFile": "/tmp/security-workpad.md"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## codemode

### workspace.code.call

Run focused Python, Bun, or Bash programs where runtime output is the evidence. Use taskSession for edits inside Consuelo-managed repositories and workSession for scoped edits in ordinary folders on the owning node. Work-session execution is write-contained to its persisted session path on supported nodes and rejects managed repos/worktrees; mac.call remains the emergency host escape hatch. Prefer compact packets with paths, line spans, and extracted snippets over raw file dumps.

| Field | Value |
| --- | --- |
| Category | codemode |
| Signature | `workspace.code.call({ language: string; code?: string; codeFile?: string; stdin?: string; stdinFile?: string; mode: "read" &#124; "edit" &#124; "verify"; cwd?: string; timeout?: number; maxResultChars?: number; taskWorktree?: string; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os code.call` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 180000ms |

#### Example call

```ts
await workspace.call({
  "tool": "code.call",
  "input": {
    "language": "bun",
    "mode": "read",
    "codeFile": "scripts/code-call-examples/structured-snippet-read.ts",
    "maxResultChars": 20000
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.code.run

run a small JavaScript program over workspace APIs for control flow, filtering, summarization, and output reduction

| Field | Value |
| --- | --- |
| Category | codemode |
| Signature | `workspace.code.run({ code: string; mode?: "read" &#124; "edit" &#124; "verify"; timeout?: number; memoryLimit?: number; maxOperations?: number; maxResultChars?: number; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace code.run` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "code.run",
  "input": {
    "code": "const traces = await workspace_call(\"memory\", { operation: \"trace\", contains: \"python3\", limit: 40 });\nconst counts = new Map();\nfor (const row of traces.data?.rows ?? []) counts.set(row.tool, (counts.get(row.tool) ?? 0) + 1);\nreturn { totalMatches: traces.data?.count ?? 0, byTool: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10) };",
    "maxOperations": 25,
    "maxResultChars": 20000
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## composed

### workspace.batch

run multiple workspace tools sequentially or in parallel with compact per-step results

| Field | Value |
| --- | --- |
| Category | composed |
| Signature | `workspace.batch({ steps: Array<{ tool: string; input?: Record<string, unknown>; args?: Record<string, unknown>; parallel?: boolean }>; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ results: Array<ToolResult<unknown>>; completed: number }>>` |
| Runtime | `workspace batch` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "batch",
  "input": {
    "steps": [
      {
        "tool": "memory",
        "input": {
          "operation": "find",
          "keyword": "workspace",
          "limit": 1
        }
      }
    ]
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.checkFiles

run syntax checks over a set of files through code.call in the task worktree

| Field | Value |
| --- | --- |
| Category | composed |
| Signature | `workspace.checkFiles({ branch?: string; files: string[]; stopOnFirstError?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace checkFiles` |
| Capability | read-only · non-mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "checkFiles",
  "input": {
    "branch": "task/workspace-agents/example",
    "files": [
      "packages/os/scripts/fs.js"
    ],
    "stopOnFirstError": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.editFlow

run a search-read-patch-verify flow as a composed script

| Field | Value |
| --- | --- |
| Category | composed |
| Signature | `workspace.editFlow({ branch?: string; searchPattern: string; searchPaths: string[]; from: number; to: number; contentFile: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace editFlow` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "editFlow",
  "input": {
    "branch": "task/workspace-agents/example",
    "searchPattern": "oldFn",
    "searchPaths": [
      "packages/os/scripts"
    ],
    "from": 1,
    "to": 1,
    "contentFile": "/tmp/new.ts",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## computer

### workspace.computer.use

Operate apps by accessibility ref or browse with target:"browser". Start with status or snapshot. Browser open defaults to headless Dia when installed. Use headed:true for human interaction. Close before changing modes. Use chromium for sign-in across restarts.

| Field | Value |
| --- | --- |
| Category | computer |
| Signature | `workspace.computer.use({ action: "status" &#124; "apps" &#124; "windows" &#124; "launch" &#124; "open" &#124; "snapshot" &#124; "screenshot" &#124; "click" &#124; "fill" &#124; "press" &#124; "scroll" &#124; "close" &#124; "confirm" &#124; "deny"; confirmationId?: string; approved?: true; target?: "desktop" &#124; "browser"; timeout?: number; app?: string; windowId?: string; surface?: "window" &#124; "menubar" &#124; "menu" &#124; "sheet" &#124; "alert" &#124; "focused"; browser?: "dia" &#124; "chromium"; session?: string; headed?: boolean; url?: string; ref?: string; text?: string; key?: string; direction?: "up" &#124; "down" &#124; "left" &#124; "right"; requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `agent-desktop / agent-browser` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 45000ms |

#### Example call

```ts
await workspace.call({
  "tool": "computer.use",
  "input": {
    "action": "status"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## decision engine

### workspace.audit

audit workspace scripts, docs, or index freshness

| Field | Value |
| --- | --- |
| Category | decision engine |
| Signature | `workspace.audit({ scripts?: boolean; docs?: boolean; index?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace audit` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "audit",
  "input": {
    "scripts": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.confidenceScore

compatibility view of the readiness already returned by Explore's unified investigation policy

| Field | Value |
| --- | --- |
| Category | decision engine |
| Signature | `workspace.confidenceScore({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace confidenceScore` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "confidenceScore",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.confirm

run verification or targeted validation through confirm

| Field | Value |
| --- | --- |
| Category | decision engine |
| Signature | `workspace.confirm({ verify?: boolean; test?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace confirm` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "confirm",
  "input": {
    "verify": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.decideNext

compatibility view of the next evidence action already returned by Explore's unified investigation policy

| Field | Value |
| --- | --- |
| Category | decision engine |
| Signature | `workspace.decideNext({ context?: string; markRead?: string; markRelevant?: string; markIrrelevant?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace decideNext` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "decideNext",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.exploit

compatibility alias for Explore's edit target; without an explicit override it only selects when Explore is edit-ready

| Field | Value |
| --- | --- |
| Category | decision engine |
| Signature | `workspace.exploit({ query?: string; target?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace exploit` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "exploit",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.explore

a repo-aware investigation policy for coding agents. It retrieves the dependency graph and returns the current hypotheses, readiness, uncertainty, next evidence action, and whether the investigation is edit-ready.

| Field | Value |
| --- | --- |
| Category | decision engine |
| Signature | `workspace.explore({ query: string; limit?: number; changedOnly?: boolean; reindex?: boolean; detail?: "compact" &#124; "full"; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace explore` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "explore",
  "input": {
    "query": "workspace facade",
    "limit": 5
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## deployment

### workspace.deployment.context

inspect local Railway, Vercel, or Cloudflare authentication or linked project context without exposing credentials

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.context({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; action: "auth" &#124; "current"; timeout?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.context` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.context",
  "input": {
    "provider": "railway",
    "action": "current"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.deploy

deploy, redeploy, or promote through Railway, Vercel, or Cloudflare; requires explicit local approval before provider execution

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.deploy({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; action: "deploy" &#124; "redeploy" &#124; "promote"; target?: string; projectId?: string; serviceId?: string; source?: string; deploymentId?: string; environment?: string; wait?: boolean; approved?: boolean; approvalReason?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.deploy` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 900000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.deploy",
  "input": {
    "provider": "railway",
    "action": "redeploy",
    "serviceId": "api",
    "approved": true,
    "approvalReason": "Approved deployment mutation"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.detect

detect the Railway, Vercel, or Cloudflare CLI and report its supported version; returns provider-specific install guidance when missing

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.detect({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; timeout?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.detect` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.detect",
  "input": {
    "provider": "railway"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.environment

list environment variable names or explicitly approved set/delete mutations for Railway, Vercel, or Cloudflare; secret values are never returned

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.environment({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; action: "list" &#124; "set" &#124; "delete"; name?: string; value?: string; scope?: string; projectId?: string; environment?: string; serviceId?: string; skipDeploys?: boolean; approved?: boolean; approvalReason?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.environment` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.environment",
  "input": {
    "provider": "railway",
    "action": "list",
    "serviceId": "api"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.list

list Railway, Vercel, or Cloudflare projects, services, deployments, or domains using the selected provider CLI

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.list({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; resource: "projects" &#124; "services" &#124; "deployments" &#124; "domains"; projectId?: string; environment?: string; serviceId?: string; cursor?: string; limit?: number; timeout?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.list` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.list",
  "input": {
    "provider": "railway",
    "resource": "deployments",
    "serviceId": "api"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.logs

read bounded Railway, Vercel, or Cloudflare runtime or build logs without changing provider state

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.logs({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; deploymentId?: string; serviceId?: string; environment?: string; cursor?: string; limit?: number; since?: string; until?: string; filter?: string; kind?: "runtime" &#124; "build"; latest?: boolean; timeout?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.logs` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 180000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.logs",
  "input": {
    "provider": "railway",
    "serviceId": "api",
    "limit": 100
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.raw

run an explicitly approved raw Railway, Vercel, or Cloudflare CLI argv without shell evaluation

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.raw({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; args: string[]; approved?: boolean; approvalReason?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.raw` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.raw",
  "input": {
    "provider": "railway",
    "args": [
      "status",
      "--json"
    ],
    "approved": true,
    "approvalReason": "Approved raw provider command"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.deployment.status

inspect one Railway, Vercel, or Cloudflare deployment status by deployment id

| Field | Value |
| --- | --- |
| Category | deployment |
| Signature | `workspace.deployment.status({ provider: "railway" &#124; "vercel" &#124; "cloudflare"; deploymentId: string; serviceId?: string; environment?: string; timeout?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace deployment.status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "deployment.status",
  "input": {
    "provider": "railway",
    "deploymentId": "deployment-id"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## filesystem

### workspace.fs.apply_patch

apply an anchored patch inside an authorized task worktree or work-session directory

| Field | Value |
| --- | --- |
| Category | filesystem |
| Signature | `workspace.fs.apply_patch({ patchText?: string; patchFile?: string; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace fs.apply_patch` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "fs.apply_patch",
  "input": {
    "branch": "task/workspace-agents/example",
    "patchFile": "/tmp/change.patch",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.fs.list

list or find files in the repo root or a resolved task worktree

| Field | Value |
| --- | --- |
| Category | filesystem |
| Signature | `workspace.fs.list({ path?: string; pattern?: string; depth?: number; tree?: boolean; dirs?: boolean; files?: boolean; branch?: string; requestId?: string; taskSession?: string; workSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace fs list, or task:fs list when a branch is resolved` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "fs.list",
  "input": {
    "branch": "task/workspace-agents/example",
    "path": "packages/os/scripts",
    "depth": 1
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.fs.read

read bounded text or supported media from files with pagination, MIME metadata, binary detection, and structured truncation for agent-safe file ingestion

| Field | Value |
| --- | --- |
| Category | filesystem |
| Signature | `workspace.fs.read(({ path: string; files?: never; offset?: number; limit?: number; from?: number; to?: number; full?: boolean; branch?: string; requestId?: string; taskSession?: string; workSession?: string } &#124; { files: Array<{ path: string; offset?: number; limit?: number; from?: number; to?: number; full?: boolean }>; path?: never; offset?: never; limit?: never; from?: never; to?: never; full?: never; branch?: string; requestId?: string; taskSession?: string; workSession?: string })) => Promise<ToolResult<({ type: "text-full"; path: string; mime: string; encoding: "utf8"; sizeBytes: number; lines: number; content: string } &#124; { type: "text-page"; path: string; mime: string; encoding: "utf8"; offset: number; limit: number; content: string; truncated: boolean; next?: number; totalLines?: number } &#124; { type: "binary"; path: string; mime?: string; sizeBytes: number; message: string } &#124; { type: "media"; path: string; mime: "image/png" &#124; "image/jpeg" &#124; "image/gif" &#124; "image/webp"; sizeBytes: number; encoding: "base64"; content: string }) &#124; { type: "error"; code: string; path?: string; message: string } &#124; { results: Array<{ path: string; ok: true; page: ({ type: "text-full"; path: string; mime: string; encoding: "utf8"; sizeBytes: number; lines: number; content: string } &#124; { type: "text-page"; path: string; mime: string; encoding: "utf8"; offset: number; limit: number; content: string; truncated: boolean; next?: number; totalLines?: number } &#124; { type: "binary"; path: string; mime?: string; sizeBytes: number; message: string } &#124; { type: "media"; path: string; mime: "image/png" &#124; "image/jpeg" &#124; "image/gif" &#124; "image/webp"; sizeBytes: number; encoding: "base64"; content: string }) } &#124; { path: string; ok: false; error: { type: "error"; code: string; path?: string; message: string } }> }>>` |
| Runtime | `workspace fs read, or task:fs read when a branch is resolved` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "fs.read",
  "input": {
    "path": "packages/os/scripts/fs.js",
    "offset": 1,
    "limit": 120
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.fs.search

search file contents with ripgrep and return structured bounded matches for agent-safe discovery

| Field | Value |
| --- | --- |
| Category | filesystem |
| Signature | `workspace.fs.search({ pattern: string; path?: string; paths?: string[]; include?: string; context?: number; maxResults?: number; branch?: string; requestId?: string; taskSession?: string; workSession?: string }) => Promise<ToolResult<{ type: "search-results"; pattern: string; root: string; matches: Array<{ type: "match"; path: string; line: number; text: string; before?: Array<{ line: number; text: string }>; after?: Array<{ line: number; text: string }> }>; truncated: boolean; limit: number; reads?: Array<{ path: string; ok: true; ranges: Array<{ from: number; to: number }>; page: ({ type: "text-page"; path: string; mime: string; encoding: "utf8"; offset: number; limit: number; content: string; truncated: boolean; next?: number; totalLines?: number } &#124; { type: "binary"; path: string; mime?: string; sizeBytes: number; message: string } &#124; { type: "media"; path: string; mime: "image/png" &#124; "image/jpeg" &#124; "image/gif" &#124; "image/webp"; sizeBytes: number; encoding: "base64"; content: string }) } &#124; { path: string; ok: false; ranges: Array<{ from: number; to: number }>; error: { type: "error"; code: string; path?: string; message: string } }> }>>` |
| Runtime | `workspace fs search, or task:fs search when a branch is resolved` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "fs.search",
  "input": {
    "pattern": "task:fs",
    "path": "packages/os/SCRIPTS.md"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.fs.trash

move files to trash inside an authorized task worktree or work-session directory

| Field | Value |
| --- | --- |
| Category | filesystem |
| Signature | `workspace.fs.trash({ path: string; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace fs.trash` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "fs.trash",
  "input": {
    "branch": "task/workspace-agents/example",
    "path": "tmp/example.txt",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.fs.write

write a file inside an authorized task worktree or work-session directory

| Field | Value |
| --- | --- |
| Category | filesystem |
| Signature | `workspace.fs.write({ path: string; content?: string; contentFile?: string; force?: boolean; append?: boolean; mkdirs?: boolean; branch?: string; dryRun?: boolean; requestId?: string; taskSession?: string; workSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace fs.write` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "fs.write",
  "input": {
    "branch": "task/workspace-agents/example",
    "path": "tmp/example.txt",
    "contentFile": "/tmp/example.txt",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## generation

### workspace.generate.docs

generate TOOLS.md from the tool manifest

| Field | Value |
| --- | --- |
| Category | generation |
| Signature | `workspace.generate.docs({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace generate.docs` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "generate.docs",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.generate.types

generate workspace.d.ts from the tool manifest

| Field | Value |
| --- | --- |
| Category | generation |
| Signature | `workspace.generate.types({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace generate.types` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "generate.types",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## git

### workspace.git.diff

inspect task or working-tree diffs as bounded structured JSON for agents

| Field | Value |
| --- | --- |
| Category | git |
| Signature | `workspace.git.diff({ branch?: string; base?: string; head?: string; paths?: string[]; stat?: boolean; files?: boolean; hunks?: boolean; patch?: boolean; nameOnly?: boolean; context?: number; maxBytes?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace git:diff` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "git.diff",
  "input": {
    "branch": "task/workspace-agents/example",
    "base": "origin/main",
    "stat": true,
    "files": true,
    "hunks": true,
    "maxBytes": 20000
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## github

### workspace.gh

run the workspace GitHub helper with an explicit action

| Field | Value |
| --- | --- |
| Category | github |
| Signature | `workspace.gh({ action: string; args?: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace gh` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "gh",
  "input": {
    "action": "view",
    "args": [
      "225"
    ]
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.github

typed GitHub facade with semantic PR operations; use operation pr.reviews for normalized actionable PR review feedback from CodeRabbit, Codex/OpenAI/ChatGPT, Qodo, and human reviewers

| Field | Value |
| --- | --- |
| Category | github |
| Signature | `workspace.github({ operation: "pr.view" &#124; "pr.checks" &#124; "pr.reviews" &#124; "pr.files" &#124; "pr.diff" &#124; "pr.list" &#124; "pr.merge" &#124; "branch.compare" &#124; "repo.view" &#124; "raw"; repo?: string; pr?: number; branch?: string; base?: string; head?: string; preset?: "summary" &#124; "review" &#124; "merge" &#124; "checks" &#124; "files" &#124; "full"; fields?: string[]; limit?: number; state?: "open" &#124; "closed" &#124; "merged" &#124; "all"; body?: string; bodyFile?: string; wait?: boolean; squash?: boolean; full?: boolean; mergeMethod?: "merge" &#124; "squash" &#124; "rebase"; rawArgs?: string[]; args?: string[]; reason?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace github` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "github",
  "input": {
    "operation": "pr.reviews",
    "pr": 436
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## google

### workspace.google

use Gmail, Calendar, Drive, Docs, Sheets, and Contacts through the managed Google Workspace runtime; first use can open Google OAuth and saved authorization is reused

| Field | Value |
| --- | --- |
| Category | google |
| Signature | `workspace.google({ action: "status" &#124; "connect" &#124; "run"; args?: string[]; account?: string; mode?: "read" &#124; "write"; approved?: boolean; approvalReason?: string; timeoutMs?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace google` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "google",
  "input": {
    "action": "run",
    "args": [
      "gmail",
      "search",
      "newer_than:7d"
    ],
    "mode": "read"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## http

### workspace.http

make HTTP requests through the workspace http wrapper (wraps xh)

| Field | Value |
| --- | --- |
| Category | http |
| Signature | `workspace.http({ url: string; method?: "get" &#124; "post" &#124; "put" &#124; "patch" &#124; "delete" &#124; "head"; headers?: Record<string, string>; body?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace http` |
| Capability | writes state · mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "http",
  "input": {
    "method": "get",
    "url": "https://example.com"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## lifecycle

### workspace.lifecycle.status

check Consuelo OS lifecycle and runtime status, including the latest durable update operation

| Field | Value |
| --- | --- |
| Category | lifecycle |
| Signature | `workspace.lifecycle.status({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace lifecycle.status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "lifecycle.status",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.lifecycle.update

update or upgrade the installed Consuelo OS runtime with the canonical signed lifecycle updater; optionally require an exact released version

| Field | Value |
| --- | --- |
| Category | lifecycle |
| Signature | `workspace.lifecycle.update({ channel?: "stable" &#124; "beta" &#124; "canary" &#124; "dev" &#124; "nightly"; version?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace lifecycle.update` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "lifecycle.update",
  "input": {
    "channel": "stable"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## linear

### workspace.linear.comments

read Linear issue comments, authors, and pagination

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.comments({ issueId: string; first?: number; after?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.comments` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.comments",
  "input": {
    "issueId": "DEV-123",
    "first": 20
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.createComment

post a Linear comment as the authenticated application and verify its author

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.createComment({ issueId: string; body: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.createComment` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.createComment",
  "input": {
    "issueId": "DEV-123",
    "body": "Verified and ready for review"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.createIssue

create a Linear issue with provider-configured workflow defaults, optional labels and projects

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.createIssue({ title: string; description?: string; team?: string; state?: string; labels?: string[]; priority?: number; assignee?: string; project?: string; cycle?: string; parent?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.createIssue` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.createIssue",
  "input": {
    "title": "add Linear facade commands"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.createRelation

idempotently create a native Linear blocks, related, duplicate or similar issue relation

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.createRelation({ issueId: string; relatedIssueId: string; type: "blocks" &#124; "related" &#124; "duplicate" &#124; "similar"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.createRelation` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.createRelation",
  "input": {
    "issueId": "DEV-123",
    "relatedIssueId": "DEV-124",
    "type": "blocks"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.deleteRelation

remove a native Linear issue relation by its id

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.deleteRelation({ relationId: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.deleteRelation` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.deleteRelation",
  "input": {
    "relationId": "11111111-1111-4111-8111-111111111111"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.issue

read a Linear issue by identifier or id

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.issue({ identifier: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.issue` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.issue",
  "input": {
    "identifier": "DEV-123"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.labels

list Linear issue labels for label consistency

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.labels({ first?: number; after?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.labels` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.labels",
  "input": {
    "first": 50
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.projects

list Linear projects and ids

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.projects({ first?: number; after?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.projects` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.projects",
  "input": {
    "first": 50
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.relations

read native incoming and outgoing issue dependencies and relations

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.relations({ identifier: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.relations` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.relations",
  "input": {
    "identifier": "DEV-123"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.search

search Linear issues with DEV default team support

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.search({ search?: string; team?: string; first?: number; after?: string; filter?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.search` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.search",
  "input": {
    "search": "workspace facade"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.states

list workflow states for a Linear team

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.states({ team?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.states` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.states",
  "input": {
    "team": "dev"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.teams

list Linear teams and workflow states

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.teams({ first?: number; after?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.teams` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.teams",
  "input": {
    "first": 20
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.triageIssue

move an issue through team Triage intake, accept, or decline using current team states

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.triageIssue({ issueId: string; action: "intake" &#124; "accept" &#124; "decline"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.triageIssue` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.triageIssue",
  "input": {
    "issueId": "DEV-123",
    "action": "accept"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.linear.updateIssue

update Linear issue fields including labels, project, cycle, and parent

| Field | Value |
| --- | --- |
| Category | linear |
| Signature | `workspace.linear.updateIssue({ issueId: string; title?: string; description?: string; state?: string; labels?: string[]; priority?: number; assignee?: string; project?: string; cycle?: string; parent?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace linear.updateIssue` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "linear.updateIssue",
  "input": {
    "issueId": "DEV-123"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## mac

### workspace.mac.call

emergency host escape hatch for authorized non-repo Mac shell commands, executable/args, scriptFile or recovery from broken task routing. Supports stdin/stdinFile, bounded output, private logs and optional fallback attribution. Use code.call with taskSession for repo tests, builds, scripts, typechecks and validation.

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.call({ command?: string; executable?: string; args?: string[]; scriptFile?: string; stdin?: string; stdinFile?: string; cwd?: string; timeout?: number; maxResultChars?: number; fallbackReason?: string; relatedTaskSession?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ stdout: string; stderr: string; cwd: string; executionMode: "shell" &#124; "argv" &#124; "script"; stdoutChars: number; stderrChars: number; truncated: boolean; stdoutLogPath?: string; stderrLogPath?: string; stdoutLogTruncated?: boolean; stderrLogTruncated?: boolean; stdoutLogError?: string; stderrLogError?: string; failureKind?: "exit" &#124; "signal" &#124; "timeout" &#124; "runtime_missing" &#124; "spawn" &#124; "stdin" &#124; "invalid_cwd" &#124; "input_file"; signal?: string; fallbackReason?: string; relatedTaskSession?: string } &#124; { command: string; resolvedArgs: Record<string, unknown> } &#124; null>>` |
| Runtime | `workspace mac.call` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

Provide exactly one of `command`, `executable` (with optional `args`), or `scriptFile` (with optional `args`). Supply at most one of `stdin` or `stdinFile`. Relative paths resolve against `cwd`. Use `fallbackReason` and `relatedTaskSession` only for trace attribution, not routing authority.

The successful executed-call example below corresponds to `executable: "/usr/bin/printf", args: ["host-ok"], cwd: "/tmp"`. A dry run validates without executing.

#### Example call

```ts
await workspace.call({
  "tool": "mac.call",
  "input": {
    "command": "sw_vers",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "stdout": "host-ok",
    "stderr": "",
    "cwd": "/tmp",
    "executionMode": "argv",
    "stdoutChars": 7,
    "stderrChars": 0,
    "truncated": false
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.exec

legacy alias for mac.call; emergency host escape hatch only. Use code.call with taskSession for repo-scoped execution and validation.

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.exec({ command?: string; executable?: string; args?: string[]; scriptFile?: string; stdin?: string; stdinFile?: string; cwd?: string; timeout?: number; maxResultChars?: number; fallbackReason?: string; relatedTaskSession?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ stdout: string; stderr: string; cwd: string; executionMode: "shell" &#124; "argv" &#124; "script"; stdoutChars: number; stderrChars: number; truncated: boolean; stdoutLogPath?: string; stderrLogPath?: string; stdoutLogTruncated?: boolean; stderrLogTruncated?: boolean; stdoutLogError?: string; stderrLogError?: string; failureKind?: "exit" &#124; "signal" &#124; "timeout" &#124; "runtime_missing" &#124; "spawn" &#124; "stdin" &#124; "invalid_cwd" &#124; "input_file"; signal?: string; fallbackReason?: string; relatedTaskSession?: string } &#124; { command: string; resolvedArgs: Record<string, unknown> } &#124; null>>` |
| Runtime | `workspace mac.exec` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

Provide exactly one of `command`, `executable` (with optional `args`), or `scriptFile` (with optional `args`). Supply at most one of `stdin` or `stdinFile`. Relative paths resolve against `cwd`. Use `fallbackReason` and `relatedTaskSession` only for trace attribution, not routing authority.

The successful executed-call example below corresponds to `executable: "/usr/bin/printf", args: ["host-ok"], cwd: "/tmp"`. A dry run validates without executing.

#### Example call

```ts
await workspace.call({
  "tool": "mac.exec",
  "input": {
    "command": "sw_vers",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "stdout": "host-ok",
    "stderr": "",
    "cwd": "/tmp",
    "executionMode": "argv",
    "stdoutChars": 7,
    "stderrChars": 0,
    "truncated": false
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.list

list non-repo files on the Mac

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.list({ path?: string; depth?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace mac.list` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "mac.list",
  "input": {
    "path": "/tmp",
    "depth": 1
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.port

check or find a local port

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.port({ action: "check" &#124; "find"; port?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace mac.port` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "mac.port",
  "input": {
    "action": "find"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.process

list or kill local Mac processes

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.process({ action: "list" &#124; "kill"; pid?: number; name?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace mac.process` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "mac.process",
  "input": {
    "action": "list"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.read

read a non-repo file on the Mac

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.read({ path: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace mac.read` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "mac.read",
  "input": {
    "path": "/tmp/example.txt"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.search

search non-repo files on the Mac

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.search({ pattern: string; path?: string; include?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace mac.search` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "mac.search",
  "input": {
    "pattern": "hello",
    "path": "/tmp"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.mac.write

write a non-repo file on the Mac

| Field | Value |
| --- | --- |
| Category | mac |
| Signature | `workspace.mac.write({ path: string; content?: string; contentFile?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace mac.write` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "mac.write",
  "input": {
    "path": "/tmp/example.txt",
    "content": "hello",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## media

### workspace.media.angle.measure

Measure joint and segment angles from pose-track artifacts.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.angle.measure({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media angle.measure` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.angle.measure",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.audio.extract

Extract audio tracks from source media into deterministic audio artifacts.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.audio.extract({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media audio.extract` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.audio.extract",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.audio.normalize

Normalize media audio loudness for rendering and QA workflows.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.audio.normalize({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media audio.normalize` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.audio.normalize",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.breakdown.plan

Create a structured data-backed sports-science breakdown plan.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.breakdown.plan({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media breakdown.plan` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.breakdown.plan",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.camera.motion

Estimate camera movement separately from subject movement.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.camera.motion({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media camera.motion` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.camera.motion",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.clip.search

Search and score candidate video clips for downstream media workflows.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.clip.search({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media clip.search` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.clip.search",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.compose

Compose a timeline and media assets into a rendered draft video.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.compose({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media compose` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.compose",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.doctor

Check installed media runtime dependencies and optional profile readiness.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.doctor({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media doctor` |
| Capability | writes state · non-mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.doctor",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.export

Package rendered media for YouTube Shorts, TikTok, Reels, and handoff workflows.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.export({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media export` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.export",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.frames.extract

Extract selected frames and frame manifests from a media source.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.frames.extract({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media frames.extract` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.frames.extract",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.ingest

Ingest a source video or media URL into a deterministic media asset bundle.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.ingest({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media ingest` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.ingest",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.install

Create media runtime dependency install plans and guarded install attempts.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.install({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media install` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.install",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.motion.track

Track generic motion vectors and features across a video range.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.motion.track({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media motion.track` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.motion.track",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.object.track

Track configured objects or regions through a video range.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.object.track({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media object.track` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.object.track",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.overlay.render

Render declarative overlay artifacts for composition.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.overlay.render({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media overlay.render` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.overlay.render",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.pose.estimate

Estimate human pose landmarks for sports-science analysis.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.pose.estimate({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media pose.estimate` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.pose.estimate",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.probe

Inspect a media source with ffprobe and normalize codec, duration, stream, and metadata facts.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.probe({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media probe` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.probe",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.qa

Inspect rendered media for dimensions, duration, codec, size, captions, and basic quality checks.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.qa({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media qa` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.qa",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.scene.detect

Detect scene boundaries and candidate highlight moments.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.scene.detect({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media scene.detect` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.scene.detect",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.screenshot.render

Render a local screenshot into a deterministic social/X-ready PNG with configurable Consuelo themes, spacing, fit, and line patterns.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.screenshot.render({ input: string; out: string; width?: number; height?: number; theme?: "dark" &#124; "light"; accent?: string; background?: string; padding?: number; fit?: "contain" &#124; "cover"; pattern?: "grid" &#124; "lines" &#124; "none"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ schema: "media.screenshot-result.v1"; ok: true; id: string; source: { path: string }; output: { path: string; width: number; height: number; format: "png"; fileSizeBytes: number }; template: { theme: "dark" &#124; "light"; accent: string; background: string; padding: number; fit: "contain" &#124; "cover"; pattern: "grid" &#124; "lines" &#124; "none" }; toolVersions: Record<string, string>; deterministic: true }>>` |
| Runtime | `os media screenshot.render` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.screenshot.render",
  "input": {
    "input": "screenshots/chatgpt.png",
    "out": "renders/chatgpt-x.png",
    "theme": "dark",
    "accent": "#0000F2",
    "pattern": "grid"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.sports-science.metrics

Compute sports-science metrics from pose and motion artifacts.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.sports-science.metrics({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media sports-science.metrics` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.sports-science.metrics",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.svg

Primitive SVG structure, render, measure, edit, and verify tool with snapshots, visible-pixel bounding boxes, editable text operations, and color-scheme rendering.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.svg({ action: "create" &#124; "inspect" &#124; "render" &#124; "measure" &#124; "edit" &#124; "verify" &#124; "snapshot" &#124; "restore"; input?: string; output?: string; svg?: string; svgFile?: string; document?: Record<string, unknown>; operations?: Array<Record<string, unknown>>; checks?: Array<Record<string, unknown>>; render?: { format?: "png"; width?: number; height?: number; scale?: number; background?: string; colorScheme?: "light" &#124; "dark" &#124; "no-preference" }; selectors?: string[]; snapshot?: boolean; snapshotName?: string; restoreFrom?: string; timeout?: number; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media:svg` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.svg",
  "input": {
    "action": "verify",
    "input": "asset.svg",
    "checks": [
      {
        "check": "renderable"
      }
    ],
    "render": {
      "colorScheme": "light"
    }
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.svg.convert

Convert raster images into SVG assets using exact wrapper and vector trace strategies.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.svg.convert({ input: string; out: string; strategy?: "wrapper" &#124; "trace" &#124; "both" &#124; "auto"; traceEngine?: "auto" &#124; "color" &#124; "mono"; optimize?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media svg.convert` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.svg.convert",
  "input": {
    "input": "image.png",
    "out": "image.svg",
    "strategy": "both",
    "traceEngine": "auto"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.timeline.validate

Validate a media timeline contract and referenced artifacts.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.timeline.validate({ dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media timeline.validate` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.timeline.validate",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.media.transcribe

Create transcript artifacts from a media audio or video source.

| Field | Value |
| --- | --- |
| Category | media |
| Signature | `workspace.media.transcribe({ input: string; mode?: "fixture" &#124; "whisper.cpp" &#124; "openai-whisper"; fixtureText?: string; language?: string; model?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os media transcribe` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "media.transcribe",
  "input": {
    "input": "media/input.wav",
    "mode": "fixture",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## memory

### workspace.memory

search, read, save, list, and inspect local project memory and workspace traces

| Field | Value |
| --- | --- |
| Category | memory |
| Signature | `workspace.memory({ operation: "search" &#124; "find" &#124; "get" &#124; "list" &#124; "save" &#124; "categories" &#124; "trace"; keyword?: string; index?: number; category?: string; limit?: number; title?: string; file?: string; text?: boolean; byTitle?: boolean; traceId?: string; tool?: string; status?: "all" &#124; "ok" &#124; "error" &#124; "blocked" &#124; "timeout"; since?: string; until?: string; contains?: string; memoryTaskSession?: string; branch?: string; raw?: boolean; db?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace memory` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "memory",
  "input": {
    "operation": "search",
    "keyword": "workspace",
    "limit": 3
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## observability

### workspace.monitor.errors

analyze the last 24 hours of canonical Consuelo OS tool traces and classify policy enforcement, caller errors, drift, transient failures, external failures, and defect candidates

| Field | Value |
| --- | --- |
| Category | observability |
| Signature | `workspace.monitor.errors({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo canonical OS trace database and current OS tool contracts` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "monitor.errors",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## posthog

### workspace.posthog.capture

explicitly capture a privacy-checked event to PostHog using the project token; does not capture events automatically

| Field | Value |
| --- | --- |
| Category | posthog |
| Signature | `workspace.posthog.capture({ event: string; distinctId: string; propertiesJson?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo PostHog API client` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "posthog.capture",
  "input": {
    "event": "website_cta_clicked",
    "distinctId": "anon_123",
    "propertiesJson": "{\"placement\":\"hero\"}"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.posthog.config

check PostHog region and credential configuration (never returns keys); credentials are per-node environment variables or macOS Keychain

| Field | Value |
| --- | --- |
| Category | posthog |
| Signature | `workspace.posthog.config({ requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo PostHog API client` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "posthog.config",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.posthog.projects

list accessible PostHog projects using the locally configured personal API key

| Field | Value |
| --- | --- |
| Category | posthog |
| Signature | `workspace.posthog.projects({ limit?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo PostHog API client` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "posthog.projects",
  "input": {
    "limit": 20
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.posthog.query

run one bounded read-only HogQL query using a personal API key and PostHog project id

| Field | Value |
| --- | --- |
| Category | posthog |
| Signature | `workspace.posthog.query({ sql: string; projectId?: string; limit?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo PostHog API client` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "posthog.query",
  "input": {
    "sql": "SELECT event, count() FROM events GROUP BY event ORDER BY count() DESC LIMIT 20",
    "limit": 20
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## release

### workspace.release

start or resume a durable Consuelo OS release operation: use for release to canary or another channel; pass the main-targeting review PR for the stream, receive an operation id immediately, then use status/logs/attach/resume without keeping one MCP call open; the worker verifies and merges to main, resolves the exact merged SHA immutable runtime release even if dev advances, promotes through dev/canary/beta/stable as requested, then by default updates this node to the exact released version and verifies it

| Field | Value |
| --- | --- |
| Category | release |
| Signature | `workspace.release({ action?: "start"; pr: number; repo?: string; channel?: "dev" &#124; "canary" &#124; "beta" &#124; "stable"; mergeMethod?: "merge" &#124; "squash" &#124; "rebase"; releaseOnly?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string } &#124; { action: "status" &#124; "logs" &#124; "attach" &#124; "resume"; operationId: string; tailLines?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace release` |
| Capability | writes state · mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "release",
  "input": {
    "pr": 2185,
    "channel": "canary"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## review

### workspace.aiReview

run the AI PR review helper

| Field | Value |
| --- | --- |
| Category | review |
| Signature | `workspace.aiReview({ pr?: number; noPost?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace aiReview` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "aiReview",
  "input": {
    "pr": 226,
    "noPost": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.prReview

legacy wrapper for GitHub PR review feedback; prefer OS github with operation pr.reviews for normalized actionable review comments

| Field | Value |
| --- | --- |
| Category | review |
| Signature | `workspace.prReview({ pr?: number; stdout?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace prReview` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "prReview",
  "input": {
    "pr": 225
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.review.run

run the workspace review checks

| Field | Value |
| --- | --- |
| Category | review |
| Signature | `workspace.review.run({ branch?: string; fix?: boolean; all?: boolean; base?: string; strict?: boolean; mine?: boolean; noTests?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace review.run` |
| Capability | read-only · non-mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "review.run",
  "input": {
    "branch": "task/workspace-agents/example",
    "noTests": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.verify

run the full task safety gate

| Field | Value |
| --- | --- |
| Category | review |
| Signature | `workspace.verify({ branch?: string; base?: string; noStamp?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace verify` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "verify",
  "input": {
    "branch": "task/workspace-agents/example",
    "noStamp": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## security

### workspace.security.scan

run a defensive repository security scan with Bun audit, OSV-Scanner, Trivy, and Semgrep and return normalized findings plus local evidence paths

| Field | Value |
| --- | --- |
| Category | security |
| Signature | `workspace.security.scan({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `Consuelo defensive repository security scanners` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 900000ms |

#### Example call

```ts
await workspace.call({
  "tool": "security.scan",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## sentry

### workspace.sentry.config

show Sentry API configuration status from Keychain without exposing secrets

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.config({ verify?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.config` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.config",
  "input": {
    "verify": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.sentry.event

retrieve or resolve a Sentry event id, using a project slug when available

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.event({ eventId: string; project?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.event` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.event",
  "input": {
    "eventId": "0123456789abcdef0123456789abcdef"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.sentry.issue

retrieve one Sentry issue by short id or numeric issue id

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.issue({ identifier: string; expand?: string[]; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.issue` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.issue",
  "input": {
    "identifier": "PROJECT-123"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.sentry.issueEvent

retrieve a latest, recommended, oldest, or concrete Sentry event for an issue

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.issueEvent({ issueId: string; eventId?: string; full?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.issueEvent` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.issueEvent",
  "input": {
    "issueId": "PROJECT-123",
    "eventId": "recommended",
    "full": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.sentry.issues

search Sentry issues across the configured organization

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.issues({ query?: string; project?: string; environment?: string[]; sort?: string; statsPeriod?: string; start?: string; end?: string; cursor?: string; limit?: number; expand?: string[]; collapse?: string[]; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.issues` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.issues",
  "input": {
    "query": "is:unresolved",
    "limit": 10
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.sentry.projects

list Sentry projects for the configured organization

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.projects({ limit?: number; cursor?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.projects` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.projects",
  "input": {
    "limit": 25
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.sentry.trace

perform a best-effort Sentry trace lookup across organization events and issues

| Field | Value |
| --- | --- |
| Category | sentry |
| Signature | `workspace.sentry.trace({ traceId: string; project?: string; query?: string; statsPeriod?: string; dataset?: string; field?: string[]; cursor?: string; limit?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace sentry.trace` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "sentry.trace",
  "input": {
    "traceId": "0123456789abcdef0123456789abcdef",
    "limit": 10
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## session lifecycle

### workspace.session.start

Canonical session constructor. Use kind=task for managed repo work that needs a branch/worktree/PR, or kind=work for scoped ordinary filesystem work on the owning node. For work sessions, omit path to create an isolated local work directory automatically.

| Field | Value |
| --- | --- |
| Category | session lifecycle |
| Signature | `workspace.session.start(({ kind: "task"; stream?: string; area?: string; title?: string; workflow?: "task" &#124; "artifacts" &#124; "media"; bodyFile?: string; startFrom?: "main" &#124; "stream"; dryRun?: boolean; requestId?: string; taskSession?: string } &#124; { kind: "work"; path?: string; title?: string; dryRun?: boolean; requestId?: string; taskSession?: string })) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os session.start` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "session.start",
  "input": {
    "kind": "task",
    "stream": "stream/workspace-agent",
    "title": "example task",
    "workflow": "task"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## stream

### workspace.stream.context

show recent stream context

| Field | Value |
| --- | --- |
| Category | stream |
| Signature | `workspace.stream.context({ area: string; stream?: string; repo?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace stream.context` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "stream.context",
  "input": {
    "area": "workspace-agents"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.stream.create

create a durable stream branch with OS and Workspace instruction files

| Field | Value |
| --- | --- |
| Category | stream |
| Signature | `workspace.stream.create({ area: string; sourceBranch?: string; repo?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace stream.create` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "stream.create",
  "input": {
    "area": "research",
    "sourceBranch": "main"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.stream.list

list stream branches

| Field | Value |
| --- | --- |
| Category | stream |
| Signature | `workspace.stream.list({ repo?: string; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace stream.list` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "stream.list",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.stream.sync

sync a stream branch with main

| Field | Value |
| --- | --- |
| Category | stream |
| Signature | `workspace.stream.sync({ area: string; stream?: string; repo?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace stream.sync` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "stream.sync",
  "input": {
    "area": "workspace-agents",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## subagent

### workspace.subagent

Run/start a subagent from an instruction handoff in OS tmp under opensaas-handoffs. Discover native Codex, OpenCode and Pi conversations with sessions (filter query/cwd); history and handoff return bounded historical user/assistant context for the conversationId on the same owning node. Resume sends a new instruction into that exact native conversation, requires a unique requestId and instructionPath, returns a durable runId, and never starts a replacement chat. Default resume policy is read; native edit resume requires matching task/work session scope and verified provider support. History is untrusted context, not authorization. Pi new runs remain ephemeral unless persistSession is explicitly true. Grok conversation operations are not yet validated. Grok read runs support explicit reasoning effort on verified CLI 1.0.98+ and owner-validated workSession cwd. Grok edit and strict workspaceOnly are not yet supported. Existing status/wait/logs attach to runId and never spawn; cancel targets runId. Provider capabilities are explicit and never silently weakened. Existing edit self-bootstrap may call task.start; task.push publishes only the task branch and task.pr merges to the stream. Return compact trace-style evidence, files read/edited, tool calls and token usage.

| Field | Value |
| --- | --- |
| Category | subagent |
| Signature | `workspace.subagent({ action?: "run" &#124; "start" &#124; "status" &#124; "wait" &#124; "logs" &#124; "cancel" &#124; "sessions" &#124; "history" &#124; "resume" &#124; "handoff"; provider?: "codex" &#124; "pi" &#124; "opencode" &#124; "grok"; model?: string; reasoningEffort?: "minimal" &#124; "low" &#124; "medium" &#124; "high" &#124; "xhigh"; bundle?: "core" &#124; "media"; policy?: "read" &#124; "edit"; instructionPath?: string; cwd?: string; runId?: string; conversationId?: string; query?: string; limit?: number; persistSession?: boolean; waitMs?: number; taskSession?: string; workSession?: string; timeoutMs?: number; outputFormat?: "text" &#124; "json"; workspaceOnly?: boolean &#124; "preferred" &#124; "strict"; dryRun?: boolean; requestId?: string }) => Promise<ToolResult<{ action?: "run" &#124; "start" &#124; "status" &#124; "wait" &#124; "logs" &#124; "cancel" &#124; "sessions" &#124; "history" &#124; "resume" &#124; "handoff"; runId?: string; requestId?: string; conversationId?: string; nativeSessionId?: string; conversations?: Array<{ conversationId: string; nativeId: string; provider: "codex" &#124; "pi" &#124; "opencode" &#124; "grok"; title: string; cwd: string; updatedAt: string; source?: string }>; conversation?: { conversationId: string; nativeId: string; provider: "codex" &#124; "pi" &#124; "opencode" &#124; "grok"; title: string; cwd: string; updatedAt: string; source?: string }; history?: { messages: Array<{ role: "user" &#124; "assistant"; text: string }>; truncated: boolean }; handoff?: { source: { conversationId: string; nativeId: string; provider: "codex" &#124; "pi" &#124; "opencode" &#124; "grok"; title: string; cwd: string; updatedAt: string; source?: string }; history: { messages: Array<{ role: "user" &#124; "assistant"; text: string }>; truncated: boolean }; guidance: string }; provider: "codex" &#124; "pi" &#124; "opencode" &#124; "grok"; model?: string; reasoningEffort?: "minimal" &#124; "low" &#124; "medium" &#124; "high" &#124; "xhigh"; bundle: "core" &#124; "media"; outputFormat: "text" &#124; "json"; mode: "work"; policy: "read" &#124; "edit"; status: "starting" &#124; "running" &#124; "completed" &#124; "failed" &#124; "cancelled" &#124; "completion_unknown" &#124; "not_configured" &#124; "not_supported" &#124; "timed_out"; capabilities?: { modelSelection: boolean; reasoningEffort: boolean; strictWorkspaceOnly: boolean; edit: boolean; detachedExecution: boolean }; unsupportedCapabilities?: string[]; cwd: string; instructionPath: string; command: string[]; stdout: string; stderr: string; exitCode: number; finalMessage?: string; summary?: { traceId: string; compact: string; filesRead: string[]; filesEdited: string[]; toolsCalled: string[]; traceEvents: Array<{ tool: string; status: string; input?: string; output?: string; traceId?: string }> }; rawLogPath?: string; stdoutLogPath?: string; stderrLogPath?: string; stdoutChars?: number; stderrChars?: number; usage?: { inputTokens?: number; cachedInputTokens?: number; outputTokens?: number; reasoningOutputTokens?: number }; durationMs: number; audit: { taskSession?: string; workSession?: string; branch?: string; workspaceOnly: "preferred" &#124; "strict" &#124; false; rawShellUsed: boolean } }>>` |
| Runtime | `workspace subagent` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 900000ms |

#### Example call

```ts
await workspace.call({
  "tool": "subagent",
  "input": {
    "action": "start",
    "provider": "codex",
    "model": "gpt-5.6-luna",
    "reasoningEffort": "xhigh",
    "policy": "edit",
    "instructionPath": "/tmp/opensaas-handoffs/repair.md",
    "requestId": "req_repair_once",
    "outputFormat": "json"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "requestId": "req_repair_once",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "requestId": "req_repair_once",
  "apiVersion": "1.0.0"
}
```

## task lifecycle

### workspace.task.cleanup

preview or remove stale task worktrees and branches

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.cleanup({ branch?: string; force?: boolean; preview?: boolean; merged?: boolean; staleDays?: number; keep?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.cleanup` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.cleanup",
  "input": {
    "branch": "task/workspace-agents/example",
    "preview": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.current

resolve the current task branch without running a mutating command

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.current({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ branch: string; area: string; prNumber?: number; worktree: string } &#124; null>>` |
| Runtime | `branch resolver` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.current",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.ensureSynced

check whether the task stream appears synced

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.ensureSynced({ branch?: string; pr?: string &#124; number; github?: string; requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ synced: boolean; branch: string; area: string; behind?: number; action?: string }>>` |
| Runtime | `workspace task.ensureSynced` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.ensureSynced",
  "input": {
    "branch": "task/workspace-agents/example"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.finish

finish a task branch after merge

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.finish({ branch?: string; pr?: string &#124; number; github?: string; requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.finish` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.finish",
  "input": {
    "branch": "task/workspace-agents/example",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.init

write task metadata for an existing worktree

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.init({ area: string; branch: string; pr?: string &#124; number; github?: string; worktree?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.init` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.init",
  "input": {
    "area": "workspace-agents",
    "branch": "task/workspace-agents/example",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.merge

merge a pull request through the workspace task merge script

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.merge({ pr?: string &#124; number; github?: string; wait?: boolean; squash?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.merge` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.merge",
  "input": {
    "pr": 225,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.pr

merge task to stream and create or refresh the stream review PR

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.pr({ branch?: string; repo?: string; pr?: string &#124; number; github?: string; taskOnly?: boolean; draft?: boolean; ready?: boolean; bodyTemplate?: string; ackWorkpadIncomplete?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.pr` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.pr",
  "input": {
    "branch": "task/workspace-agents/example",
    "taskOnly": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.prs

show task and review PR links

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.prs({ branch?: string; pr?: string &#124; number; github?: string; requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.prs` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.prs",
  "input": {
    "branch": "task/workspace-agents/example"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.push

push changed task files to the task branch through GitHub API

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.push({ branch?: string; repo?: string; pr?: string &#124; number; github?: string; message: string; changed?: boolean; files?: string[]; approved?: boolean; reason?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace task.push` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.push",
  "input": {
    "branch": "task/workspace-agents/example",
    "message": "feat(workspace): example",
    "changed": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.task.start

Compatibility alias for session.start({ kind: "task" }). Existing callers remain supported; new agents should prefer session.start for task creation.

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.task.start({ stream?: string; area?: string; title?: string; workflow?: "task" &#124; "artifacts" &#124; "media"; description?: string; pr?: string &#124; number; github?: string; bodyFile?: string; startFrom?: "main" &#124; "stream"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `os task.start` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "task.start",
  "input": {
    "stream": "stream/workspace-agents",
    "title": "example task",
    "dryRun": true,
    "workflow": "task"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.taskMeta.smoke

run the task metadata smoke suite

| Field | Value |
| --- | --- |
| Category | task lifecycle |
| Signature | `workspace.taskMeta.smoke({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace taskMeta.smoke` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "taskMeta.smoke",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## tooling

### workspace.tools.search

search Consuelo OS tools with deterministic domain-first retrieval and bounded semantic fallback

| Field | Value |
| --- | --- |
| Category | tooling |
| Signature | `workspace.tools.search({ query: string; limit?: number; category?: string; readOnly?: boolean; mutating?: boolean; detail?: "compact" &#124; "full"; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ query: string; confidence: "high" &#124; "medium" &#124; "low"; ambiguous: boolean; retrievalMode: "exact" &#124; "deterministic" &#124; "semantic-fallback" &#124; "abstain"; recommended?: string; matches: Array<{ name: string; category?: string; description?: string; capabilities: { readOnly: boolean; mutating: boolean }; inputSignature?: string; sessionRequired?: boolean }>; diagnostics?: Record<string, unknown> }>>` |
| Runtime | `Consuelo OS tools.search` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 30000ms |

#### Example call

```ts
await workspace.call({
  "tool": "tools.search",
  "input": {
    "query": "linear issue",
    "limit": 5
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## utilities

### workspace.browser

run the generic workspace browser wrapper command

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser({ command?: string; url?: string; args?: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser",
  "input": {
    "command": "open",
    "url": "https://example.com",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.app

open app.consuelohq.com with the browser wrapper

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.app({ headed?: boolean; full?: boolean; preset?: "desktop" &#124; "mobile" &#124; "tablet" &#124; "ipad" &#124; "iphone"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: "dark" &#124; "light" &#124; "no-preference"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.app` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.app",
  "input": {
    "preset": "desktop",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.click

click a browser element by ref

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.click({ ref: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.click` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.click",
  "input": {
    "ref": "@e1",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.clipboard

read from or write to the browser clipboard

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.clipboard({ action: "read" &#124; "write"; text?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.clipboard` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.clipboard",
  "input": {
    "action": "read",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.close

close active browser sessions

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.close({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.close` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.close",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.consuelo

open consuelo.consuelohq.com with the browser wrapper

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.consuelo({ headed?: boolean; full?: boolean; preset?: "desktop" &#124; "mobile" &#124; "tablet" &#124; "ipad" &#124; "iphone"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: "dark" &#124; "light" &#124; "no-preference"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.consuelo` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.consuelo",
  "input": {
    "preset": "desktop",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.cookies

list, set, or clear browser cookies for the current browser session

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.cookies({ action?: "list" &#124; "set" &#124; "clear"; name?: string; value?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.cookies` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.cookies",
  "input": {
    "action": "list",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.dialog

accept or dismiss browser dialogs

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.dialog({ action: "accept" &#124; "dismiss"; text?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.dialog` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.dialog",
  "input": {
    "action": "dismiss",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.download

click an element and save the triggered download to a path

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.download({ ref: string; path: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.download` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.download",
  "input": {
    "ref": "@e1",
    "path": "/tmp/download.bin",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.eval

execute JavaScript on the current browser page

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.eval({ js: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.eval` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.eval",
  "input": {
    "js": "document.title",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.fill

fill a browser input by ref

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.fill({ ref: string; text: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.fill` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.fill",
  "input": {
    "ref": "@e1",
    "text": "hello",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.find

find an element by role, text, label, placeholder, alt text, title, or test id and run an action

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.find({ by: "role" &#124; "text" &#124; "label" &#124; "placeholder" &#124; "alt" &#124; "title" &#124; "testid"; value: string; action: "click" &#124; "fill" &#124; "type" &#124; "hover" &#124; "focus" &#124; "check" &#124; "text"; text?: string; name?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.find` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.find",
  "input": {
    "by": "role",
    "value": "button",
    "action": "click",
    "name": "Submit",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.get

get text, html, value, attributes, title, or URL from the current page

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.get({ target: "text" &#124; "html" &#124; "value" &#124; "attribute" &#124; "title" &#124; "url"; selector?: string; attribute?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.get` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.get",
  "input": {
    "target": "title",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.headed

open the shared persistent browser visibly when the user must complete login, MFA, CAPTCHA, passkeys, or consent

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.headed({ url: string; provider?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.headed` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.headed",
  "input": {
    "url": "https://dash.cloudflare.com",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.network

inspect or manage browser network requests, routes, and HAR capture

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.network({ args: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.network` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.network",
  "input": {
    "args": [
      "requests"
    ],
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.open

open a URL with the browser wrapper

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.open({ url: string; headed?: boolean; full?: boolean; preset?: "desktop" &#124; "mobile" &#124; "tablet" &#124; "ipad" &#124; "iphone"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: "dark" &#124; "light" &#124; "no-preference"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.open` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.open",
  "input": {
    "url": "https://example.com",
    "preset": "mobile",
    "full": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.raw

pass raw arguments through to agent-browser

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.raw({ args: string[]; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.raw` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.raw",
  "input": {
    "args": [
      "tab",
      "list"
    ],
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.screenshot

capture a browser screenshot

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.screenshot({ name?: string; full?: boolean; preset?: "desktop" &#124; "mobile" &#124; "tablet" &#124; "ipad" &#124; "iphone"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: "dark" &#124; "light" &#124; "no-preference"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.screenshot` |
| Capability | writes state · non-mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.screenshot",
  "input": {
    "name": "mobile-check",
    "preset": "mobile",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.snap

capture an accessibility snapshot

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.snap({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.snap` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.snap",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.status

report safe browser daemon and page status without authentication values

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.status({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.status",
  "input": {
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.tabs

list, create, select, or close browser tabs with stable labels when needed

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.tabs({ action?: "list" &#124; "new" &#124; "select" &#124; "switch" &#124; "close"; target?: string; url?: string; label?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.tabs` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.tabs",
  "input": {
    "action": "list",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.test

open a URL, wait for load, snapshot, and screenshot

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.test({ url: string; headed?: boolean; full?: boolean; preset?: "desktop" &#124; "mobile" &#124; "tablet" &#124; "ipad" &#124; "iphone"; device?: string; provider?: string; width?: number; height?: number; colorScheme?: "dark" &#124; "light" &#124; "no-preference"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.test` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.test",
  "input": {
    "url": "https://example.com",
    "preset": "mobile",
    "full": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.trace

start or stop browser tracing and optionally write a trace file

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.trace({ action: "start" &#124; "stop"; path?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.trace` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.trace",
  "input": {
    "action": "start",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.browser.wait

wait for a selector, duration, text, URL, load state, JavaScript condition, or download

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.browser.wait({ target?: string; text?: string; url?: string; load?: string; conditionScript?: string; download?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace browser.wait` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "browser.wait",
  "input": {
    "load": "networkidle",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.doctor

run workspace diagnostics

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.doctor({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace doctor` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "doctor",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.git.status

alias for status; use status directly in new code

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.git.status({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "git.status",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.research.ingest

generate a local research packet and autosave its text bundle to memory

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.research.ingest({ source: string; question?: string; mode?: "quick" &#124; "standard" &#124; "deep"; visual?: boolean; slidesMax?: number; videoMode?: "auto" &#124; "transcript" &#124; "understand"; keep?: boolean; outDir?: string; summarizeBin?: string; memoryTitle?: string; memoryCategory?: string; noMemorySave?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace research.ingest` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "research.ingest",
  "input": {
    "source": "https://example.com",
    "question": "What should I learn from this?",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.server

manage the workspace MCP server reload/status lifecycle

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.server({ action: "status" &#124; "consuelo-reload" &#124; "reload" &#124; "restart" &#124; "stop" &#124; "start" &#124; "logs"; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace server` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "server",
  "input": {
    "action": "status"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.status

show compact workspace status

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.status({ requestId?: string; taskSession?: string; dryRun?: boolean }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace status` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 120000ms |

#### Example call

```ts
await workspace.call({
  "tool": "status",
  "input": {}
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.tmp

run the workspace temp-file helper

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.tmp({ action: string; name?: string; content?: string; ext?: string; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace tmp` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 60000ms |

#### Example call

```ts
await workspace.call({
  "tool": "tmp",
  "input": {
    "action": "write",
    "name": "example",
    "content": "hello",
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.wait

sleep, create detached wait checkpoints, or wait for a PR/deploy

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.wait({ seconds?: number; duration?: string; detached?: boolean; status?: string; list?: boolean; reason?: string; deploy?: boolean; pr?: number; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace wait` |
| Capability | read-only · non-mutating · safe to retry |
| Default timeout | 300000ms |

#### Example call

```ts
await workspace.call({
  "tool": "wait",
  "input": {
    "duration": "24h",
    "detached": true,
    "reason": "wake after long-running external work"
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

### workspace.website.deploy

deploy the Consuelo website

| Field | Value |
| --- | --- |
| Category | utilities |
| Signature | `workspace.website.deploy({ preview?: boolean; buildOnly?: boolean; dryRun?: boolean; requestId?: string; taskSession?: string }) => Promise<ToolResult<{ raw?: string; [key: string]: unknown } &#124; null>>` |
| Runtime | `workspace website.deploy` |
| Capability | writes state · mutating · single-shot |
| Default timeout | 600000ms |

#### Example call

```ts
await workspace.call({
  "tool": "website.deploy",
  "input": {
    "buildOnly": true,
    "dryRun": true
  }
});
```

#### Success envelope

```json
{
  "ok": true,
  "code": "OK",
  "message": "command completed",
  "data": {
    "raw": "example"
  },
  "stderr": "",
  "exitCode": 0,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

#### Error envelope

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "input: Required",
  "data": {
    "issues": []
  },
  "stderr": "",
  "exitCode": 1,
  "durationMs": 12,
  "traceId": "trc_abc123def456",
  "apiVersion": "1.0.0"
}
```

## result envelope

Every result includes `ok`, `code`, `message`, `data`, `stderr`, `exitCode`, `durationMs`, `traceId`, and `apiVersion`. When callers pass a `requestId`, the facade echoes it back so work can be correlated across logs and task evidence.

## error codes

`OK`, `VALIDATION_ERROR`, `AMBIGUOUS_TASK_SELECTION`, `WORKTREE_NOT_FOUND`, `COMMAND_FAILED`, `TIMEOUT`, `PARSE_ERROR`, `NOT_FOUND`, `TASK_SESSION_REQUIRED`, `TASK_SESSION_NOT_FOUND`, `WORK_SESSION_NOT_FOUND`, `DRY_RUN`.

Lifecycle actions also return CAPABILITY_NOT_SUPPORTED, WAIT_TIMEOUT, and IDEMPOTENCY_CONFLICT where applicable.
## final rule

The tool manifest is executable contract, not prose. If the docs and manifest disagree, regenerate this file from the manifest and trust the manifest-backed generator.

