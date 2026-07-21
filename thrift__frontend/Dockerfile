# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:22.13.0-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY . .

ARG VITE_API_URL="https://thrift-backend-i04u.onrender.com"
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ── Stage 2: Serve with nginx ─────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

# Copy built static files (Vite outputs to build/ per vite.config.mjs)
COPY --from=builder /app/build /usr/share/nginx/html

# Copy custom nginx config with SPA routing + security headers
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Entrypoint writes VITE_API_URL into /env.js at container startup so the
# React bundle can read window.__THRIFT_API_URL__ at runtime (no rebuild needed)
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/entrypoint.sh"]
