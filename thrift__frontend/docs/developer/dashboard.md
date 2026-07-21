# Dashboard

Monthly spending summary with category chart and CSV export.

## Data model

None locally — all data fetched from the summary endpoint per month.

## API surface

- `GET /api/expenses/summary?month=YYYY-MM` — total + per-category breakdown
- `GET /api/expenses/export?month=YYYY-MM` — CSV file download

## Behaviour & flow

1. On mount, fetches summary for current month
2. Month navigation (prev/next) triggers new fetch
3. Chart toggles between Pie and Bar views
4. Export CSV button triggers file download via blob URL
5. Empty state shown when `totalSpent === 0`
6. Error state with retry button on API failure

## Integrations

Backend API for summary and export endpoints. Recharts for data visualization.

## Tests

See [`docs/tests/dashboard.md`](../tests/dashboard.md) for the test report and its verification status.
