## v0.2.0 (2026-12-22)

### Breaking changes

- Drop support for Node.js 22; require Node.js `^24.11.0 || >=26.0.0` (`.node-version` updated to `26.15.1`, `@types/node` upgraded to `^26.0.0`).
- Move to TypeScript 7, Vite 8 and Vitest 5, with `@vitejs/plugin-react` 6. TypeScript 7 rejects `baseUrl`, so `tsconfig.json` and `tsconfig.app.json` no longer set it.

### Fix

- **docker**: move the runtime image from nginx 1.27 to 1.31 and install Alpine security updates during the build

### Dependencies

- Update Biome to 2.6.11 and lucide-react to 1.92.0.

## v0.1.0 (2026-12-18)

### Feat

- Initial minimal React 19 + Vite + TypeScript frontend template with Bun, Biome, TanStack Router & Query, Tailwind CSS v4 + shadcn/ui config, RFC 9457 API client, Vitest + Playwright E2E lanes, unprivileged Nginx runtime-config container, Copier scaffolding, CI/security/release workflows, and multi-provider coding-agent harness.
