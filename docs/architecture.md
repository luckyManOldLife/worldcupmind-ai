# Architecture

## Goals

WorldCupMind AI is optimized for a small self-hosted deployment with explicit resource boundaries. It keeps runtime dependencies at zero while separating pure helpers and demo behavior into testable modules.

## Request Flow

~~~mermaid
sequenceDiagram
    participant U as Browser
    participant S as HTTP service
    participant A as Research agent
    participant D as Data providers
    participant M as Model gateway
    U->>S: POST /api/analyze/stream
    S-->>U: start event
    S->>A: question + recent conversation
    A->>D: bounded structured and web queries
    D-->>A: normalized evidence
    A-->>U: tool progress events
    A->>M: prompt + untrusted evidence context
    M-->>S: Responses API stream
    S-->>U: delta events
    S->>S: persist bounded history
    S-->>U: done event
~~~

## Runtime Components

- `server.js`: HTTP routing, orchestration, provider adapters, streaming, and persistence lifecycle.
- `demo-mode.js`: deterministic zero-key research and answer engine.
- `config-utils.js`: environment aliases and Docker secret-file loading.
- `analysis-utils.js`: stream extraction and bounded history records.
- `app.js`: browser state, SSE consumption, Markdown rendering, and history UI.
- `scripts/demo-server.js`: localhost-only demo bootstrap.
- `scripts/release-check.js`: release file, secret, private-path, and asset checks.
- `scripts/style-check.js`: repository-wide line-ending and whitespace checks.

## Trust Boundaries

External search results, fetched pages, knowledge files, provider payloads, and model output are untrusted.

- Page retrieval permits only HTTP and HTTPS and rejects local, private, link-local, and internal destinations.
- Redirect targets are checked again.
- Tool evidence is clearly marked as untrusted in prompts.
- Browser Markdown escapes HTML and only creates HTTP(S) links and images.
- Static files are served from an explicit allowlist under a restrictive CSP.
- Secrets stay in environment variables or `*_FILE` mounts and are never returned by health endpoints.

## Resource Budgets

Each question is constrained by:

- Active analysis and fetch concurrency
- Research rounds and total tool calls
- Search query and page counts
- Provider-specific daily budgets
- Per-request research and model timeouts
- Evidence and prompt context sizes
- Model output length
- Bounded history count and payload summaries

## Persistence

The default store is a single JSON file written through a temporary file and atomic rename. This is appropriate for small single-instance deployments.

For multi-instance or high-write deployments, replace it with a transactional storage adapter. A SQLite/PostgreSQL storage interface is planned for a future release.

## Extension Direction

Provider and storage extraction should preserve three contracts:

1. Providers return normalized evidence with source, timestamp, and confidence metadata.
2. Research orchestration consumes evidence through budgets, not provider-specific control flow.
3. Persistence stores authenticated user state without exposing full answers in list endpoints.
