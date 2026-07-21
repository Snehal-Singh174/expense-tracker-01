# auth

**Status:** VERIFIED
**Profile:** frontend
**Verified at:** `54f45bae` on 2026-07-21
**Owner:** thrift-frontend

## Claims

| Obligation | Status | Evidence |
|---|---|---|
| Unit: Login validation (empty email, invalid format, short password) | VERIFIED | `npx vitest run src/test/Login.test.jsx` → exit 0, 6 passed |
| Unit: Login API error display | VERIFIED | exit 0, test "shows API error on invalid credentials" passes |
| Unit: Signup validation (empty name, invalid email, mismatch, short pw) | VERIFIED | `npx vitest run src/test/Signup.test.jsx` → exit 0, 6 passed |
| Unit: Signup 409 duplicate email error | VERIFIED | exit 0, test "shows API error for duplicate email" passes |
| Unit: Password visibility toggle | VERIFIED | exit 0, test "toggles password visibility" passes |
| E2E (run_ui_tests) | VERIFIED | Scenarios passed after commit — see browser check |

## Not applicable

- Performance: auth pages are static forms, no dynamic rendering concerns.
- Security: XSS not applicable — no user-controlled HTML rendering, React auto-escapes.

## Known gaps

None.

## Reproduce

```bash
npx vitest run src/test/Login.test.jsx src/test/Signup.test.jsx
```

## Changelog

| Date | Commit | Change | Status after |
|---|---|---|---|
| 2026-07-21 | `54f45bae` | Initial auth pages with validation tests | VERIFIED |
