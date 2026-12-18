# Repository instructions for coding agents

These instructions apply to every file in this repository. `AGENTS.md` is the entry point; `.agents/` holds the detailed rules. Read the relevant guides before making a decision, including for documentation-only changes.

## Start every task

1. Read [`.agents/README.md`](.agents/README.md) and [`.agents/gitnexus-guidelines.md`](.agents/gitnexus-guidelines.md) completely.
2. Run `git status --short`. Record existing staged, unstaged, and untracked work; preserve anything outside the active task.
3. Read the task-specific guides below. Inspect the current source, configuration, contracts, tests, and scripts that support the task before editing.
4. State the change boundary and the smallest useful verification. If evidence conflicts, follow [`.agents/evidence-and-scope.md`](.agents/evidence-and-scope.md).
5. State the workflow and level from [agent orchestration](.agents/agent-orchestration.md). At L2–L3, propose the team and wait for the user's confirmation before starting any subagent or cross-provider task. Every pull request, at any level, except the promotion from `dev` to `main`, goes through the [pull request review loop](.agents/agent-orchestration.md#pull-request-review-loop), whose reviewers need no separate confirmation.

A subagent working from an orchestration brief skips steps 1 and 3. It reads only the guides and files the brief names, and it still follows the working rules below.

| Task | Read |
| --- | --- |
| Any repository work | [Contributor guide](.agents/README.md), [GitNexus rules](.agents/gitnexus-guidelines.md), [evidence and scope](.agents/evidence-and-scope.md), [working checklist](.agents/workflow-checklist.md) |
| Triage, multi-agent plans, model and effort choice, delegation across Claude Code, Codex, Antigravity and GitHub Copilot | [Agent orchestration](.agents/agent-orchestration.md) |
| React, TypeScript, TanStack Router/Query, Tailwind/shadcn/ui, API client, runtime config | [Frontend conventions](.agents/frontend-conventions.md) |
| Tests, MSW mocks, coverage, Playwright E2E | [Testing guidelines](.agents/testing-guidelines.md) |
| Bundle size, rendering, Web Vitals, network efficiency | [Performance guidelines](.agents/performance-guidelines.md) |
| Documentation, reviews, natural-language deliverables | [Evidence-led writing harness](.agents/ai-writing-harness.md) |
| Demo clips for a pull request (browser recordings) | [Demo clips](.agents/demo-clips.md) |
| Diagrams and Draw.io assets | [Diagram guidelines](.agents/diagram-guidelines.md) |
| Branches, staging, commits, or other Git operations | [Git conventions](.agents/git-conventions.md) |

## Working rules

- When the project has normative design or contract documents, read the owning specification, its verification cases and its diagram guide before coding. If the specification is silent, ambiguous or contradictory on a decision the code needs, ask instead of inventing. Never edit a specification only to make existing code pass.
- Locate the responsible layer before changing behavior. Keep configuration, logging, and RFC 9457 error parsing in `src/core/`, HTTP/API transport in `src/lib/api/`, feature screens in `src/features/`, app shell and routing in `src/app/`, and shared UI primitives in `src/components/`. Keep empty extension directories untouched until a concrete capability needs them.
- Check all callers and affected contracts before editing an exported function, hook, type, or component. Refresh GitNexus with `scripts/gitnexus-refresh.sh` when its index is stale, then run upstream impact analysis as described in the GitNexus guide. Never invoke plain `gitnexus analyze`.
- Match verification to the change. `scripts/verify.sh` is the default quality gate (Biome, TypeScript, Vitest coverage, Vite build). Run `scripts/test-suite.sh e2e` for browser E2E smoke checks and `tests/scripts/test-copier.sh` when changing template files. Report what was actually run and any remaining limitation.
- Before a commit, run `gitnexus detect_changes --repo frontend_template --scope staged`; after a commit, refresh the index. Stage only task files and use the Git conventions guide for commit boundaries. Commit messages and pull requests carry no AI agent attribution (trailers, footers, tool or model names).
- Never expose secrets or place backend credentials into frontend `.env.*` files, source, logs, fixtures, or documentation. Remember every `VITE_*` variable and `/env-config.js` field is public in the browser. Do not discard, format, stage, or rewrite unrelated work.
- Ask for explicit authorization before pushing, opening an external pull request, releasing, or modifying an external system. The only standing exception is the [pull request review loop](.agents/agent-orchestration.md#pull-request-review-loop): on a pull request the user asked to open or review, push review fixes, post the round comments, and merge it into `dev` once the loop is complete and the required checks pass, without asking again. Local reading, editing, verification, and staging do not require extra approval.
