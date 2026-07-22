# WorldCupMind AI

[简体中文](README.zh-CN.md)

[![CI](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/ci.yml)
[![CodeQL](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/codeql.yml/badge.svg)](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/codeql.yml)
[![Secret Scan](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/secret-scan.yml/badge.svg)](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/secret-scan.yml)
[![Release](https://img.shields.io/github/v/release/luckyManOldLife/worldcupmind-ai)](https://github.com/luckyManOldLife/worldcupmind-ai/releases)
[![License](https://img.shields.io/github/license/luckyManOldLife/worldcupmind-ai)](LICENSE)

WorldCupMind AI is a self-hosted Chinese research and prediction workspace for World Cup matches. It combines an OpenAI Responses API-compatible model gateway with structured football data, bounded web research, streaming answers, conversation context, and per-user history.

It is designed as a research assistant, not a betting system. Predictions should always expose their evidence, freshness, and uncertainty.

![WorldCupMind AI conversation interface](docs/assets/chat.webp)

## Try It In 60 Seconds

The built-in demo needs no API key, model gateway, or football data account.

~~~bash
git clone https://github.com/luckyManOldLife/worldcupmind-ai.git
cd worldcupmind-ai
npm run demo
~~~

Open <http://127.0.0.1:8080> and sign in with:

~~~text
username: demo
password: demo
~~~

Demo mode is bound to localhost and uses sample evidence. It exercises authentication, research progress events, streaming Markdown, history, and model selection without contacting external services.

Docker demo:

~~~bash
docker compose -f docker-compose.yml -f docker-compose.demo.yml up --build
~~~

## Product Experience

![WorldCupMind AI login interface](docs/assets/login.webp)

- GPT-style streaming conversation and stop control
- Research planning with visible tool progress
- World Cup fixtures, team news, injuries, lineups, qualification paths, and risk analysis
- Optional API-Football, football-data.org, and OpenLigaDB integrations
- Model allowlist for any OpenAI Responses API-compatible gateway
- Cookie authentication with no public registration
- Per-user conversation history and password changes
- Daily model-generated Chinese prediction prompts
- Responsive desktop and mobile interface

## Architecture

~~~mermaid
flowchart LR
    Browser[Web client] -->|Cookie + SSE| Server[Node.js HTTP service]
    Server --> Auth[Auth and history]
    Server --> Agent[Research planner]
    Agent --> Structured[Football data adapters]
    Agent --> Search[Web and official-source search]
    Agent --> Files[Read-only knowledge files]
    Agent --> Model[Responses API model gateway]
    Auth --> Store[(Persistent JSON store)]
~~~

Research is bounded by time, tool-call, page, provider, output, concurrency, and cache budgets. See [Architecture](docs/architecture.md) for trust boundaries and request flow.

## Production Quick Start

Requirements:

- Docker Engine with Docker Compose v2.24 or newer
- An OpenAI Responses API-compatible endpoint
- Optional football data provider credentials

~~~bash
cp .env.example .env
~~~

Configure at least:

~~~text
MODEL_API_BASE_URL=http://host.docker.internal:8000/v1
MODEL_API_KEY=replace-with-model-api-key
MODEL_DEFAULT=gpt-4.1-mini
MODEL_ALLOWLIST=gpt-4.1-mini
BOOTSTRAP_USERS=admin:admin:Admin
BOOTSTRAP_PASSWORD=replace-with-a-strong-password
~~~

Start:

~~~bash
docker compose up -d --build
docker compose ps
~~~

The public Compose definition binds to localhost by default and runs with a read-only root filesystem, dropped Linux capabilities, process and resource limits, health checks, and a persistent data volume.

## Container Images

Versioned releases publish multi-platform images to GitHub Container Registry:

~~~text
ghcr.io/luckymanoldlife/worldcupmind-ai
~~~

Pin production deployments to a version tag instead of `latest`.

## Security Model

- Salted scrypt password hashes
- HttpOnly, SameSite cookies with configurable session expiration
- Login throttling
- SSRF checks for page retrieval and redirects
- Strict static-file allowlist and Content Security Policy
- Docker secret-file support through `*_FILE` variables
- Gitleaks, CodeQL, Dependabot, push protection, and release scanning
- Minimal public health response

Read [SECURITY.md](SECURITY.md) before reporting a vulnerability.

## Development

~~~bash
npm run check
npm run compose:check
npm run release:check
~~~

The test suite covers stream parsing, configuration aliases, Docker secret loading, demo mode, authenticated SSE integration, and bounded history payloads.

## Documentation

- [Architecture](docs/architecture.md)
- [Configuration](docs/configuration.md)
- [HTTP and SSE API](docs/api.md)
- [Deployment](docs/deployment.md)
- [Roadmap](ROADMAP.md)
- [Contributing](CONTRIBUTING.md)
- [Open-source release procedure](docs/open-source-release.md)

## Project Status

Version 0.2 is a stable self-hosted foundation. The next architecture milestone is extracting research providers and persistence behind explicit interfaces, followed by configurable competition adapters and prediction backtesting.

This project is not affiliated with or endorsed by FIFA or any tournament organizer.

## License

Code and project-created assets listed in [ASSETS.md](ASSETS.md) are licensed under Apache-2.0.
