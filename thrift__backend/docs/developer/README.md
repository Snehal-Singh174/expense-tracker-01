# Developer Documentation — Thrift Backend

## Overview

A personal expense tracker REST API built with Node.js/Express and TypeScript. Uses Sequelize ORM to connect to a PostgreSQL database. Provides JWT-based authentication, full CRUD for expenses scoped to the authenticated user, monthly summary aggregation, and CSV export.

## Architecture

- **Structure** — `src/config` (validated env config), `src/models` (Sequelize models + DB connection), `src/middleware` (auth, validation, error handler), `src/routes` (thin controllers), `src/seed` (startup data seeding), `src/utils` (helpers).
- **Data flow** — HTTP request → Express middleware (JSON parse, auth) → route handler → Sequelize model → PostgreSQL → camelCase-transformed JSON response.
- **Integrations** — PostgreSQL database (sibling service `thrift-database`). No external APIs.
- **Key decisions** — JWT over cookies (nginx wildcard CORS requires it); Sequelize for ORM (sync creates tables); Joi for input validation; global camelCase transform on all responses; centralized error handler.

## Features

| Feature | Summary | Doc | Tests |
|---|---|---|---|
| auth | JWT authentication: register, login, me, logout | [docs](./auth.md) | [report](../tests/auth.md) |
| expenses | Full CRUD for expenses, monthly summary, CSV export | [docs](./expenses.md) | [report](../tests/expenses.md) |
