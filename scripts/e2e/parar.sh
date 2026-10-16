#!/usr/bin/env bash
aqui="${E2E_CACHE:-/tmp/thegrowth-e2e}"
# Cada processo com os descendentes: o `npx vite preview` deixa o `vite preview` como filho, que seguraria a porta 5173
# (e a próxima rodada serviria o build antigo).
matar() {
  for f in $(pgrep -P "$1"); do matar "$f"; done
  kill "$1" 2>/dev/null
}
for p in vite api gotrue gateway; do
  [ -f "$aqui/$p.pid" ] && matar "$(cat "$aqui/$p.pid")"
  rm -f "$aqui/$p.pid"
done
if [ -f "$aqui/pg.dir" ]; then d="$(cat "$aqui/pg.dir")"; runuser -u postgres -- "$(pg_config --bindir)/pg_ctl" -D "$d/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$d" "$aqui/pg.dir"; fi
echo parado
