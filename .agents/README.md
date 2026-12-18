# Contributor and agent guide

This directory holds the detailed engineering rules routed from [`AGENTS.md`](../AGENTS.md).

## Guide map

| Guide | Owns |
| --- | --- |
| [Frontend conventions](frontend-conventions.md) | React 19, TypeScript, TanStack Router/Query, Tailwind v4, shadcn/ui, API contracts, runtime config, Nginx container |
| [Testing guidelines](testing-guidelines.md) | Vitest, Testing Library, MSW, Playwright E2E lanes, coverage thresholds |
| [Performance guidelines](performance-guidelines.md) | Bundle budget, code splitting, React render hygiene, network caching |
| [Agent orchestration](agent-orchestration.md) | Triage levels, subagent roles, model selection, pull request review loop |
| [GitNexus guidelines](gitnexus-guidelines.md) | Index refresh, upstream impact analysis, staged change detection |
| [Evidence and scope](evidence-and-scope.md) | Proof boundaries, verification reporting, avoiding speculative claims |
| [Workflow checklist](workflow-checklist.md) | Step-by-step execution checklist |
| [Git conventions](git-conventions.md) | Branching (`dev` -> `main`), Conventional Commits, releases |
| [AI writing harness](ai-writing-harness.md) | Evidence-led technical writing and review notes |
| [Demo clips](demo-clips.md) | Recording browser demo clips for UI pull requests |
| [Diagram guidelines](diagram-guidelines.md) | Architecture diagrams and vendored Draw.io icon assets |

## Agent profiles

Reusable role profiles (`builder`, `reviewer`, `scout`) stay synchronized across `.agents/agents/`, `.claude/agents/`, `.codex/agents/`, and `.github/agents/`.

## How to use the rules

1. Identify the owning layer (`src/core/`, `src/lib/api/`, `src/features/`, `src/app/`, `src/components/`, `nginx/`).
2. Read only the guides matched by `AGENTS.md`, then inspect the concrete files and tests.
3. Keep one owner for each rule. Update a guide when its rule changes; keep `AGENTS.md` and this index focused on routing.
4. Treat a green lint or unit test run as proof only of what it exercised. Report the evidence and its boundary.
