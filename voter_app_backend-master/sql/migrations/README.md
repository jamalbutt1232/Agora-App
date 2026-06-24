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
| 6 | `006_politician_picture.sql` | `politicianAccount.picture` |
| 7 | `007_politician_linked_user.sql` | `politicianAccount.linkedUserID` |
| 8 | `008_stripe_checkout_unique.sql` | Unique `stripeCheckoutSessionID` |
| 9 | `009_politician_payment_lifecycle.sql` | `paidAt`, backfill `paymentStatus` |
| 10 | `010_week5_notifications_gdpr_consultations.sql` | GDPR, push tables, editorial workflow |
| 11 | `011_recreate_compatibility_views.sql` | Repair `questionPoll` / `survey` views |
| 12 | `012_ballot_favourites.sql` | `ballotFavourites` table |
| 13 | `013_milestone5_schema_alignment.sql` | **Production catch-up** — idempotent M5 alignment |
| 14 | `014_week6_politician_premium.sql` | Politician Premium subscription columns + history table |

See also [docs/MILESTONE5_DB_VERIFY.md](../../docs/MILESTONE5_DB_VERIFY.md) for Linux table-name checks.

After any migration, re-apply from parent folder:

```bash
mysql -u root -p voterApp < ../procedures.sql
mysql -u root -p voterApp < ../triggers.sql
mysql -u root -p voterApp < ../events.sql
mysql -u root -p voterApp < ../views.sql
```
