# Security Policy

## Supported Versions

Security fixes are applied to the latest release and the default branch.

## Reporting A Vulnerability

Use GitHub's private security advisory feature. Do not open a public issue for vulnerabilities that may expose credentials, user data, authentication bypasses, SSRF paths, or infrastructure details.

Include a concise impact description, reproduction steps using non-production test data, the affected version or commit, and a suggested mitigation when known.

Do not include API keys, passwords, cookies, private model endpoints, production domains, or copied user history.

## Deployment Responsibilities

Operators must keep environment files, secret files, user stores, and private Compose overrides outside source control; use HTTPS at the reverse proxy; rotate credentials after suspected disclosure; configure provider quotas; and keep the runtime updated.
