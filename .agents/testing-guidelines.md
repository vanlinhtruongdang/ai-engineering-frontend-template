# Testing guidelines

## Test lanes

| Lane | Command | Location | Needs network / backend |
| --- | --- | --- | --- |
| Default (unit + component) | `scripts/test-suite.sh default` | `tests/unit/`, `tests/component/` | No (MSW intercepts HTTP) |
| Default with coverage & JUnit | `scripts/test-report.sh default` | `tests/unit/`, `tests/component/` | No |
| Unit only | `scripts/test-suite.sh unit` | `tests/unit/` | No |
| Component only | `scripts/test-suite.sh component` | `tests/component/` | No |
| Browser E2E smoke | `scripts/test-suite.sh e2e` | `tests/e2e/` | Built `dist/` served by `vite preview`; API routes mocked unless `E2E_BASE_URL` targets a live stack |
| Copier template regression | `tests/scripts/test-copier.sh` | `tests/scripts/` | No (local git + `uvx copier`) |
| Skills installer regression | `tests/scripts/test-install-skills.sh` | `tests/scripts/` | No (uses fixture `bunx`) |

## Rules

- Run Vitest on the standard Node runtime (`bun run vitest run`, not `bun test` or `bun --bun vitest`) so Happy DOM, MSW, and V8 coverage behave consistently.
- Mock HTTP boundaries with MSW (`msw/node`) in unit/component tests and `page.route()` in offline Playwright smoke tests. Never make real network requests in the default lane.
- Test behavior from the user's perspective with Testing Library queries (`getByRole`, `findByText`), not internal React state or implementation details.
- Reset `window.__APP_CONFIG__` and `resetConfigCache()` between tests (handled automatically in `tests/setup.ts`).
- Maintain the coverage thresholds in `vitest.config.ts` (80% lines/statements/functions, 75% branches). Do not lower thresholds to hide untested code.
- Before running Playwright E2E on a fresh machine, install the Chromium browser binary once with `bunx playwright install chromium`.
