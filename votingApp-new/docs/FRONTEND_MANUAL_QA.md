# Frontend manual QA (votingApp-new)

Automated unit tests mock the API and Google Sign-In. Use this checklist on a **dev build** (not Expo Go) with a running Flask backend.

## Environment

1. Copy `.env.example` → `.env` (never commit `.env`).
2. Set `EXPO_PUBLIC_API_BASE_URL`:
   - **Android emulator:** `http://127.0.0.1:5000` (app rewrites to `http://10.0.2.2:5000`).
   - **Physical Android/iPhone:** your PC LAN IP, e.g. `http://192.168.1.10:5000`.
3. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the **Web** OAuth client ID (same as backend `GOOGLE_WEB_CLIENT_ID`).
4. Start API: Flask on `0.0.0.0:5000` (or LAN interface).
5. Rebuild dev client after native changes: `npm run android`.

## 1. Android emulator

- [ ] App opens without red screen.
- [ ] Login with email/password reaches home.
- [ ] Signup → verify code (check console if `SKIP_SIGNUP_EMAIL=1` on backend).
- [ ] Province/city lists load on signup.
- [ ] Pull-to-refresh / home stats load (API reachable via `10.0.2.2`).

## 2. Real Android phone

- [ ] `.env` uses **LAN IP**, not `127.0.0.1`.
- [ ] Phone and PC on same Wi‑Fi; firewall allows port 5000.
- [ ] Login and signup work.
- [ ] No “connection failed” on auth screens.

## 3. Google Sign-In

- [ ] Run `npm run android:google-sha1` and register Android OAuth client (`com.anonymous.votingApprn` + SHA-1).
- [ ] Google button enabled when `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is set.
- [ ] Sign-in returns to app (no `DEVELOPER_ERROR`).
- [ ] New Google user → **Complete Profile** screen.
- [ ] Returning user with profile → home (no complete profile).

## 4. API connectivity

- [ ] `GET http://<api-host>:5000/health` returns OK from device browser or curl.
- [ ] Wrong API URL shows connection error (not raw stack trace).

## 5. Complete Profile flow

- [ ] After Google auth with `needsProfile`, land on Complete Profile.
- [ ] Age &lt; 18 blocked; gender required; province/city required.
- [ ] Submit succeeds → main tabs; session persists after restart.

## Automated tests (local)

```bash
npm test
npm run test:coverage
```

Uses **Vitest** with mocked `apiClient`, Google Sign-In, AsyncStorage, and navigation.
