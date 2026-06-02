# Deployment guide — Hostinger KVM (backend + MySQL) + Expo EAS (mobile)

This guide deploys:

| Component | Target | URL / artifact |
|-----------|--------|----------------|
| Flask API + Swagger | Hostinger **KVM 1** VPS | `https://api.yourdomain.com` |
| MySQL | Same VPS (or Hostinger managed MySQL) | private, not public |
| Redis (optional) | Same VPS | Stripe webhook worker only |
| React Native app | **Expo EAS** (free tier) | `.aab` / `.ipa` store builds |

Replace `yourdomain.com` with your real domain everywhere.

---

## Part A — Prerequisites

### Accounts and DNS

1. Hostinger KVM 1 with root SSH access.
2. A domain (e.g. `api.yourdomain.com` → VPS public IP).
3. [Expo](https://expo.dev) account (free).
4. Google Cloud OAuth: **Web** client ID (backend + Expo env) and **Android** client (package `com.anonymous.votingApprn` + release SHA-1 from EAS).
5. (Optional) AWS S3, Stripe, SMTP — same as local `.env.example`.

### What you upload (never commit secrets)

- Backend: copy `voter_app_backend-master/` to the server; create `.env` on the server only.
- Mobile: set EAS **Secrets** for `EXPO_PUBLIC_*` at build time (not in git).

---

## Part B — MySQL on Hostinger VPS

SSH into the VPS:

```bash
ssh root@YOUR_VPS_IP
```

### B1. Install MySQL 8

```bash
apt update && apt upgrade -y
apt install -y mysql-server
mysql_secure_installation
```

### B2. Create database and user

```bash
mysql -u root -p
```

```sql
CREATE DATABASE voterApp CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'voterapp'@'localhost' IDENTIFIED BY 'STRONG_PASSWORD_HERE';
GRANT ALL PRIVILEGES ON voterApp.* TO 'voterapp'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

Use the same password in server `.env` as `MYSQL_PASS`.

### B3. Import SQL (order matters)

From your laptop (or after `git clone` on the server):

```bash
cd voter_app_backend-master/sql
mysql -u voterapp -p voterApp < schema.sql
mysql -u voterapp -p voterApp < seed_survey_topics.sql
mysql -u voterapp -p voterApp < seed_cities.sql
mysql -u voterapp -p voterApp < seed_demo_data.sql
mysql -u voterapp -p voterApp < seed_demo_surveys.sql
mysql -u voterapp -p voterApp < views.sql
mysql -u voterapp -p voterApp < procedures.sql
mysql -u voterapp -p voterApp < triggers.sql
mysql -u voterapp -p voterApp < events.sql
```

For an **existing** database upgraded from an older schema, use `migrations/` instead of `schema.sql` (see `sql/migrations/README.md`).

`seed_cities.sql` can be large; allow several minutes.

### B4. Verify

```bash
mysql -u voterapp -p voterApp -e "SHOW TABLES; SELECT COUNT(*) FROM province; SELECT COUNT(*) FROM city;"
```

---

## Part C — Flask API on Hostinger VPS

### C1. System packages

```bash
apt install -y python3 python3-venv python3-pip nginx redis-server certbot python3-certbot-nginx
```

Redis is only required if you use **Stripe webhooks** (`/webhook` + RQ worker).

### C2. App directory

```bash
mkdir -p /var/www/voterapp
cd /var/www/voterapp
# Option A: git clone your repo
# Option B: rsync from PC: rsync -avz --exclude .venv --exclude __pycache__ ./voter_app_backend-master/ root@IP:/var/www/voterapp/
```

### C3. Python virtualenv

```bash
cd /var/www/voterapp
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt -r requirements-deploy.txt
```

### C4. Production `.env`

```bash
cp .env.production.example .env
nano .env
```

Set at minimum:

- `MYSQL_*` → `127.0.0.1`, user `voterapp`, your DB password
- `JWT_SECRET` → long random string (`openssl rand -hex 32`)
- `GOOGLE_WEB_CLIENT_ID` → Web OAuth client ID
- `FLASK_DEBUG=0`
- `SKIP_SIGNUP_EMAIL=0` and real `MAIL_*` for production email
- `REDISTOGO_URL=redis://127.0.0.1:6379` if using Stripe worker
- `CORS_ORIGINS=https://yourdomain.com` (optional; mobile apps often send no Origin — `*` is default if unset)

See `voter_app_backend-master/.env.production.example`.

### C5. Gunicorn + systemd

```bash
cp deploy/voterapp-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable voterapp-api
systemctl start voterapp-api
systemctl status voterapp-api
```

Logs: `journalctl -u voterapp-api -f`

### C6. (Optional) Stripe RQ worker

```bash
cp deploy/voterapp-worker.service /etc/systemd/system/
systemctl enable voterapp-worker
systemctl start voterapp-worker
```

### C7. Nginx + HTTPS

1. Point DNS `api.yourdomain.com` → VPS IP.
2. Edit `deploy/nginx-api.conf.example` (replace domain and paths).
3. Install site:

```bash
cp deploy/nginx-api.conf.example /etc/nginx/sites-available/voterapp-api
ln -s /etc/nginx/sites-available/voterapp-api /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d api.yourdomain.com
```

### C8. Smoke test

```bash
curl -s https://api.yourdomain.com/health
curl -sI https://api.yourdomain.com/apidocs/
```

From a machine outside the VPS, run backend tests against production only if you created a **staging** DB (do not run destructive tests on production data).

---

## Part D — Expo EAS (votingApp-new)

### D1. One-time setup (on your PC)

```bash
cd votingApp-new
npm install
npm install -g eas-cli
eas login
eas init
```

`eas init` links the project to Expo and may add `extra.eas.projectId` in `app.json`.

### D2. EAS Secrets (production builds)

Secrets are injected at **build time** into `EXPO_PUBLIC_*` variables:

```bash
eas secret:create --name EXPO_PUBLIC_API_BASE_URL --value https://api.yourdomain.com --scope project
eas secret:create --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value YOUR_WEB_CLIENT_ID --scope project
eas secret:create --name EXPO_PUBLIC_API_DISABLE_ANDROID_EMULATOR_LAN_REWRITE --value 1 --scope project
```

List: `eas secret:list`

Do **not** put production URLs in committed `.env` files.

### D3. Google Sign-In for release builds

1. Run an EAS Android build once, then get the **upload keystore SHA-1**:

   ```bash
   eas credentials -p android
   ```

2. In Google Cloud Console → APIs & Services → Credentials:
   - **Android** OAuth client: package `com.anonymous.votingApprn` + EAS SHA-1.
   - **Web** client ID: same value as `GOOGLE_WEB_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

See `voter_app_backend-master/docs/GOOGLE_AUTH_TESTING.md`.

### D4. Build (EAS free plan)

**Android (Play Store AAB):**

```bash
eas build --platform android --profile production
```

**Android APK (internal testing):**

```bash
eas build --platform android --profile preview
```

**iOS** (requires Apple Developer account; EAS can still build, store submit needs paid Apple membership):

```bash
eas build --platform ios --profile production
```

Monitor: [expo.dev](https://expo.dev) → your project → Builds.

### D5. Submit to stores (when ready)

```bash
eas submit --platform android --profile production
eas submit --platform ios --profile production
```

Configure Play Console / App Store Connect credentials via `eas credentials`.

### D6. Post-deploy mobile checks

- [ ] Login / signup / verify email (real SMTP on backend).
- [ ] Google Sign-In on a **release** build (not Expo Go).
- [ ] API calls hit `https://api.yourdomain.com` (no `127.0.0.1`).
- [ ] Complete Google Profile flow for new Google users.

---

## Part E — Security checklist (production)

| Item | Action |
|------|--------|
| `.env` on server | `chmod 600`, never in git |
| `JWT_SECRET` | Strong random, unique per environment |
| `FLASK_DEBUG` | `0` |
| MySQL | Bind localhost only; no public 3306 |
| Firewall | `ufw allow 22,80,443` |
| Swagger `/apidocs` | Optional: restrict by IP or disable in firewall |
| HTTPS | Required for production API URL in the app |
| Google / Stripe / AWS keys | Production keys only on server + EAS secrets |

---

## Part F — Deployment order (recommended)

1. DNS → VPS  
2. MySQL import  
3. Backend `.env` + Gunicorn + Nginx + SSL  
4. `curl` `/health`  
5. EAS secrets + production build  
6. Install build on device → full auth smoke test  
7. Store submission  

---

## Troubleshooting

| Symptom | Check |
|---------|--------|
| App “connection failed” | `EXPO_PUBLIC_API_BASE_URL` in EAS secrets; HTTPS valid; phone has internet |
| Google `DEVELOPER_ERROR` | Android OAuth client + EAS release SHA-1 |
| 502 from Nginx | `systemctl status voterapp-api`; Gunicorn bind `127.0.0.1:8000` |
| DB connection error | `.env` `MYSQL_*`; MySQL running; user grants |
| Email not sent | `SKIP_SIGNUP_EMAIL=0`; SMTP credentials; Hostinger outbound SMTP policy |

---

## Files added for deployment

| Path | Purpose |
|------|---------|
| `voter_app_backend-master/.env.production.example` | Server env template |
| `voter_app_backend-master/requirements-deploy.txt` | Gunicorn |
| `voter_app_backend-master/deploy/*` | systemd + Nginx examples |
| `votingApp-new/eas.json` | EAS build profiles |
| `votingApp-new/.env.production.example` | Local reference only |
| `docs/DEPLOYMENT.md` | This guide |
