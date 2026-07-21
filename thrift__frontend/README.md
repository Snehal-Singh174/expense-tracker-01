# Thrift — Personal Expense Tracker

A clean, minimal expense tracking application built with React. Track monthly spending by category, visualize breakdowns with charts, and export CSV reports.

## Quick Start

1. Install dependencies: `npm install`
2. Set up environment: copy `.env` and update `VITE_API_URL` if needed
3. Run: `npm run dev` (starts on port 4020)

## Environment

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |

## Scripts

| Command | Description |
|---|---|
| `npm start` | Start the dev server (port 4020) |
| `npm run build` | Production build |
| `npm run serve` | Preview production build |
| `npx vitest run` | Run the test suite |

## Features

- **Authentication** — Email/password login and signup with JWT tokens
- **Dashboard** — Monthly total, category chart (pie/bar), CSV export
- **Expenses** — Table view with add/edit modal and delete confirmation
- **Month Navigation** — Browse expenses by month with prev/next arrows
- **Responsive** — Sidebar collapses to hamburger menu on mobile

## Documentation

- [`docs/developer/README.md`](docs/developer/README.md) — Architecture overview and per-feature docs
- [`docs/tests/README.md`](docs/tests/README.md) — Test reports and verification status
