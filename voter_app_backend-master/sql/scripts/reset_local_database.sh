#!/usr/bin/env bash
# Full local reset: drop voterApp and apply sql/*.sql in order.
# Usage: bash sql/scripts/reset_local_database.sh [mysql_user]
set -euo pipefail

USER="${1:-root}"
DB="${MYSQL_DB:-voterApp}"
SQL="$(cd "$(dirname "$0")/.." && pwd)"

mysql -u "$USER" -p -e "DROP DATABASE IF EXISTS \`$DB\`; CREATE DATABASE \`$DB\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

for f in schema.sql seed_survey_topics.sql seed_cities.sql seed_demo_data.sql seed_demo_surveys.sql views.sql procedures.sql triggers.sql events.sql seed_local_admin.sql stripe_integration.sql; do
  echo "Applying $f ..."
  mysql -u "$USER" -p "$DB" < "$SQL/$f"
done

echo "Done. Verify: mysql -u $USER -p $DB -e 'SHOW TABLES;'"
