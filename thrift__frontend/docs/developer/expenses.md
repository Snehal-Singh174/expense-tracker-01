# Expenses

CRUD interface for managing individual expense entries.

## Data model

Expense object from API: `{ id, amount, date, description, category, createdAt, updatedAt }`.
Categories: Food, Transport, Utilities, Entertainment, Health, Other.

## API surface

- `GET /api/expenses?month=YYYY-MM` — list expenses for a month
- `POST /api/expenses` — create new expense
- `PUT /api/expenses/:id` — update expense
- `DELETE /api/expenses/:id` — delete expense

## Behaviour & flow

1. Fetches expenses for selected month on mount/month change
2. Table displays sorted by date descending
3. "Add Expense" opens modal with empty form (date defaults to today)
4. Edit button opens modal pre-filled with expense data
5. Delete button shows confirmation dialog before API call
6. Form validates: amount > 0, description required (1–500 chars), category required
7. On successful save/delete, list updates without full refetch

## Integrations

Backend API for all CRUD operations.

## Tests

See [`docs/tests/expenses.md`](../tests/expenses.md) for the test report and its verification status.
