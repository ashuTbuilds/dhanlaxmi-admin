# Changelog

All notable changes to Dhanlaxmi Admin are documented in this file.

## [0.1.0] - 2026-12-02
### Added
- Initial repository scaffold (`main` branch, `.nvmrc` Node 24 LTS, `.gitignore`, security headers, `noindex`).
- Next.js 16 + React 19 + Tailwind CSS v4 emerald design system (light + dark, tabular numerals).
- Shared database contract (`docs/CONTRACT.md`) and `npm run sync-types` schema type generator.
- `/api/version` (single-source-of-truth commit stamp) and `/api/health`.
- Super Admin `(admin)` route group: `/admin/login`, `/admin/mfa` (TOTP AAL2), and `/admin` empty dashboard shell with real empty states.
