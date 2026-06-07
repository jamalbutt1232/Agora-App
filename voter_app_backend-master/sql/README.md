# voterApp — SQL scripts

Canonical database name: **`voterApp`**

## Folder layout

| File / folder | Purpose |
|---------------|---------|
| `schema.sql` | **Fresh install:** drops DB, tables, API compatibility views (`questionPoll`, `survey`, …) |
| `seed_cities.sql` | Italian provinces + cities (large; run after `schema.sql`) |
| `seed_demo_data.sql` | Demo politicians + 10 consultations (run after `seed_cities.sql`) |
| `seed_demo_surveys.sql` | Demo perception polls (1 per `surveyTopic`, 1–5 rating) |
| `seed_survey_topics.sql` | Default survey topic rows |
| `views.sql` | Analytics view `totalVotes` (requires `schema.sql` first) |
| `procedures.sql` | Stored procedures (`addVote`, `voteOnQuestion`, …) — idempotent |
| `triggers.sql` | Append-only public-figure vote history triggers |
| `events.sql` | Daily MySQL events (trend rollup, delete votes older than 7 days) |
| `dev_queries.sql` | **Ad-hoc only** — not part of install |
| `stripe_integration.sql` | **Reference:** Stripe tables, payment flow, views (`v_politician_stripe_payments`, `v_citizen_politician_applications`); optional apply after install |
| `migrations/` | One-time upgrades for **existing** databases (skip on fresh install) |

## Table model (Schema V2)

**Physical tables (source of truth)**

- Geo: `province`, `city`
- Users: `users`, `admins`
- Politicians: `publicFigure`, `publicFigureVotes`, `publicFigureVotingHistory`, `publicFigureFavourites`, `voteHistory`
- Polls: `ballot`, `ballotLocation`, `ballotOption`, `ballotVote`, `surveyTopic`
- Other: `suggestions`, `complaints`, `premiumSubscription`
- Milestone 4 / Stripe: `politicianAccount`, `politicianStatusHistory` (see `stripe_integration.sql`)

**Compatibility views (API / legacy names — do not insert directly)**

- `questionPoll`, `questionPollLocations`, `questionPollVotes` → `ballot` / `ballotLocation` / `ballotVote` where `ballotKind = 'CONSULTATION'`
- `survey`, `surveyVotes` → same for `ballotKind = 'SURVEY'`

Renaming these in MySQL would break the Flask app unless all Python SQL is updated.

---

## Fresh local database (recommended)

### 1. Enable event scheduler (once per MySQL server)

```sql
SET GLOBAL event_scheduler = ON;
```

### 2. Apply scripts in order

**Windows (PowerShell)** — from `voter_app_backend-master`:

```powershell
$mysql = "mysql"
$user = "root"
$db = "voterApp"
$sql = "sql"

& $mysql -u $user -p -e "DROP DATABASE IF EXISTS $db; CREATE DATABASE $db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

& $mysql -u $user -p $db < "$sql/schema.sql"
& $mysql -u $user -p $db < "$sql/seed_survey_topics.sql"
& $mysql -u $user -p $db < "$sql/seed_cities.sql"
& $mysql -u $user -p $db < "$sql/seed_demo_data.sql"
& $mysql -u $user -p $db < "$sql/seed_demo_surveys.sql"
& $mysql -u $user -p $db < "$sql/views.sql"
& $mysql -u $user -p $db < "$sql/procedures.sql"
& $mysql -u $user -p $db < "$sql/triggers.sql"
& $mysql -u $user -p $db < "$sql/events.sql"
```

**macOS / Linux:**

```bash
export MYSQL_USER=root
export MYSQL_DB=voterApp

mysql -u "$MYSQL_USER" -p -e "DROP DATABASE IF EXISTS $MYSQL_DB; CREATE DATABASE $MYSQL_DB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/schema.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/seed_survey_topics.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/seed_cities.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/seed_demo_data.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/seed_demo_surveys.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/views.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/procedures.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/triggers.sql
mysql -u "$MYSQL_USER" -p "$MYSQL_DB" < sql/events.sql
```

Or use the helper script:

```powershell
.\sql\scripts\reset_local_database.ps1 -User root
```

```bash
bash sql/scripts/reset_local_database.sh root
```

### 3. Point `.env` at the DB

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASS=your_password
MYSQL_DB=voterApp
```

### 4. Verify

```bash
mysql -u root -p voterApp -e "SHOW TABLES; SELECT COUNT(*) AS provinces FROM province; SELECT COUNT(*) AS cities FROM city;"
```

### 5. Default admin

Edit `schema.sql` before install: replace `PASTE_YOUR_GENERATED_HASH_HERE` with a bcrypt hash, or insert an admin row manually.

---

## Upgrade an existing database (do not drop)

If you already have data from an older schema, run only what you still need under `migrations/` (in numeric order), then re-apply:

```bash
mysql -u root -p voterApp < sql/procedures.sql
mysql -u root -p voterApp < sql/triggers.sql
mysql -u root -p voterApp < sql/events.sql
mysql -u root -p voterApp < sql/views.sql
```

See `migrations/README.md`.

---

## Clean local DB without retyping commands

**Full reset** = drop database + run fresh install (above). All app data is removed.

**Soft reset** (keep schema, delete user content only):

```sql
USE voterApp;
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE ballotVote;
TRUNCATE ballotLocation;
TRUNCATE ballotOption;
TRUNCATE ballot;
TRUNCATE publicFigureVotes;
TRUNCATE publicFigureVotingHistory;
TRUNCATE publicFigure;
TRUNCATE users;
SET FOREIGN_KEY_CHECKS = 1;
```

Then re-run `seed_survey_topics.sql` if needed.

---

## Mobile geo JSON

`votingApp-new` builds offline province/city lists from `seed_cities.sql`:

```bash
cd votingApp-new && npm run geo:sql
```
