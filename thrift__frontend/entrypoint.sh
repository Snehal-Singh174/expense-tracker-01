#!/bin/sh
# Inject runtime environment variables into the SPA before nginx starts.
# Render sets VITE_API_URL via fromService at container startup.
# This script writes it into /env.js so window.__THRIFT_API_URL__ is available.

ENV_FILE=/usr/share/nginx/html/env.js

# Normalise: add https:// if no scheme present
API_URL="${VITE_API_URL:-}"
if [ -n "$API_URL" ]; then
  case "$API_URL" in
    http://*|https://*) : ;;   # already has scheme, leave it
    *) API_URL="https://${API_URL}" ;;
  esac
  # strip trailing slash
  API_URL="${API_URL%/}"
fi

cat > "$ENV_FILE" <<ENVEOF
window.__THRIFT_API_URL__ = '${API_URL}';
ENVEOF

echo "entrypoint: VITE_API_URL raw=${VITE_API_URL:-<empty>}"
echo "entrypoint: API_URL resolved=${API_URL:-<empty>}"

exec nginx -g "daemon off;"
