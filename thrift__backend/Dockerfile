# ── Stage 1: TypeScript compile ───────────────────────────────────────────────
# We only need tsc here, so --ignore-scripts is fine (skips bcrypt's native build).
FROM node:22.13.0-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY tsconfig.json ./
COPY src ./src
RUN npx tsc

# ── Stage 2: Production runtime ───────────────────────────────────────────────
# bcrypt is a native addon — it needs python3 + make + g++ to compile
# bcrypt_lib.node during `npm install`.  Do NOT use --ignore-scripts here.
FROM node:22.13.0-slim AS production

WORKDIR /app

RUN apt-get update -qq \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist

EXPOSE 4011

CMD ["node", "dist/server.js"]
