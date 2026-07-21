# database

The PostgreSQL database infrastructure for the Thrift personal expense tracker. This module provides the containerized database service and documents the schema contract that the backend ORM implements.

## Data model

### users
The account table for the single-user expense tracker. Stores authentication credentials and profile info.

- **id** (UUID, PK) — generated server-side, avoids enumerable IDs
- **email** (VARCHAR 255, UNIQUE) — login identifier; uniqueness prevents duplicate accounts
- **password_hash** (VARCHAR 255) — bcrypt output; never exposed via API
- **name** (VARCHAR 100) — display name with minimum 1-char constraint
- **created_at / updated_at** (TIMESTAMPTZ) — audit timestamps

### expenses
Individual spending records owned by a user. The category CHECK constraint avoids a join table for a small fixed set of values — simpler queries at the cost of a schema change if categories expand.

- **id** (UUID, PK)
- **user_id** (UUID, FK → users.id, CASCADE) — cascade chosen because this is a single-user app; deleting the user means deleting all their data
- **amount** (DECIMAL 10,2, > 0) — precision matches currency display needs
- **date** (DATE) — the day the expense occurred (not created_at)
- **description** (VARCHAR 500) — free text, min 1 char
- **category** (VARCHAR 20, CHECK IN) — Food, Transport, Utilities, Entertainment, Health, Other
- **created_at / updated_at** (TIMESTAMPTZ)

## API surface

This module has no HTTP API. It exposes a PostgreSQL connection on port 5432 within the Docker shared_network, accessible by service name `thrift-database`.

## Behaviour & flow

1. `docker compose up` starts PostgreSQL with empty database `thrift_db`
2. Backend connects using `DATABASE_URL` and runs ORM migrations to create tables
3. Backend seeds demo user on startup (bcrypt hash of password123)
4. All queries go through the backend's connection pool

## Integrations

- **Backend (thrift__backend)** — connects via `DATABASE_URL` over shared_network; owns schema creation and all data operations

## Tests

See [`docs/tests/database.md`](../tests/database.md) for the test report and its verification status.
