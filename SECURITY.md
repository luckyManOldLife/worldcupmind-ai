# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| 0.2.x | Yes |
| 0.1.x | Security fixes only |
| Earlier | No |

Security fixes are applied to the latest release and the default branch.

## Reporting A Vulnerability

Use GitHub's private security advisory feature. Do not open a public issue for vulnerabilities that may expose credentials, user data, authentication bypasses, SSRF paths, or infrastructure details.

Include a concise impact description, reproduction steps using the built-in demo or other non-production data, the affected version or commit, and a suggested mitigation when known.

Do not include API keys, passwords, cookies, private model endpoints, production domains, or copied user history.

## Deployment Responsibilities

Operators must:

- Keep environment files, secret files, user stores, and private Compose overrides outside source control.
- Use HTTPS at the reverse proxy and avoid publishing the application port directly.
- Replace demo credentials before any network-accessible deployment.
- Rotate credentials after suspected disclosure.
- Configure provider quotas and resource limits.
- Back up and test restoration of the persistent data volume.
- Keep the runtime and container image updated.

The built-in demo is for localhost evaluation only and does not provide production-grade credentials or live data.
