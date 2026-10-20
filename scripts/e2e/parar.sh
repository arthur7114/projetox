#!/usr/bin/env bash
. "$(dirname "$0")/comum.sh"
# Cada processo com os descendentes: o `npx vite preview` deixa o `vite preview` como filho, que seguraria a porta 5173
# (e a próxima rodada serviria o build antigo).
matar() {
  for f in $(pgrep -P "$1"); do matar "$f"; done
  kill "$1" 2>/dev/null
}
for p in vite api gotrue gateway; do
  [ -f "$aqui/$p.pid" ] && matar "$(cat "$aqui/$p.pid")"
  # Windows: quem escuta na porta guardada (netstat -ano: protocolo, local, remoto, estado, PID), com a árvore.
  if [ -f "$aqui/$p.porta" ]; then
    for w in $(netstat -ano | awk -v p=":$(cat "$aqui/$p.porta")" '$1 == "TCP" && substr($2, length($2) - length(p) + 1) == p && $NF != 0 { print $NF }' | sort -u); do
      taskkill //F //T //PID "$w" >/dev/null 2>&1
    done
  fi
  rm -f "$aqui/$p.pid" "$aqui/$p.porta"
done
if [ -f "$aqui/pg.dir" ]; then d="$(cat "$aqui/pg.dir")"; ${como[@]+"${como[@]}"} "$(pg_config --bindir)/pg_ctl" -D "$d/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$d" "$aqui/pg.dir"; fi
echo parado
