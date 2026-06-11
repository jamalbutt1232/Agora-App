# Local database import — handoff for new developers

Import the **Agora voterApp** MySQL database on a fresh machine. All SQL lives under:

```
voter_app_backend-master/sql/
```

Database name: **`voterApp`** (must match backend `.env` → `MYSQL_DB`).

---

## Prerequisites

1. **MySQL 8.x** (or MariaDB 10.4+) installed and running.
2. **Repo path** (example): `E:\Projects\AgoraWeb-master\AgoraWeb-master\voter_app_backend-master`
3. Open a terminal in **`voter_app_backend-master`** (parent of the `sql/` folder).

Enable the event scheduler once per MySQL server (vote expiry / rollups):

```sql
SET GLOBAL event_scheduler = ON;
```

---

## Option A — One command (recommended)

### Windows (PowerShell)

```powershell
cd voter_app_backend-master
.\sql\scripts\reset_local_database.ps1 -User root
```

### macOS / Linux

```bash
cd voter_app_backend-master
bash sql/scripts/reset_local_database.sh root
```

You will be prompted for the MySQL password several times.

---

## Option B — Manual import (exact file order)

Run from **`voter_app_backend-master`**. Replace `root` with your MySQL user.

### Step 0 — Create database

```sql
DROP DATABASE IF EXISTS voterApp;
CREATE DATABASE voterApp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 1 — Core schema + seeds + routines (in this order)

| # | File | Path |
|---|------|------|
| 1 | `schema.sql` | `sql/schema.sql` |
| 2 | `seed_survey_topics.sql` | `sql/seed_survey_topics.sql` |
| 3 | `seed_cities.sql` | `sql/seed_cities.sql` |
| 4 | `seed_demo_data.sql` | `sql/seed_demo_data.sql` |
| 5 | `seed_demo_surveys.sql` | `sql/seed_demo_surveys.sql` |
| 6 | `views.sql` | `sql/views.sql` |
| 7 | `procedures.sql` | `sql/procedures.sql` |
| 8 | `triggers.sql` | `sql/triggers.sql` |
| 9 | `events.sql` | `sql/events.sql` |
| 10 | `seed_local_admin.sql` | `sql/seed_local_admin.sql` |
| 11 | `stripe_integration.sql` | `sql/stripe_integration.sql` |

**Windows (PowerShell):**

```powershell
$mysql = "mysql"
$user = "root"
$db = "voterApp"

& $mysql -u $user -p -e "DROP DATABASE IF EXISTS $db; CREATE DATABASE $db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

$files = @(
  "sql/schema.sql",
  "sql/seed_survey_topics.sql",
  "sql/seed_cities.sql",
  "sql/seed_demo_data.sql",
  "sql/seed_demo_surveys.sql",
  "sql/views.sql",
  "sql/procedures.sql",
  "sql/triggers.sql",
  "sql/events.sql",
  "sql/seed_local_admin.sql",
  "sql/stripe_integration.sql"
)

foreach ($f in $files) {
  Write-Host "Applying $f ..."
  cmd /c "mysql -u $user -p $db < $f"
}
```

**macOS / Linux:**

```bash
export MYSQL_USER=root
export MYSQL_DB=voterApp

mysql -u "$MYSQL_USER" -p -e "DROP DATABASE IF EXISTS $MYSQL_DB; CREATE DATABASE $MYSQL_DB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

for f in \
  sql/schema.sql \
  sql/seed_survey_topics.sql \
  sql/seed_cities.sql \
  sql/seed_demo_data.sql \
  sql/seed_demo_surveys.sql \
  sql/views.sql \
  sql/procedures.sql \
  sql/triggers.sql \
  sql/events.sql \
  sql/seed_local_admin.sql \
  sql/stripe_integration.sql
do
  echo "Applying $f ..."
  mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < "$f"
