#!/usr/bin/env bash
aqui="${E2E_CACHE:-/tmp/thegrowth-e2e}"
for p in vite api gotrue gateway; do
  [ -f "$aqui/$p.pid" ] && kill "$(cat "$aqui/$p.pid")" 2>/dev/null
  rm -f "$aqui/$p.pid"
done
if [ -f "$aqui/pg.dir" ]; then d="$(cat "$aqui/pg.dir")"; runuser -u postgres -- "$(pg_config --bindir)/pg_ctl" -D "$d/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$d" "$aqui/pg.dir"; fi
echo parado
