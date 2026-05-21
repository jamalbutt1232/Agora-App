# Google Sign-In — manual testing

## Install

### Backend

```bash
cd voter_app_backend-master
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements-local.txt
copy .env.example .env
```

Set in `.env` (do not commit):

```env
GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
JWT_SECRET=your-long-random-secret
MYSQL_PASS=your_mysql_password
```

Run migration on existing DBs if columns are missing:

```bash
mysql -u root -p voterApp < sql/migration_google_auth.sql
```

Start API:

```bash
python main.py
```

Swagger: `http://127.0.0.1:5000/apidocs/`

### Frontend (`votingApp-new`)

```bash
cd votingApp-new
npm install
copy .env.example .env
```

Set in `.env`:

```env
EXPO_PUBLIC_API_BASE_URL=http://YOUR_LAN_IP:5000
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

Rebuild dev client (required for native Google Sign-In):

```bash
npm run android
# or
npm run ios
```

### Fix `DEVELOPER_ERROR` on Android

This means Google Cloud has no **Android** OAuth client matching your installed APK.

1. Print debug certificate fingerprints:

   ```bash
   cd votingApp-new
   npm run android:google-sha1
   ```

   Example debug SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`

2. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Create credentials** → **OAuth client ID** → **Android**:
   - Package name: `com.anonymous.votingApprn`
   - SHA-1: value from step 1

3. Keep using the **Web application** client ID in `.env` (not the Android client ID):

   ```env
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=....apps.googleusercontent.com
   GOOGLE_WEB_CLIENT_ID=<same value in backend .env>
   ```

4. Wait a few minutes for Google to propagate, then retry **Continue with Google**.

## Automated tests

```bash
cd voter_app_backend-master
pytest tests/test_google_auth.py tests/test_imports.py -q
```

## Checklist

- [ ] Google button opens account selector
- [ ] App receives `idToken` from SDK (not stored locally)
- [ ] Only `{ "idToken": "..." }` is sent to `POST /auth/google`
- [ ] Invalid token → HTTP 401
- [ ] Unverified Google email → HTTP 401
- [ ] Existing user → app JWT + `needsProfile` as appropriate
- [ ] New Google user → JWT + `needsProfile: true`
- [ ] Complete Profile screen saves age/gender/province/city → home
- [ ] Email/password login still works
- [ ] No `.env` files committed

## curl (invalid token)

```bash
curl -X POST http://127.0.0.1:5000/auth/google ^
  -H "Content-Type: application/json" ^
  -d "{\"idToken\":\"not-a-real-token\"}"
```

Expect `401` with `invalid idToken`.
