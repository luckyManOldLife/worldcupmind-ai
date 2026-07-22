# Configuration Reference

Environment values may be set directly or through a local `.env` file. Secret values also support a corresponding `*_FILE` variable.

## Application

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_BIND_ADDRESS` | `127.0.0.1` | Host address published by Docker Compose |
| `APP_PORT` | `8080` | Host port published by Docker Compose |
| `APP_MEMORY_LIMIT` | `768m` | Container memory limit |
| `APP_CPU_LIMIT` | `1.5` | Container CPU limit |
| `BIND_ADDRESS` | `0.0.0.0` | Address used by the Node.js server |
| `PORT` | `8080` | Port used by the Node.js server |
| `DATA_DIR` | `./data` | Persistent user and history directory |
| `SESSION_TTL_MS` | 7 days | Server-side session lifetime |

## Demo Mode

| Variable | Default | Purpose |
| --- | --- | --- |
| `DEMO_MODE` | `false` | Use deterministic sample research instead of external services |
| `DEMO_STREAM_DELAY_MS` | `45` | Delay used to demonstrate stream progress |

Use `npm run demo` for the safe localhost bootstrap. Do not expose demo credentials to a public network.

## Model Gateway

| Variable | Required | Purpose |
| --- | --- | --- |
| `MODEL_API_BASE_URL` | Yes | Responses API-compatible base URL |
| `MODEL_API_KEY` or `MODEL_API_KEY_FILE` | Yes | Gateway credential |
| `MODEL_DEFAULT` | Yes | Default model identifier |
| `MODEL_ALLOWLIST` | Yes | Comma-separated selectable models |
| `MODEL_TIMEOUT_MS` | No | Request timeout |
| `MODEL_MAX_OUTPUT_TOKENS` | No | Maximum answer size |
| `MODEL_RETRY_ATTEMPTS` | No | Bounded retry count |

Legacy `CLIPROXY_*` aliases remain supported for upgrades.

## Users

| Variable | Purpose |
| --- | --- |
| `BOOTSTRAP_USERS` | Comma-separated `username:role:display name` records |
| `BOOTSTRAP_PASSWORD` or `BOOTSTRAP_PASSWORD_FILE` | Initial password for missing bootstrap users |
| `LOGIN_ATTEMPT_LIMIT` | Failed login threshold |
| `LOGIN_WINDOW_MS` | Login rate-limit window |
| `LOGIN_PENALTY_MS` | Lockout duration |

Public registration is intentionally unavailable.

## Research Budgets

The main controls are `MAX_RESEARCH_ROUNDS`, `MAX_TOOL_CALLS_PER_QUESTION`, `MAX_WEB_SEARCHES_PER_QUESTION`, `MAX_WEB_PAGES_PER_QUESTION`, `MAX_RESEARCH_TIME_MS`, `MAX_ACTIVE_ANALYSES`, and `MAX_ACTIVE_WEB_FETCHES`.

Keep provider quotas below account limits and test changes under concurrent load.

## Football Providers

- football-data.org: `FOOTBALL_DATA_ENABLED`, `FOOTBALL_DATA_API_TOKEN`
- API-Football: `API_FOOTBALL_ENABLED`, `API_FOOTBALL_KEY`
- OpenLigaDB: `OPENLIGADB_ENABLED`

See `.env.example` for the complete supported set and defaults.
