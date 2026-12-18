# Frontend conventions

## Architecture layers

- `src/core/`: environment/runtime config (`config.ts`), RFC 9457 error model (`errors.ts`), and client logger (`logger.ts`). No React component imports.
- `src/lib/api/`: typed HTTP client (`client.ts`), endpoint modules (`system.ts`), and OpenAPI-generated types (`generated/`). Every response crossing the network boundary is validated with Zod or generated schema contracts.
- `src/app/`: root providers (`providers.tsx`), TanStack Router definition (`router.tsx`), and top-level `App.tsx`.
- `src/features/<feature>/`: cohesive feature screens, feature-local components, queries, and hooks. Prefer feature folders over flat global `components/` dumps.
- `src/components/`: shared app shell (`layout/`) and reusable UI primitives (`ui/`). Install shadcn/ui components into `src/components/ui/` via `bunx shadcn@latest add <component>` only when needed.
- `src/hooks/` and `src/stores/`: extension seams kept empty until shared cross-feature hooks or client state are actually required.

## TypeScript and Biome

- Keep `strict: true` and `noUncheckedIndexedAccess: true` enabled. Avoid `any`; use `unknown` at external boundaries and narrow with Zod.
- Use `@/*` path aliases for imports under `src/`.
- Format and lint exclusively with Biome (`bun run lint` / `bun run lint:fix`). Do not introduce ESLint or Prettier alongside Biome.

## Configuration and security

- All `VITE_*` variables and `/env-config.js` keys are public in the browser. Never place API keys, signing secrets, or database credentials in frontend env files.
- Always read runtime settings through `getConfig()` in `src/core/config.ts`, never raw `import.meta.env` scattered across components.
- Container deployments inject runtime values via `nginx/40-env-config.sh` into `/env-config.js` so the same image runs unchanged across `dev`, `staging`, and `production`.

## Backend contract (FastAPI template)

- Default backend URL in development is `http://localhost:1114` with prefix `/api/v1`.
- Attach `X-Request-ID` on outgoing requests via `apiRequest()`.
- Parse non-2xx responses with `parseApiError()` so RFC 9457 `application/problem+json` fields (`title`, `status`, `detail`, `request_id`, `errors`) surface consistently in UI error alerts.
- Pass React Query's `signal` (`AbortSignal`) to `apiRequest()` so cancelled queries abort in-flight network requests cleanly.

## Routing and styling

- Start with code-based TanStack Router routes in `src/app/router.tsx`. Switch to `@tanstack/router-plugin` file-based routing only when route count justifies code generation.
- Use Tailwind CSS v4 tokens in `src/styles/index.css` and merge conditional class names with `cn()` from `src/lib/utils.ts`.
- Keep interactive elements accessible: semantic HTML (`button`, `main`, `header`, `role="alert"`), keyboard focusability, and descriptive labels.
