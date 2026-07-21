#!/bin/sh
# Write VITE_API_URL into /env.js so window.__THRIFT_API_URL__ is available
# to the React app at runtime without a Vite rebuild.

cat > /usr/share/nginx/html/env.js <<ENVEOF
window.__THRIFT_API_URL__ = '${VITE_API_URL:-}';
ENVEOF

echo "entrypoint: VITE_API_URL=[${VITE_API_URL:-<empty>}]"
exec nginx -g "daemon off;"
