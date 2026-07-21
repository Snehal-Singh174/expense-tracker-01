# Thrift – Backend

Personal expense tracker REST API built with Node.js, Express, and TypeScript.

## Quick start

1. Install dependencies: `npm install`
2. Copy environment variables: see `.env` for required vars
3. Build: `npx tsc`
4. Run: `node dist/server.js`

## Environment

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWT tokens (min 32 chars) |
| `PORT` | Server port (default: 4011) |
| `NODE_ENV` | Environment (development/test/production) |

## Demo Credentials

| Email | Password |
|---|---|
| demo@thrift.app | password123 |

## Scripts

| Command | Description |
|---|---|
| `npm run build` | Type-check the project |
| `npm test` | Run the test suite with coverage |
| `npm start` | Start the compiled server |

## Documentation

- [`docs/developer/README.md`](docs/developer/README.md) — architecture overview and per-feature docs
- [`docs/tests/README.md`](docs/tests/README.md) — test reports and verification status
