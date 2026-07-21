# Developer Documentation — Thrift Frontend

## Overview

Thrift is a personal expense tracker frontend built with React 18, Vite, Tailwind CSS, and Recharts. It communicates with a Node/Express backend via REST API using JWT authentication stored in localStorage.

## Architecture

- **Structure** — `src/pages/` for route pages, `src/components/` for shared UI, `src/context/` for React Context providers, `src/lib/` for utilities, `src/test/` for unit tests.
- **Data flow** — User action → component state → `apiFetch()` call → API response → update component state → re-render. Auth state is global via `AuthContext`.
- **Integrations** — Backend API at `VITE_API_URL` (Thrift Backend), Recharts for data visualization.
- **Key decisions** — JWT in localStorage (not cookies, to avoid CORS credential issues); React Context over Redux (app is simple); Recharts for charts (included in template); form validation inline (no external form library for auth pages).

## Features

| Feature | Summary | Doc | Tests |
|---|---|---|---|
| auth | Login, signup, logout, session persistence | [docs](./auth.md) | [report](../tests/auth.md) |
| dashboard | Monthly summary, category chart, CSV export | [docs](./dashboard.md) | [report](../tests/dashboard.md) |
| expenses | CRUD table, add/edit modal, delete confirmation | [docs](./expenses.md) | [report](../tests/expenses.md) |
