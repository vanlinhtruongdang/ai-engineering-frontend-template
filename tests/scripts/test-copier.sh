#!/usr/bin/env bash
# Generates a project from the current commit and runs the checks that its first pull request would run.
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_DIR="$(mktemp -d)"
trap 'rm -rf -- "$TEST_DIR"' EXIT
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid
export GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid

git clone --quiet "$ROOT_DIR" "$TEST_DIR/template"
# Use a long valid project name (near the 50-char limit) to verify Biome line-length formatting holds.
uvx copier@9.19.1 copy --trust --defaults --quiet --vcs-ref HEAD \
  --data project_name="Enterprise AI Knowledge Operations Portal v2" \
  --data description='Answers "why" questions in the browser.' \
  --data github_owner=octocat \
  "$TEST_DIR/template" "$TEST_DIR/project"

# A file that the user keeps must survive.
mkdir "$TEST_DIR/existing"
echo "mine" > "$TEST_DIR/existing/CHANGELOG.md"
uvx copier@9.19.1 copy --trust --defaults --quiet --vcs-ref HEAD --skip CHANGELOG.md \
  --data project_name="Demo Portal" \
  --data github_owner=octocat \
  "$TEST_DIR/template" "$TEST_DIR/existing"
[[ "$(< "$TEST_DIR/existing/CHANGELOG.md")" == "mine" ]]

# A digit-leading project name must produce a valid default slug noninteractively.
uvx copier@9.19.1 copy --trust --defaults --quiet --vcs-ref HEAD \
  --data project_name="3D Portal" \
  --data github_owner=octocat \
  "$TEST_DIR/template" "$TEST_DIR/digit-project"
grep -q '"name": "app-3d-portal"' "$TEST_DIR/digit-project/package.json"

cd "$TEST_DIR/project"
if grep -rniE 'frontend.template|template-only|vanlinhtruongdang' . \
  --exclude=LICENSE --exclude=.copier-answers.yml --exclude=bun.lock; then
  echo "The generated project still names the template." >&2
  exit 1
fi

[[ "$(head -n 3 README.md)" == $'# Enterprise AI Knowledge Operations Portal v2\n\nAnswers "why" questions in the browser.' ]]
[[ ! -s CHANGELOG.md ]]
[[ ! -e copier.yml ]]

git init --quiet --initial-branch=main
git add --all
git commit --quiet --message "feat: create project from template"
bun install --frozen-lockfile
uvx pre-commit run --all-files
scripts/verify.sh
uvx --from commitizen cz bump --version-files-only --yes
grep -q '^## v0.1.0 ' CHANGELOG.md
# Re-verify after cz bump to guarantee version bumps never break tests or formatting.
scripts/verify.sh
