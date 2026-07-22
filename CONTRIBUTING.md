# Contributing

## Start With The Demo

~~~bash
git clone https://github.com/luckyManOldLife/worldcupmind-ai.git
cd worldcupmind-ai
npm run demo
~~~

Open <http://127.0.0.1:8080> and use the documented demo account. The demo never needs production credentials.

## Development Checks

~~~bash
npm run check
npm run compose:check
docker compose -f docker-compose.yml -f docker-compose.demo.yml config --quiet
npm run release:check
~~~

Read [docs/architecture.md](docs/architecture.md) before changing research orchestration, authentication, persistence, or provider behavior.

## Pull Requests

- Keep changes focused and add tests for behavior changes.
- Explain user-visible behavior and operational tradeoffs.
- Do not commit production domains, user lists, Docker network names, logs, cookies, model credentials, or provider keys.
- Update configuration and API documentation when contracts change.
- Confirm assets have documented redistribution rights.
- Preserve the zero-key demo and the no-public-registration policy unless a proposal is accepted first.

## Issue Selection

Good first contributions include documentation fixes, provider normalization tests, accessibility improvements, and isolated UI bugs. Architecture changes should begin with an issue describing boundaries and migration impact.

## Security Changes

Report exploitable findings privately as described in [SECURITY.md](SECURITY.md). Do not test systems you do not own.
