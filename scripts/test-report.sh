#!/usr/bin/env bash
# Run the test suite with coverage and JUnit/HTML reports under reports/tests/.
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PROFILE="${1:-default}"
if (( $# > 0 )); then
  shift
fi

REPORT_DIR="${REPORT_DIR:-reports/tests}"
mkdir -p "$REPORT_DIR"

case "$PROFILE" in
  default)
    exec bun run vitest run \
      --coverage \
      --reporter=default \
      --reporter=junit \
      --outputFile.junit="$REPORT_DIR/junit.xml" \
      "$@"
    ;;
  unit)
    exec bun run vitest run tests/unit --coverage "$@"
    ;;
  component)
    exec bun run vitest run tests/component --coverage "$@"
    ;;
  *)
    echo "Usage: scripts/test-report.sh [default|unit|component] [vitest args...]" >&2
    exit 2
    ;;
esac
