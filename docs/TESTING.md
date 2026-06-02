# Agora — test guide (backend, frontend, DB, APIs)

## Quick commands

| Layer | Command | Needs |
|-------|---------|--------|
| Backend unit + API (no DB) | `cd voter_app_backend-master && python -m pytest tests/ -m "not integration and not live" -v` | Python venv, optional `.env` |
| Backend + MySQL | `cd voter_app_backend-master && python -m pytest tests/ -m integration -v` | MySQL running, `sql/schema.sql` + seeds loaded, `.env` with `MYSQL_*`, `SKIP_SIGNUP_EMAIL=1` |
| Backend live HTTP | `cd voter_app_backend-master && python -m pytest tests/test_api_live.py -m live -v` | Flask running (`python main.py`) |
| Frontend unit (`votingApp-new`) | `cd votingApp-new && npm install && npm test` | Node 18+ |
| Frontend types | `cd votingApp-new && npx tsc --noEmit` | Node 18+ |

Run unit tests only (no MySQL, no running server):

```powershell
cd voter_app_backend-master
.\.venv\Scripts\python.exe -m pytest tests/ -m "not integration and not live" -v
cd ..\votingApp-new
npm install
npm test
```

Full stack (MySQL + integration):

```powershell
cd voter_app_backend-master
.\.venv\Scripts\python.exe -m pytest tests/ -m integration -v
```

---

## Backend (`voter_app_backend-master`)

### Layout

| File | What it tests |
|------|----------------|
| `tests/test_sql_validators.py` | CSV `cityIDs` guard (SQL injection) |
| `tests/test_google_auth.py` | Google token helpers (mocked) |
| `tests/test_imports.py` | Blueprint / module smoke imports |
| `tests/test_jwt_auth.py` | `decode_citizen_user_id` |
| `tests/test_request_payload.py` | JSON + form `merged_payload()` |
| `tests/test_api_health.py` | `/`, `/health` |
| `tests/test_api_routes.py` | Registered auth/user/admin URLs |
| `tests/test_api_auth_validation.py` | Login/signup/geo validation, JWT 403 |
| `tests/test_api_db_geo.py` | **integration** — provinces/cities/cityById + DB |
| `tests/test_api_db_auth.py` | **integration** — signup → verify → login → `/user/getDBstats` |
| `tests/test_api_live.py` | **live** — HTTP against running server |

### Setup (integration / full API)

1. Copy `.env.example` → `.env` and set `MYSQL_*`, `JWT_SECRET`.
2. Import DB (see `voter_app_backend-master/sql/README.md`), or run `sql/scripts/reset_local_database.ps1`.
3. Set `SKIP_SIGNUP_EMAIL=1` in `.env` (verification code printed in Flask console and read from DB in tests).

### Markers

- `integration` — requires MySQL; skipped automatically if DB is unreachable.
- `live` — requires API at `API_BASE_URL` (default `http://127.0.0.1:5000`).

---

## Frontend (`votingApp-new`)

Vitest runs in Node (no Expo UI). Tests cover utilities and service contracts aligned with Flask form/JSON APIs.

### Layout

| File | What it tests |
|------|----------------|
| `src/__tests__/validators.test.ts` | Email/password validators |
| `src/__tests__/helpers.test.ts` | Session JSON parse/hydration |
| `src/__tests__/dobSignup.test.ts` | 18+ DOB / claimed age rules |
| `src/__tests__/userFormPost.test.ts` | Form encoding + error handling (mocked axios) |
| `src/__tests__/authService.test.ts` | Login, verify, Google auth (mocked API) |
| `src/__tests__/apiRoutes.test.ts` | Route paths vs backend |

### Manual API check (device → backend)

1. Start backend: `python main.py`
2. Set `votingApp-new/.env`: `EXPO_PUBLIC_API_BASE_URL=http://<LAN-IP>:5000`
3. Run app and exercise auth screens (login, signup, verify, reset, Google).

---

## End-to-end checklist (manual)

Use after automated tests pass:

- [ ] Signup with valid city/province → verify code → login
- [ ] Login wrong password / unverified user errors
- [ ] Remember-me session survives app restart
- [ ] Provinces/cities load on signup
- [ ] Authenticated call: home stats (`/user/getDBstats`)
- [ ] Google sign-in + complete profile (if configured)
- [ ] Admin login (`/admin/login`) if admin user exists in DB

---

## CI suggestion

```yaml
# Backend unit (no MySQL service)
- run: pip install -r requirements-local.txt
- run: pytest tests/ -m "not integration and not live"

# Frontend
- run: npm ci && npm test && npx tsc --noEmit
```

Add a MySQL service container job to run `-m integration` on PRs when DB fixtures are stable.
