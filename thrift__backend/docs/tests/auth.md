# auth

**Status:** VERIFIED
**Profile:** backend
**Verified at:** `b019b23` on 2026-07-21
**Owner:** thrift-backend

## Claims

| Obligation | Status | Evidence |
|---|---|---|
| Unit: auth middleware (token verification, expiry, wrong secret, missing userId) | VERIFIED | `npx jest tests/unit/auth.middleware` → exit 0, 9 passed |
| Unit: auth routes (register, login, me, logout) | VERIFIED | `npx jest tests/unit/auth.routes` → exit 0, 21 passed |
| Unit: validation middleware | VERIFIED | `npx jest tests/unit/validate` → exit 0, 10 passed |
| Security: 401 on missing/invalid/expired token | VERIFIED | Covered in auth.middleware.test.ts, 5 cases |
| Security: 401 on wrong secret | VERIFIED | auth.middleware.test.ts `throws INVALID_TOKEN for token signed with wrong secret` |
| Security: password never in response | VERIFIED | auth.routes.test.ts asserts no password/passwordHash/password_hash in response |
| Security: password hashed before storage | VERIFIED | auth.routes.test.ts `hashes the password before storing` |
| Security: same error for wrong email/password (no enumeration) | VERIFIED | auth.routes.test.ts `does not reveal whether email exists` |
| Integration: live DB auth flow | UNVERIFIED | No live PostgreSQL available in test environment. Run: `DATABASE_URL=... npx jest tests/integration` |

## Not applicable

- Performance: auth endpoints are simple lookups — no pagination, no unbounded queries.
- E2E: backend-only service, no browser.

## Known gaps

- Token revocation: JWT is stateless. Deactivated users are checked on /me but tokens remain valid until expiry for other endpoints.

## Reproduce

```bash
npx jest tests/unit/auth --coverage --forceExit
```

## Changelog

| Date | Commit | Change | Status after |
|---|---|---|---|
| 2026-07-21 | `b019b23` | Initial auth system with JWT | VERIFIED |
