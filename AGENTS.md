# AGENTS.md - football-ai-analysis

## Project

WorldCupMind AI：世界杯比赛预测问数 Web 产品。

## Rules

- Do not commit secrets. Keep `.env` local; use `.env.example` for placeholders.
- Keep business logic changes small and focused.
- Before changing runtime/deploy behavior, inspect current Docker Compose and running container state.
- Production-facing actions such as restart, deploy, public config changes, or domain/proxy changes require explicit confirmation.

## Common commands

```bash
npm run check
npm run compose:check
docker compose ps
curl -fsS http://127.0.0.1:8080/health
```

## Verification

- JS-only changes: `npm run check`.
- Compose/deploy config changes: `npm run compose:check`.
- Runtime confidence check: local `/health` endpoint.
