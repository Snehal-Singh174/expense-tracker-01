# Auth

JWT-based authentication system for the Thrift expense tracker.

## Data model

**Table: users**
- `id` (UUID, PK)
- `email` (VARCHAR 255, unique)
- `password_hash` (VARCHAR 255, never returned in API)
- `name` (VARCHAR 100)
- `created_at`, `updated_at` (TIMESTAMPTZ)

## API surface

| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/register | Create a new user account |
| POST | /api/auth/login | Authenticate with email/password, returns JWT |
| GET | /api/auth/me | Get current user info (requires auth) |
| POST | /api/auth/logout | Client-side token invalidation (requires auth) |

## Behaviour & flow

1. **Register**: validates email/password/name → checks uniqueness → hashes password with bcrypt(10) → creates user → returns JWT + user DTO.
2. **Login**: validates credentials → finds user by email (with password scope) → compares bcrypt hash → returns JWT + user DTO. Same error message for wrong email or password (no enumeration).
3. **Me**: verifies JWT from Authorization header → loads user by ID → returns user DTO. Returns 401 if user no longer exists.
4. **Logout**: verifies JWT → returns success. Client must discard token.

Token format: `{ userId, email, name }` signed with JWT_SECRET, expires in 7 days.

## Integrations

None — self-contained auth using bcrypt and jsonwebtoken.

## Tests

See [`docs/tests/auth.md`](../tests/auth.md) for the test report and its verification status.
