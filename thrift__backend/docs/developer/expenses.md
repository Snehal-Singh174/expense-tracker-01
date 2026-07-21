# Expenses

Full CRUD for expense records, monthly summary aggregation, and CSV export.

## Data model

**Table: expenses**
- `id` (UUID, PK)
- `user_id` (UUID, FK → users.id, ON DELETE CASCADE)
- `amount` (DECIMAL 10,2, > 0)
- `date` (DATE)
- `description` (VARCHAR 500, min 1 char)
- `category` (VARCHAR 20, enum: Food, Transport, Utilities, Entertainment, Health, Other)
- `created_at`, `updated_at` (TIMESTAMPTZ)

## API surface

| Method | Path | Purpose |
|---|---|---|
| GET | /api/expenses?month=YYYY-MM | List expenses for a month |
| POST | /api/expenses | Create a new expense |
| PUT | /api/expenses/:id | Update an expense |
| DELETE | /api/expenses/:id | Delete an expense |
| GET | /api/expenses/summary?month=YYYY-MM | Monthly total + category breakdown |
| GET | /api/expenses/export?month=YYYY-MM | Download CSV of expenses |

## Behaviour & flow

1. **List**: requires `month` query param → filters by user_id + date range → returns sorted array (newest first) with camelCase keys.
2. **Create**: validates body (amount > 0, valid date, description 1-500 chars, valid category) → creates with user_id from JWT → returns 201.
3. **Update**: finds expense by ID AND user_id (IDOR prevention) → updates provided fields → returns updated expense.
4. **Delete**: finds expense by ID AND user_id → destroys → returns 204.
5. **Summary**: aggregates expenses by category (SQL SUM/GROUP BY) → calculates percentages → sorts by amount descending.
6. **Export**: fetches all expenses for month → builds CSV with header row → returns as downloadable file.

All endpoints are scoped to the authenticated user — one user cannot access another's expenses.

## Integrations

None — all data comes from the local PostgreSQL database.

## Tests

See [`docs/tests/expenses.md`](../tests/expenses.md) for the test report and its verification status.
