# Frontend Template

A compact, typed React + Vite + TypeScript foundation for AI engineering teams building web interfaces alongside separate FastAPI backend and Docker Compose infrastructure repositories. It provides runtime environment injection, RFC 9457 error handling, TanStack Router & Query, Tailwind CSS v4 with shadcn/ui configuration, local unit/component/E2E tests, quality gates, and an unprivileged Nginx container.

<!-- template-only:start -->
## Create a project

```bash
uvx copier copy --trust gh:vanlinhtruongdang/ai-engineering-frontend-template my-frontend
```

[Copier](https://copier.readthedocs.io/) asks for the project name, slug, description, author, and GitHub owner, updates project metadata and resets version to `0.0.0` with an empty changelog via [`scripts/copier_setup.py`](scripts/copier_setup.py), then refreshes `bun.lock`. Follow the [repository setup guide](docs/repository-setup.md) afterward.

The rest of this page describes the repository and stays in the generated project.
<!-- template-only:end -->

## Start locally

Use Bun 1.3+ and Node.js (`^22.18.0 || >=24.11.0`). Review [`.env.dev`](.env.dev) before starting; never place backend secrets or private keys in frontend env files.

```bash
bun install --frozen-lockfile
bun run dev
```

The dev server listens on `http://localhost:5173` (port `3000` is intentionally avoided because the companion infrastructure template assigns it to Langfuse). The baseline page checks `/api/v1/health` and `/api/v1/` against the FastAPI backend at `http://localhost:1114`.

Run the default local quality gate:

```bash
scripts/verify.sh
```

`scripts/verify.sh` runs Biome formatting/lint checks, TypeScript strict type checking, Vitest unit/component tests with coverage thresholds, and the Vite production build.

Run browser E2E smoke checks (install Chromium once with `bunx playwright install chromium`):

```bash
bun run build
scripts/test-suite.sh e2e
```

## What is included

| Area | Current implementation |
| --- | --- |
| UI & Routing | React 19, Vite, TypeScript strict, TanStack Router, TanStack Query, Tailwind CSS v4, `shadcn/ui` ready (`components.json` + `cn()` helper) |
| API & Errors | Typed `fetch` client with `X-Request-ID`, `AbortSignal`, Zod validation, RFC 9457 `ProblemDetails` parser matching FastAPI, `bun run api:types` OpenAPI generator |
| Configuration | Runtime `window.__APP_CONFIG__` (container `/env-config.js`) with build-time `VITE_*` fallback validated at boot via Zod |
| Container | Multi-stage `oven/bun` builder -> `nginxinc/nginx-unprivileged` runtime serving SPA fallback, `/health`, and runtime `/env-config.js` on port `8080` (host `1115`) |
| Quality & Tests | Biome, `tsc -b --noEmit`, Vitest + Testing Library + MSW, Playwright E2E smoke lane, pre-commit hooks, GitNexus guidance |
| Delivery | Locked `bun.lock`, `dev`/`staging`/`production` env templates and Compose files, CI (`quality` + `container`), weekly security scan, changelog releases |

## Connect to Backend and Infra

- **FastAPI Backend**: defaults to `VITE_API_BASE_URL=http://localhost:1114` and `VITE_API_PREFIX=/api/v1`. Ensure the backend sets `CORS_ALLOW_ORIGINS` (and `CORS_EXPOSE_HEADERS=X-Request-ID` if exposing server-generated request IDs) for your frontend origin.
- **Container deployment**: `docker compose --env-file .env.dev -f docker-compose.dev.yml up --build` exposes the Nginx container on `http://127.0.0.1:1115`. Changing `VITE_*` variables at `docker run` time updates `/env-config.js` without rebuilding the image.
- **Optional UI components**: add shadcn/ui primitives on demand with `bunx shadcn@latest add button`.

See [docs/architecture.md](docs/architecture.md) for layering, error handling, runtime config, and extension seams.

## Tooling for contributors

| Tool | Role in this repository | Required for |
| --- | --- | --- |
| Bun (`1.3.14`) | Package manager, `bun.lock`, task runner, audit, Docker builder | Local dev, builds, and CI |
| Node.js (`^22.18.0 \|\| >=24.11.0`) | Runs Vitest, Playwright, and GitNexus CLI | Tests, E2E, and GitNexus |
| Biome | Formatter and linter | Frontend changes and CI |
| TypeScript (`tsc`) | Static type checker | Frontend changes and CI |
| Vitest, Testing Library, MSW | Unit/component tests and V8 coverage | Default test lane and CI |
| Playwright | Browser E2E smoke checks and PR demo recordings | E2E lane and optional demo clips |
| `uv` (`uvx`) | Runs `pre-commit`, `commitizen`, and Copier checks without polluting `package.json` | Git hooks, releases, and CI |
| GitNexus CLI | Dependency/impact index; repository alias `frontend_template` | Contributors and coding agents under [AGENTS.md](AGENTS.md) |

To contribute, install the Git hooks as described in [CONTRIBUTING.md](CONTRIBUTING.md). To initialize a new project repository and configure branch rulesets, follow [docs/repository-setup.md](docs/repository-setup.md).
