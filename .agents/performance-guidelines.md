# Performance guidelines

Measure before optimizing. Treat perceived latency and bundle size as engineering budgets, not afterthoughts.

## Practical guardrails

- **Bundle hygiene**: inspect `vite build` output when adding a dependency. Lazy-load heavy routes or rich editors/charts with dynamic `import()` once a feature justifies splitting.
- **Data fetching**: tune TanStack Query `staleTime` and `gcTime` per resource instead of refetching static metadata on every focus event; always forward `AbortSignal` to cancel stale requests.
- **Asset caching**: Nginx serves hashed `/assets/*` with `immutable` 1-year caching and `index.html` / `/env-config.js` with `no-cache` / `no-store`. Do not disable asset hashing.
- **Rendering**: avoid unnecessary top-level context churn. Colocate state inside the owning feature before lifting it to `src/stores/`.
- **Streaming AI UIs**: when adding token streaming (SSE/WebSocket), batch high-frequency chunk updates or isolate streaming message state from the outer message list to prevent full-tree re-renders per token.
