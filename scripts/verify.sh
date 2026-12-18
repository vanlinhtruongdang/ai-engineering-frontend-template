#!/usr/bin/env bash
# Default local quality gate for the frontend repository.
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

bun run lint
bun run typecheck
scripts/test-report.sh default
bun run build
