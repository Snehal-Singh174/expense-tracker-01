#!/bin/sh
# Inject runtime environment variables into the SPA before nginx starts.
# Render sets VITE_API_URL via fromService at container startup.

ENV_FILE=/usr/share/nginx/html/env.js

API_URL="${VITE_API_URL:-}"

if [ -n "$API_URL" ]; then
  # Add https:// if no scheme
  case "$API_URL" in
    http://*|https://*) : ;;
    *) API_URL="https://${API_URL}" ;;
  esac

  # Render's fromService property:host sometimes omits .onrender.com — fix it
  case "$API_URL" in
    *.onrender.com*|*.com*|*.io*|*.dev*|*.app*) : ;;   # has a TLD, fine
    *) API_URL="${API_URL}.onrender.com" ;;              # missing TLD, append it
  esac

  # Strip trailing slash
  API_URL="${API_URL%/}"
fi

cat > "$ENV_FILE" <<ENVEOF
window.__THRIFT_API_URL__ = '${API_URL}';
ENVEOF

echo "entrypoint: raw VITE_API_URL=[${VITE_API_URL:-<empty>}]"
echo "entrypoint: resolved API_URL=[${API_URL:-<empty>}]"

exec nginx -g "daemon off;"
