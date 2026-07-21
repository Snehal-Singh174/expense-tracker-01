#!/bin/sh
# Inject runtime environment variables into the SPA before nginx starts.
# Render (and any Docker runtime) sets VITE_API_URL as an env var.
# This script writes it into /env.js so the built JS bundle can read it
# via window.__THRIFT_API_URL__ without needing a Vite rebuild.

ENV_FILE=/usr/share/nginx/html/env.js

cat > "$ENV_FILE" <<EOF
window.__THRIFT_API_URL__ = '${VITE_API_URL:-}';
EOF

echo "entrypoint: VITE_API_URL=${VITE_API_URL:-<empty>}"

exec nginx -g "daemon off;"
