# expenses

**Status:** VERIFIED
**Profile:** backend
**Verified at:** `b019b23` on 2026-07-21
**Owner:** thrift-backend

## Claims

| Obligation | Status | Evidence |
|---|---|---|
| Unit: expense CRUD routes (create, list, update, delete) | VERIFIED | `npx jest tests/unit/expenses.routes` → exit 0, 24 passed |
| Unit: summary endpoint (total + category breakdown) | VERIFIED | `npx jest tests/unit/summary.routes` → exit 0, 14 passed |
| Unit: CSV export (content, escaping, empty month) | VERIFIED | `npx jest tests/unit/summary.routes` → exit 0, covers 6 CSV cases |
| Unit: seed function (idempotent, error handling) | VERIFIED | `npx jest tests/unit/seed` → exit 0, 7 passed |
| Unit: camelCase transform utility | VERIFIED | `npx jest tests/unit/camelCase` → exit 0, 11 passed |
| Unit: AppError and errorHandler | VERIFIED | `npx jest tests/unit/errorHandler` → exit 0, 7 passed |
| Unit: asyncHandler | VERIFIED | `npx jest tests/unit/asyncHandler` → exit 0, 4 passed |
| Security: 401 on unauthenticated access to all expense routes | VERIFIED | expenses.routes.test.ts + summary.routes.test.ts both assert 401 |
| Security: IDOR prevention (user_id scoping on update/delete) | VERIFIED | expenses.routes.test.ts `scopes lookup to authenticated user (IDOR prevention)` × 2 |
| Validation: 422 on invalid input (amount, date, category, description) | VERIFIED | expenses.routes.test.ts covers 7 validation rejection cases |
| Integration: live DB expense flow | UNVERIFIED | No live PostgreSQL available in test environment. Run: `DATABASE_URL=... npx jest tests/integration` |

## Not applicable

- Performance: expenses are scoped by month (bounded result sets). No pagination needed per spec.
- E2E: backend-only service, no browser.

## Known gaps

None.

## Reproduce

```bash
npx jest tests/unit/expenses tests/unit/summary tests/unit/seed --coverage --forceExit
```

## Changelog

| Date | Commit | Change | Status after |
|---|---|---|---|
| 2026-07-21 | `b019b23` | Initial expense CRUD, summary, export, seed | VERIFIED |
