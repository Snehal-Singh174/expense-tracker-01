# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:22.13.0-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY . .

# VITE_API_URL is intentionally empty so all /api/* requests go to the same
# origin. nginx (stage 2) then proxies them to the backend container.
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ── Stage 2: Serve with nginx ─────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

# Copy built static files
COPY --from=builder /app/build /usr/share/nginx/html

# Copy custom nginx config with SPA routing + security headers
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
