# Developer Documentation — Thrift Database

## Overview

Thrift Database is the PostgreSQL infrastructure layer for the Thrift personal expense tracker. It provides a containerized PostgreSQL 16.4 instance with health checks, persistent storage, and shared networking for cross-service communication.

## Architecture

- **Structure** — Single docker-compose service (`thrift-database`) with a named volume for data persistence. No application code; schema creation is delegated to the backend ORM.
- **Data flow** — Backend app → PostgreSQL connection over shared_network → Read/write to `thrift_db` database.
- **Integrations** — The backend (thrift__backend) connects via `DATABASE_URL` environment variable using the Docker service name as hostname.
- **Key decisions**
  - UUID primary keys instead of serial integers — prevents enumeration attacks and simplifies distributed ID generation
  - CHECK constraint for category (not a lookup table) — fixed small set of values, avoids unnecessary joins
  - ON DELETE CASCADE on expenses.user_id — single-user app, user deletion implies full data wipe
  - No init scripts — backend ORM is single source of truth for schema to prevent DDL/model drift

## Features

| Feature | Summary | Doc | Tests |
|---|---|---|---|
| database | PostgreSQL service with schema contracts for users and expenses | [docs](./database.md) | [report](../tests/database.md) |
