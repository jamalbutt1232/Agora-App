# One-time migrations (existing databases only)

Do **not** run these on a database created from `../schema.sql` (fresh install already includes Schema V2).

Run in order when upgrading an old `voterApp` database:

| Order | File | Purpose |
|-------|------|---------|
| 1 | `001_schema_v2.sql` | Ballot model, history PK, views, drop `dailyVotes` |
| 2 | `002_fix_public_figure_voting_history_pk.sql` | Fix `Duplicate entry 'userID-figureID'` on vote |
| 3 | `003_google_auth.sql` | `googleID`, `authProvider`, `picture` on `users` |
| 4 | `004_fix_totalvotes_only_full_group_by.sql` | Fix trend chart 500 (`ONLY_FULL_GROUP_BY` on `totalVotes`) |
| 5 | `005_politician_milestone4.sql` | Politician accounts, verification workflow, `publicFigure.isVerified` |

`archive_milestone3_surveys.sql` is kept for reference only (pre–Schema V2 survey work); skip if `001` was applied.

After any migration, re-apply from parent folder:

```bash
mysql -u root -p voterApp < ../procedures.sql
mysql -u root -p voterApp < ../triggers.sql
mysql -u root -p voterApp < ../events.sql
mysql -u root -p voterApp < ../views.sql
```
