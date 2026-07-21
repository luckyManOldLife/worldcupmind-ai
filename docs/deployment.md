# Deployment

This document intentionally uses example domains and generic infrastructure names.

## Docker Compose

~~~bash
cp .env.example .env
docker compose up -d --build
curl -fsS http://127.0.0.1:8080/health
~~~

Keep production overrides in a separate private repository.

## Nginx Example

~~~nginx
server {
    listen 443 ssl http2;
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

Do not commit certificate files, private keys, real domains, origin addresses, or access-control configuration.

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

The private repository may reference a tagged public image instead of building production directly from source.
