#!/usr/bin/env bash
# Aplica supabase/migrations num Postgres local descartável (com o stub do Supabase) e roda os testes.
# Uso: npm run db:test   ·   precisa dos binários do Postgres (initdb, pg_ctl, psql) no PATH ou em pg_config.
set -euo pipefail
# O Postgres do Homebrew não sobe com o locale do macOS em português ("postmaster became multithreaded").
export LC_ALL=C.UTF-8 LANG=C.UTF-8

raiz="$(cd "$(dirname "$0")/../.." && pwd)"
bin="$(pg_config --bindir 2>/dev/null || dirname "$(command -v initdb)")"
dir="$(mktemp -d)"
porta=54329
# initdb não roda como root: no container, o cluster fica com o usuário postgres.
como=()
if [ "$(id -u)" = "0" ]; then
  chown postgres "$dir"
  como=(runuser -u postgres --)
fi

parar() {
  ${como[@]+"${como[@]}"} "$bin/pg_ctl" -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$dir"
}
trap parar EXIT

${como[@]+"${como[@]}"} "$bin/initdb" -D "$dir/data" -U postgres --auth=trust --encoding=UTF8 --locale=C.UTF-8 >/dev/null
${como[@]+"${como[@]}"} "$bin/pg_ctl" -D "$dir/data" -l "$dir/log" -w \
  -o "-k $dir -c listen_addresses='' -p $porta" start >/dev/null

psql_() { "$bin/psql" -h "$dir" -p "$porta" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 -o /dev/null "$@"; }

psql_ -f "$raiz/scripts/db-test/supabase-stub.sql"
for m in "$raiz"/supabase/migrations/*.sql; do
  psql_ -f "$m"
done
for t in "$raiz"/scripts/db-test/*.test.sql; do
  psql_ -f "$t"
done
