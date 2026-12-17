#!/usr/bin/env bash
# Chạy migration + seed + kiểm thử RLS trên PostgreSQL cục bộ.
# Cách dùng: PGHOST=... PGPORT=... PGUSER=postgres bash tests/sql/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
P="psql -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists dmt_test" -c "create database dmt_test"
for f in tests/sql/supabase-stub.sql database/migrations/*.sql database/seed/seed.dev.sql tests/sql/rls-test.sql; do
  echo "== $f"; $P -d dmt_test -f "$f"
done
