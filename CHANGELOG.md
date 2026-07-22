# Changelog

All notable changes will be documented in this file.

## Unreleased

## 0.2.0 - 2026-07-22

### Added

- Zero-key localhost demo with deterministic research events and streaming answers
- Bilingual README, screenshots, architecture, API, configuration, and roadmap documentation
- Repository-wide style checks and demo integration tests
- Multi-platform GitHub Container Registry publishing workflow
- Structured bug and feature request templates

### Changed

- Hardened the container with a non-root user, read-only root filesystem, dropped capabilities, health checks, and resource limits
- Added configurable server binding and session expiration
- Added graceful SIGTERM and SIGINT shutdown handling

## 0.1.0 - 2026-07-21

### Added

- OpenAI Responses API-compatible model gateway configuration
- Docker secret file support
- Generic bootstrap user configuration
- Open-source governance and security documentation
- CI, CodeQL, dependency update, and secret scanning configuration

### Security

- Reduced the public health endpoint to non-sensitive status
- Removed production-specific user and infrastructure identifiers from tracked configuration
