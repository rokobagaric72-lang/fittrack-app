#!/usr/bin/env bash
# Testet Migrationen, Seed und Geschäftsregeln gegen ein lokales PostgreSQL
# (ohne kompletten Supabase-Stack – das auth-Schema wird minimal nachgebildet).
# Nutzung: ./scripts/test-db.sh   (legt die Datenbank "mkb_test" NEU an)
set -euo pipefail
cd "$(dirname "$0")/../supabase"
DB_NAME="${DB_NAME:-mkb_test}"
dropdb --if-exists "$DB_NAME"
createdb "$DB_NAME"
for f in tests/00_local_auth_stub.sql migrations/*.sql seed.sql tests/01_business_rules.sql; do
  echo "→ $f"
  psql -q -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$f"
done
echo "✔ Datenbank-Tests erfolgreich"
