#!/bin/sh
# Generate /tmp/env-config.js at container startup so one image works across dev, staging, and production.
set -eu

json_escape() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr '\r\n' '  '
}

APP_NAME_VAL="${VITE_APP_NAME:-${APP_NAME:-Frontend Template}}"
APP_VERSION_VAL="${VITE_APP_VERSION:-${APP_VERSION:-0.1.0}}"
ENVIRONMENT_VAL="${VITE_ENVIRONMENT:-${ENVIRONMENT:-production}}"
# Preserve explicit empty VITE_API_BASE_URL="" or API_BASE_URL="" for same-origin gateway deployments.
if [ "${VITE_API_BASE_URL+x}" = "x" ]; then
  API_BASE_URL_VAL="$VITE_API_BASE_URL"
elif [ "${API_BASE_URL+x}" = "x" ]; then
  API_BASE_URL_VAL="$API_BASE_URL"
else
  API_BASE_URL_VAL="http://localhost:1114"
fi
API_PREFIX_VAL="${VITE_API_PREFIX:-${API_PREFIX:-/api/v1}}"
REQUEST_ID_HEADER_VAL="${VITE_REQUEST_ID_HEADER:-${REQUEST_ID_HEADER:-X-Request-ID}}"
LOG_LEVEL_VAL="${VITE_LOG_LEVEL:-${LOG_LEVEL:-warn}}"

cat <<EOF > /tmp/env-config.js
window.__APP_CONFIG__ = {
  APP_NAME: "$(json_escape "$APP_NAME_VAL")",
  APP_VERSION: "$(json_escape "$APP_VERSION_VAL")",
  ENVIRONMENT: "$(json_escape "$ENVIRONMENT_VAL")",
  API_BASE_URL: "$(json_escape "$API_BASE_URL_VAL")",
  API_PREFIX: "$(json_escape "$API_PREFIX_VAL")",
  REQUEST_ID_HEADER: "$(json_escape "$REQUEST_ID_HEADER_VAL")",
  LOG_LEVEL: "$(json_escape "$LOG_LEVEL_VAL")"
};
EOF
