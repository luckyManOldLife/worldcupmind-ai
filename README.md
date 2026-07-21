# WorldCupMind AI

WorldCupMind AI is a self-hosted Chinese Q&A application for World Cup match research and prediction. It combines an OpenAI Responses API-compatible model gateway with structured football data, web research, streaming answers, conversation context, and per-user history.

This project is not affiliated with or endorsed by FIFA or any tournament organizer.

## Features

- GPT-style streaming conversation interface
- World Cup fixtures, team news, injuries, lineups, qualification paths, and risk analysis
- Plan-driven research agent with bounded web and page retrieval
- Optional API-Football, football-data.org, and OpenLigaDB integrations
- Cookie-based authentication with no public registration
- Per-user conversation history and password changes
- Docker Compose deployment with resource and rate limits

## Requirements

- Docker Engine with Docker Compose v2.24 or newer
- An OpenAI Responses API-compatible model endpoint
- Node.js 22 or newer for local development and tests
- Optional football data provider credentials

## Quick Start

~~~bash
cp .env.example .env
~~~

Edit .env and set at least:

~~~text
MODEL_API_BASE_URL=http://host.docker.internal:8000/v1
MODEL_API_KEY=replace-with-model-api-key
MODEL_DEFAULT=gpt-4.1-mini
MODEL_ALLOWLIST=gpt-4.1-mini
BOOTSTRAP_USERS=admin:admin:Admin
BOOTSTRAP_PASSWORD=replace-with-a-strong-password
~~~

Start the application:

~~~bash
docker compose up -d --build
~~~

Open http://127.0.0.1:8080 and sign in with the bootstrap administrator. Bootstrap users are only added when missing; existing users in the persistent store are preserved.

## Model Gateway

The application uses the OpenAI Responses API at MODEL_API_BASE_URL/responses.

Generic configuration:

- MODEL_API_BASE_URL
- MODEL_API_KEY or MODEL_API_KEY_FILE
- MODEL_DEFAULT
- MODEL_ALLOWLIST

Legacy CLIPROXY variables remain supported for upgrades but are not required.

## Users And Secrets

The application does not expose public registration. Initial users use this format:

~~~text
BOOTSTRAP_USERS=admin:admin:Admin,analyst:analyst:Analyst
~~~

Passwords and provider keys may be loaded from Docker secret files by using the corresponding _FILE variable. Never commit .env, runtime data, user stores, cookies, or secret files.

After first login, users should change their passwords. Passwords are stored as salted scrypt hashes in the persistent data store.

## Research Tools

The research layer can use structured football APIs, current official and news search, controlled page retrieval with SSRF protections, and read-only local knowledge files.

Every question is bounded by research time, tool call, provider quota, page count, concurrency, and model output limits.

## Health Check

The public health endpoint intentionally returns only non-sensitive status:

~~~json
{"ok":true,"version":"0.1.0"}
~~~

Provider URLs, model lists, key presence, quotas, cache state, and internal topology are not exposed.

## Development

~~~bash
npm run check
npm run compose:check
~~~

The test suite includes stream parsing, configuration aliases, Docker secret loading, history payload limits, and an isolated model gateway integration test.

## Deployment

See [docs/deployment.md](docs/deployment.md) for a generic reverse proxy example. Keep production domains, private networks, user files, and infrastructure overrides in a separate private deployment repository.

## Open Source Release

See [docs/open-source-release.md](docs/open-source-release.md). Do not make a production repository public directly when its Git history contains deployment-specific metadata.

## Security

Read [SECURITY.md](SECURITY.md) before reporting a vulnerability. Do not include credentials, cookies, private URLs, or user data in public issues.

## Assets

Asset provenance and redistribution terms are documented in [ASSETS.md](ASSETS.md).

## License

Code and project-created assets listed in ASSETS.md are licensed under the Apache License 2.0.
