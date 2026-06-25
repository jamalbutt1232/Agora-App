# Agora (voterApp)

Monorepo for the Agora voting platform: mobile app, web admin portal, and Flask/MySQL API.

**Current release branch:** `milestone-6`

## Active projects

| Project | Stack | Path |
|---------|-------|------|
| **Mobile app** | React Native / Expo | [`votingApp-new/`](votingApp-new/) |
| **Web portal** | Next.js (admin + politician) | [`web-portal/`](web-portal/) |
| **Backend API** | Flask + MySQL | [`voter_app_backend-master/`](voter_app_backend-master/) |

## Legacy projects

| Project | Notes |
|---------|--------|
| [`votingApp-master/`](votingApp-master/) | Legacy Flutter mobile app (reference only; not the active client) |
| [`AgoraWeb-master/`](AgoraWeb-master/) | Legacy React admin app, if present in your checkout |

Do not delete legacy folders without an explicit migration decision; they are kept for reference and parity checks.

---

## Quick setup

### Prerequisites

- **Node.js** 20+ (mobile + web)
- **Python** 3.11+ (backend)
- **MySQL** 8+ with database `voterApp`
- Copy `.env.example` → `.env` in each project (never commit `.env` files)

### Backend (`voter_app_backend-master`)

```bash
cd voter_app_backend-master
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # edit DB, Stripe, JWT, etc.
# Apply migrations in order: sql/migrations/001 … 014+
python main.py
```

API default: `http://127.0.0.1:5000`

### Mobile (`votingApp-new`)

```bash
cd votingApp-new
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_BASE_URL to your LAN IP on device
npx expo start
```

### Web portal (`web-portal`)

```bash
cd web-portal
npm install
cp .env.example .env.local
npm run dev
```

Portal default: `http://localhost:3000`

---

## Tests

### Backend

```bash
cd voter_app_backend-master
python -m pytest -q
```

Deployment-critical suites (if the full run is slow): `test_week6_premium`, `test_premium_anonymity`, `test_politician_stripe`, `test_politician_mobile_payment`, `test_user_auth`, `test_login_security`.

### Mobile

```bash
cd votingApp-new
npm test
npx expo-doctor
npx expo install --check
```

### Web portal

```bash
cd web-portal
npm test
npm run build
```

---

## Deployment notes

- **`milestone-6`** is the current release branch (Premium analytics, politician payments, verified-politician flows).
- Run SQL migrations through `014_week6_politician_premium.sql` (and later) before deploying backend.
- Use production Stripe keys (`sk_live_` / `pk_live_`) only in server-side `.env` on the host — never commit secrets.
- Expo export bundles under `votingApp-new/.tmp-expo-*/` are local QA artifacts and must not be committed.

---

## Repository hygiene

Ignored by default: `node_modules/`, `.next/`, `dist/`, `build/`, `.env`, `.env.local`, `*.log`, Expo `.tmp-expo-*/`, `qa-reports/`, and Flutter/iOS/Android build output.

See each project’s README for environment-specific details.