done
```

---

## Do **not** run on a fresh install

| Path | When to use |
|------|-------------|
| `sql/migrations/*.sql` | **Existing/old DBs only** — skip if you used `schema.sql` above |
| `sql/dev_queries.sql` | Ad-hoc debugging only — not part of install |

If you already have an old `voterApp` DB, see `sql/migrations/README.md` and run migrations `001`–`009` in order instead of dropping the DB.

---

## Backend `.env`

Copy and edit:

```
voter_app_backend-master/.env.example  →  .env
```

Minimum database settings:

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASS=your_mysql_password
MYSQL_DB=voterApp
```

Stripe (politician payment — Milestone 4):

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_POLITICIAN_FEE_AMOUNT=5000
STRIPE_POLITICIAN_FEE_CURRENCY=eur
WEB_PORTAL_BASE_URL=http://localhost:3000
ALLOW_ADMIN_MARK_PAID=true
```

---

## Verify import

```bash
mysql -u root -p voterApp -e "SHOW TABLES;"
mysql -u root -p voterApp -e "SELECT COUNT(*) AS provinces FROM province; SELECT COUNT(*) AS cities FROM city;"
mysql -u root -p voterApp -e "SELECT politicianID, paymentStatus, paidAt FROM politicianAccount LIMIT 1;"
mysql -u root -p voterApp -e "SHOW FULL TABLES WHERE Table_type = 'VIEW';"
```

Expected:

- Many tables including `politicianAccount`, `politicianStatusHistory`, `ballot`, `users`
- Views: `questionPoll`, `survey`, `v_politician_stripe_payments`, `v_citizen_politician_applications`
- `province` / `city` row counts > 0 after `seed_cities.sql`

---

## Default local admin (web portal)

After `seed_local_admin.sql`:

| Field | Value |
|-------|-------|
| Email | `admin@test.com` |
| Password | `admin123` |

Use at: web portal → `/admin/login`

---

## Folder reference

```
voter_app_backend-master/sql/
├── LOCAL_DATABASE_IMPORT.md    ← this file
├── README.md                   ← schema overview
├── schema.sql                  ← full Schema V2 (tables + compatibility views)
├── seed_survey_topics.sql
├── seed_cities.sql             ← large (~Italian geo)
├── seed_demo_data.sql          ← demo politicians + consultations
├── seed_demo_surveys.sql       ← demo 1–5 perception surveys
├── seed_local_admin.sql        ← local admin login (admin@test.com)
├── views.sql
├── procedures.sql
├── triggers.sql
├── events.sql
├── stripe_integration.sql      ← Stripe/payment views (reference + views)
├── dev_queries.sql             ← optional, not for install
├── migrations/                 ← upgrades only (old DBs)
│   ├── README.md
│   ├── 001_schema_v2.sql
│   ├── …
│   └── 009_politician_payment_lifecycle.sql
└── scripts/
    ├── reset_local_database.ps1
    └── reset_local_database.sh
```

---

## Politician payment columns (Milestone 4)

`politicianAccount` includes:

- `paymentStatus` — `unpaid` (default) | `paid` | `failed`
- `paidAt` — set when payment succeeds
- `stripeCheckoutSessionID`, `stripePaymentIntentID`, `stripeCustomerID`
- `linkedUserID` — citizen who submitted from the mobile app

All of the above are already in **`schema.sql`** on a fresh install.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Access denied` | Check `MYSQL_USER` / `MYSQL_PASS` in `.env` |
| `Unknown database voterApp` | Re-run Step 0 (create database) |
| Admin login fails | Re-run `sql/seed_local_admin.sql` |
| Stripe “pk_ in secret key” | Swap `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY` in `.env` |
| Events not running | `SET GLOBAL event_scheduler = ON;` and re-run `sql/events.sql` |

---

## Mobile offline geo (optional)

After DB import, generate JSON for the React Native app:

```bash
cd votingApp-new
npm run geo:sql
```

This reads `voter_app_backend-master/sql/seed_cities.sql`.
