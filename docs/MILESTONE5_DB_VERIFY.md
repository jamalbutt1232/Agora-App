# Milestone 5 — production database verification

Use this after running migrations `008`–`013` on the VPS `voterApp` database.

## Case sensitivity (Linux)

MySQL on Linux is **case-sensitive** for table names when `lower_case_table_names=0`.

The backend **only** queries these names (camelCase):

| Table | Used for |
|-------|----------|
| `ballotFavourites` | Consultation/poll favourites |
| `publicFigureFavourites` | Politician favourites |
| `userDeviceToken` | Push tokens |
| `userNotificationPreference` | Notification settings |
| `notificationLog` | Push send audit |
| `consultationStatusHistory` | Editorial workflow history |
| `politicianStatusHistory` | Politician application history |
| `politicianAccount` | Politician signup / payment |
| `users` | Citizens + GDPR consent columns |
| `ballot` | Consultations/polls (incl. `editorialStatus`) |

**Not used by backend** (orphan names — do not create on production):

- `ballotfavourites`
- `notificationTokens` / `notificationtokens`
- `notificationPreferences` / `notificationpreferences`
- `notificationLogs` / `notificationlogs`
- `consultationModerationHistory` / `consultationmoderationhistory`
- `userConsentHistory` / `userconsenthistory` (GDPR is stored on `users` columns)

On **Windows dev**, `lower_case_table_names=1` can hide wrong table names. Always verify production on Linux.

---

## Quick verification (MySQL)

```sql
USE voterApp;

-- Required Milestone 5 tables (exact names)
SHOW TABLES LIKE 'ballotFavourites';
SHOW TABLES LIKE 'userDeviceToken';
SHOW TABLES LIKE 'userNotificationPreference';
SHOW TABLES LIKE 'notificationLog';
SHOW TABLES LIKE 'consultationStatusHistory';
SHOW TABLES LIKE 'politicianStatusHistory';
SHOW TABLES LIKE 'politicianAccount';
SHOW TABLES LIKE 'users';
SHOW TABLES LIKE 'ballot';
SHOW TABLES LIKE 'publicFigureFavourites';

-- Orphan / wrong-name tables (should return empty on production)
SHOW TABLES LIKE 'ballotfavourites';
SHOW TABLES LIKE 'notificationTokens';
SHOW TABLES LIKE 'notificationPreferences';
SHOW TABLES LIKE 'notificationLogs';
SHOW TABLES LIKE 'consultationModerationHistory';
SHOW TABLES LIKE 'userConsentHistory';
```

Expected: first group returns one row each; second group returns **no rows**.

---

## Column checks

### Politician signup (`POST /politician/signup`)

```sql
SHOW COLUMNS FROM politicianAccount LIKE 'picture';
SHOW COLUMNS FROM politicianAccount LIKE 'linkedUserID';
SHOW COLUMNS FROM politicianAccount LIKE 'paidAt';
SHOW COLUMNS FROM politicianAccount LIKE 'paymentStatus';
SHOW COLUMNS FROM politicianAccount LIKE 'submittedAt';

SHOW TABLES LIKE 'politicianStatusHistory';
```

All must exist. Signup inserts into `politicianAccount` then `politicianStatusHistory`.

### Favourites (`POST /user/addFavouriteBallot`)

```sql
SHOW COLUMNS FROM ballotFavourites;
-- Expect: userID, ballotID, PRIMARY KEY (userID, ballotID)

SHOW COLUMNS FROM ballot LIKE 'editorialStatus';
```

`getAllFavourites` filters on `ballot.editorialStatus`; missing column causes SQL 500.

### GDPR signup

```sql
SHOW COLUMNS FROM users LIKE 'privacyAccepted';
SHOW COLUMNS FROM users LIKE 'dataProcessingConsent';
SHOW COLUMNS FROM users LIKE 'termsAccepted';
SHOW COLUMNS FROM users LIKE 'accountDeletedAt';
```

---

## Full table list

```sql
SELECT TABLE_NAME, TABLE_TYPE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME;
```

Milestone 5 production should include at least the tables in the first group above plus core schema (`ballot`, `ballotVote`, `publicFigure`, `city`, `province`, `admins`, views `questionPoll` / `survey`, etc.).

---

## Migration order (existing VPS)

Run only scripts not already applied:

```bash
cd /var/www/voterapp/sql/migrations

mysql -u voterapp -p voterApp < 008_stripe_checkout_unique.sql
mysql -u voterapp -p voterApp < 009_politician_payment_lifecycle.sql
mysql -u voterapp -p voterApp < 010_week5_notifications_gdpr_consultations.sql
mysql -u voterapp -p voterApp < 011_recreate_compatibility_views.sql
mysql -u voterapp -p voterApp < 012_ballot_favourites.sql
mysql -u voterapp -p voterApp < 013_milestone5_schema_alignment.sql
```

`013` is idempotent and safe to re-run; it catches anything missed by `008`–`012`.

---

## API smoke tests (after backend restart)

**Deploy check:** If `POST /user/getAllFavourites` returns **404**, the VPS is still running an old backend build. Pull `milestone-5`, verify `logic/app_config.py` defines `mobile_payment_cancel_url`, then **full restart** (not reload):

```bash
sudo systemctl restart agora-backend
# or: sudo systemctl restart voterapp-api
```

Run `scripts/verify_deployed_backend.sh https://api.agoraapp.tech` — routes should return **401**, not **404**.

Replace `TOKEN` and `API` with production values.

### Favourites

```bash
# Add consultation/poll favourite
curl -sS -X POST "$API/user/addFavouriteBallot" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "userID=1&ballotID=1"

# List all favourites
curl -sS -X POST "$API/user/getAllFavourites" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "userID=1"
```

Expect `200` and `"message": "inserted"` (or `"already favourited"`).

### Politician signup

```bash
curl -sS -X POST "$API/politician/signup" \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Test User","email":"test+qa@example.com","password":"password123","role":"Mayor","organization":"Test Org","territoryType":"municipality","territoryLabel":"Roma"}'
```

Expect `200` with `applicationId`, not `500 registration failed`.

---

## Local dev cleanup (optional)

If your **local** DB has orphan lowercase tables and the correct camelCase tables also exist, you may drop orphans **after backup** and only when empty:

```sql
-- Verify empty first:
SELECT COUNT(*) FROM ballotfavourites;  -- wrong name

-- DROP only if duplicate of ballotFavourites and empty (manual judgment)
```

Never drop production `ballotFavourites` or other camelCase tables.
