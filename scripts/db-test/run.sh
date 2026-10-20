#!/usr/bin/env bash
# Aplica supabase/migrations num Postgres local descartável (com o stub do Supabase) e roda os testes.
# Uso: npm run db:test   ·   precisa dos binários do Postgres (initdb, pg_ctl, psql) no PATH ou em pg_config.
# No Windows (Git Bash, sem administrador): ver README.md desta pasta.
set -euo pipefail
# O Postgres do Homebrew não sobe com o locale do macOS em português ("postmaster became multithreaded").
export LC_ALL=C.UTF-8 LANG=C.UTF-8

raiz="$(cd "$(dirname "$0")/../.." && pwd)"
bin="$(pg_config --bindir 2>/dev/null || dirname "$(command -v initdb)")"
dir="$(mktemp -d)"
porta=54329
locale=C.UTF-8
# Unix: socket na pasta temporária, sem TCP. Windows: o Postgres nativo não entende o caminho do Git Bash e não abre
# socket, então escuta só em 127.0.0.1, numa porta livre (várias worktrees podem rodar ao mesmo tempo), com locale C.
case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN*)
    dir="$(cygpath -m "$dir")"
    porta="$(node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
    locale=C
    escuta="-c listen_addresses=127.0.0.1 -p $porta"
    host=127.0.0.1
    ;;
  *)
    escuta="-k $dir -c listen_addresses='' -p $porta"
    host="$dir"
    ;;
esac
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

${como[@]+"${como[@]}"} "$bin/initdb" -D "$dir/data" -U postgres --auth=trust --encoding=UTF8 --locale=$locale >/dev/null
${como[@]+"${como[@]}"} "$bin/pg_ctl" -D "$dir/data" -l "$dir/log" -w -o "$escuta" start >/dev/null

psql_() { "$bin/psql" -h "$host" -p "$porta" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 -o /dev/null "$@"; }

psql_ -f "$raiz/scripts/db-test/supabase-stub.sql"
for m in "$raiz"/supabase/migrations/*.sql; do
  psql_ -f "$m"
done
for t in "$raiz"/scripts/db-test/*.test.sql; do
  psql_ -f "$t"
done
