#!/usr/bin/env bash
# Run a named test suite lane for the frontend repository.
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

SUITE="${1:-default}"
if (( $# > 0 )); then
  shift
fi

case "$SUITE" in
  default)
    exec bun run vitest run "$@"
    ;;
  unit)
    exec bun run vitest run tests/unit "$@"
    ;;
  component)
    exec bun run vitest run tests/component "$@"
    ;;
  e2e)
    exec bun run playwright test "$@"
    ;;
  all)
    bun run vitest run "$@"
    exec bun run playwright test
    ;;
  *)
    echo "Usage: scripts/test-suite.sh [default|unit|component|e2e|all] [runner args...]" >&2
    exit 2
    ;;
esac
