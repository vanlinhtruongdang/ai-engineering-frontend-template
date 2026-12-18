# Architecture

## Design goals

This template provides a compact, production-oriented SPA foundation designed to pair with separate backend (FastAPI) and infrastructure (Docker Compose) repositories:

- Keep runtime config, error handling, API transport, routing, and UI features cleanly separated.
- Build once and run the same container image across `dev`, `staging`, and `production` via runtime `/env-config.js` injection.
- Match the FastAPI template's HTTP contract (`/api/v1/health`, `/api/v1/`, `X-Request-ID`, and RFC 9457 `application/problem+json`).
- Keep extension seams explicit (`src/components/ui/`, `src/hooks/`, `src/stores/`, `src/lib/api/generated/`) instead of shipping unused abstractions.

## Core layout

```text
src/
  main.tsx                    Entry point and startup config validation
  app/
    App.tsx                   Top-level component
    providers.tsx             ErrorBoundary and TanStack Query provider
    router.tsx                TanStack Router definition and 404 fallback
  core/
    config.ts                 Zod-validated runtime + Vite env configuration
    errors.ts                 RFC 9457 ProblemDetails parser and ApiProblemError
    logger.ts                 Level-gated client logger
  lib/
    utils.ts                  Tailwind class merge helper (cn) for shadcn/ui
    api/
      client.ts               Typed fetch wrapper (X-Request-ID, AbortSignal, ProblemDetails)
      system.ts               Baseline FastAPI /api/v1/health and /api/v1/ queries
      generated/              OpenAPI-generated TypeScript types seam
  features/
    system-status/            Minimal baseline screen verifying backend connectivity
  components/
    layout/                   AppShell and ErrorBoundary
    ui/                       shadcn/ui component extension seam
  hooks/                      Cross-feature hooks extension seam
  stores/                     Client state extension seam
  styles/
    index.css                 Tailwind CSS v4 and shadcn/ui CSS tokens
nginx/
  security-headers.conf       Shared security headers included in every location
  default.conf.template       Unprivileged Nginx SPA server, security headers, /health
  40-env-config.sh            Startup entrypoint script generating /tmp/env-config.js
tests/
  unit/                       Pure config, error, and HTTP client tests
  component/                  Testing Library + MSW component and router tests
  e2e/                        Playwright browser smoke tests
  scripts/                    Copier and skills installer regression tests
```

## Runtime configuration

`index.html` loads `/env-config.js` before the application bundle.

- **Local Vite dev**: `public/env-config.js` sets an empty `window.__APP_CONFIG__`, so `src/core/config.ts` falls back to `VITE_*` variables from `.env.dev` (or `.env.dev.local`).
- **Docker container**: `nginx/40-env-config.sh` runs on container boot and writes the container's `VITE_*` environment variables to `/tmp/env-config.js`, served at `/env-config.js` with `Cache-Control: no-store`.

All frontend environment values are public in the browser. Never put private API keys or credentials in `.env.*`.

## Error contract (RFC 9457)

Failed REST responses from the FastAPI template return `application/problem+json`:

```json
{
  "type": "about:blank",
  "title": "Service Unavailable",
  "status": 503,
  "detail": "Database dependency is not ready.",
  "request_id": "0f0c5a2e-6f0e-4a53-9a43-6d5c9d2f7c11"
}
```

`src/core/errors.ts` validates this structure with Zod and raises `ApiProblemError`, exposing `status`, `problem`, and `requestId` so UI alerts display actionable correlation IDs matching backend logs.

## Port and network boundaries

- Vite dev server: `5173` (avoids port `3000`, which the infrastructure template reserves for Langfuse).
- Container Nginx listener: `8080` (non-root `nginxinc/nginx-unprivileged`), mapped to `127.0.0.1:1115` by default in Compose files.
- To place the frontend container on the shared infrastructure bridge network, attach `external: true` with `name: ${INFRA_NETWORK_NAME}` in your project Compose file.

## Testing model

- **Default lane (`scripts/test-report.sh default`)**: Vitest (`happy-dom`) + Testing Library + MSW. Runs offline without backend or infrastructure and enforces coverage thresholds.
- **E2E lane (`scripts/test-suite.sh e2e`)**: Playwright Chromium against the built `dist/` preview server (mocked API by default, or live stack via `E2E_BASE_URL`).
