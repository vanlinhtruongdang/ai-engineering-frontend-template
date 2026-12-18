#!/usr/bin/env bash
# Validates Docker Compose env_file resolution and .env.<env>.local override precedence.
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_DIR="$(mktemp -d)"
trap 'rm -rf -- "$TEST_DIR"' EXIT

cp "$ROOT_DIR"/docker-compose.{dev,staging,prod}.yml "$TEST_DIR/"
cp "$ROOT_DIR"/.env.{dev,staging,production} "$TEST_DIR/"
cd "$TEST_DIR"

# 1. Tracked defaults render without null values for each environment.
dev_cfg="$(docker compose -f docker-compose.dev.yml config)"
printf '%s\n' "$dev_cfg" | grep -q 'VITE_API_BASE_URL: http://localhost:1114'
printf '%s\n' "$dev_cfg" | grep -q 'VITE_ENVIRONMENT: development'

staging_cfg="$(docker compose -f docker-compose.staging.yml config)"
printf '%s\n' "$staging_cfg" | grep -q 'VITE_API_BASE_URL: https://api.staging.example.com'
printf '%s\n' "$staging_cfg" | grep -q 'VITE_ENVIRONMENT: staging'

prod_cfg="$(docker compose -f docker-compose.prod.yml config)"
printf '%s\n' "$prod_cfg" | grep -q 'VITE_API_BASE_URL: https://api.example.com'
printf '%s\n' "$prod_cfg" | grep -q 'VITE_ENVIRONMENT: production'

# 2. Optional .env.<env>.local overrides tracked defaults.
printf 'VITE_API_BASE_URL=https://override.staging.invalid\n' > .env.staging.local
staging_override="$(docker compose -f docker-compose.staging.yml config)"
printf '%s\n' "$staging_override" | grep -q 'VITE_API_BASE_URL: https://override.staging.invalid'

# 3. Explicit empty VITE_API_BASE_URL="" in .env.production.local stays empty for same-origin gateways.
printf 'VITE_API_BASE_URL=\n' > .env.production.local
prod_empty="$(docker compose -f docker-compose.prod.yml config)"
printf '%s\n' "$prod_empty" | grep -q 'VITE_API_BASE_URL: ""'

printf 'Compose configuration checks passed.\n'
