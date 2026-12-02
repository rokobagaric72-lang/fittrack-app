#!/usr/bin/env bash
# Runs all migrations, the content seed and the RLS test-suite against a throw-away
# local PostgreSQL (no Docker, no Supabase account needed). Requires PostgreSQL ≥ 15 binaries.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$PG_BIN/initdb" ] || { echo "PostgreSQL binaries not found. Set PG_BIN." >&2; exit 1; }

WORK="$(mktemp -d)"
PORT="${PGTEST_PORT:-54329}"
RUN_AS=()
if [ "$(id -u)" = "0" ]; then
  # initdb refuses to run as root; use the postgres system user for the server only.
  chown postgres "$WORK"
  RUN_AS=(runuser -u postgres --)
fi

cleanup() { "${RUN_AS[@]}" "$PG_BIN/pg_ctl" -D "$WORK/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT

"${RUN_AS[@]}" "$PG_BIN/initdb" -D "$WORK/data" -U postgres -A trust >/dev/null
"${RUN_AS[@]}" "$PG_BIN/pg_ctl" -D "$WORK/data" -o "-p $PORT -k $WORK -c listen_addresses=''" -l "$WORK/log" -w start >/dev/null

# SQL files are streamed via stdin so the server user never needs read access to the repo.
run_sql() { "$PG_BIN/psql" -h "$WORK" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X < "$1"; }

echo "→ Supabase shim"
run_sql "$ROOT/tests/00_supabase_shim.sql"
for f in "$ROOT"/migrations/*.sql; do
  echo "→ migration $(basename "$f")"
  run_sql "$f"
done
for f in "$ROOT"/seed/*.sql; do
  echo "→ seed $(basename "$f")"
  run_sql "$f" >/dev/null
done
echo "→ tests"
run_sql "$ROOT/tests/99_rls_tests.sql" 2>&1 | sed -E 's/^psql:[^ ]* NOTICE:  /  /'
