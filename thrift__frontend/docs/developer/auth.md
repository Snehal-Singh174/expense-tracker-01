# Auth

Login, signup, and session management for the expense tracker.

## Data model

No local data model — user data is managed by the backend. Frontend stores JWT token in `localStorage` under key `thrift_token`.

## API surface

- `POST /api/auth/login` — authenticate user, receive JWT
- `POST /api/auth/register` — create account, receive JWT
- `GET /api/auth/me` — validate token, get user profile
- `POST /api/auth/logout` — invalidate session

## Behaviour & flow

1. On app mount, `AuthContext` checks for existing token in localStorage
2. If token exists, validates via `GET /api/auth/me`
3. If invalid/expired, clears token and shows login
4. Login/signup forms validate client-side before submitting
5. On success, token is stored and user is redirected to `/dashboard`
6. `ProtectedRoute` redirects unauthenticated users to `/login`

## Integrations

Backend API (`VITE_API_URL`) for all auth endpoints.

## Tests

See [`docs/tests/auth.md`](../tests/auth.md) for the test report and its verification status.
