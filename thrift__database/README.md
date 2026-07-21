# Thrift — Database

PostgreSQL database infrastructure for the Thrift personal expense tracker.

## Quick start

1. Ensure Docker is installed
2. Copy `.env` values (or use defaults for local dev)
3. Run: `docker compose up -d`
4. Database is accessible at `postgresql://thrift_user:thrift_pass@localhost:5432/thrift_db`

## Environment

| Variable | Description |
|---|---|
| `POSTGRES_USER` | Database user name |
| `POSTGRES_PASSWORD` | Database user password |
| `POSTGRES_DB` | Database name |
| `DATABASE_URL` | Full connection string for backend services |

## Services

| Service | Image | Port | Purpose |
|---|---|---|---|
| thrift-database | postgres:16.4-alpine | 5432 | Primary data store |

## Health Check

The service includes a health check using `pg_isready`. Other services can depend on it via `depends_on` with `condition: service_healthy`.

## Schema

Schema is created and managed by the backend ORM (not by this service). See `code-gen/shared/db-schema/` for the documented schema contract.

## Documentation

- [`docs/developer/README.md`](docs/developer/README.md) — architecture overview and per-feature docs
- [`docs/tests/README.md`](docs/tests/README.md) — test reports and verification status
