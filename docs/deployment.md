# Deployment

This document intentionally uses example domains and generic infrastructure names.

## Build From Source

~~~bash
cp .env.example .env
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:8080/health
~~~

The container runs as the Node.js user with a read-only root filesystem, dropped Linux capabilities, a writable data volume, a temporary `/tmp`, health checks, process limits, and configurable CPU and memory limits.

## Use A Released Image

Replace the Compose `build` entry in a private deployment overlay:

~~~yaml
services:
  football-ai-analysis:
    image: ghcr.io/luckymanoldlife/worldcupmind-ai:0.2.0
    build: null
~~~

Pin a version tag and review release notes before upgrades.

## Nginx Example

~~~nginx
server {
    listen 443 ssl;
    http2 on;
    server_name football.example.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
        proxy_read_timeout 180s;
    }
}
~~~

Use HTTPS, retain request-rate controls, and do not expose the application port publicly.

## Secrets

Prefer Docker secret files for model and provider credentials:

~~~text
MODEL_API_KEY_FILE=/run/secrets/model_api_key
BOOTSTRAP_PASSWORD_FILE=/run/secrets/bootstrap_password
~~~

Never bake secrets into images or place them in Compose files committed to source control.

## Backups

Back up the named data volume before upgrades. The default store is `/app/data/store.json`. Test restoration using a separate non-production volume.

## Private Deployment Repository

Recommended contents:

~~~text
worldcupmind-deploy/
├── .env
├── docker-compose.private.yml
├── nginx/
├── secrets/
└── backup/
~~~

Keep real domains, private networks, certificate details, origin addresses, access-control rules, and user data in that private repository.
