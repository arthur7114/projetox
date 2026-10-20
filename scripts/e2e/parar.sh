#!/usr/bin/env bash
. "$(dirname "$0")/comum.sh"
# O ambiente de outro e2e em andamento (a trava do rodar.sh) não é derrubado.
dono="$(cat "$aqui/trava/dono" 2>/dev/null || true)"
if [ -n "$dono" ] && [ "$dono" != "${E2E_DONO:-}" ] && kill -0 "$dono" 2>/dev/null; then
  echo "o ambiente é do e2e em andamento (processo $dono): nada derrubado" >&2
  exit 1
fi
# Chamado pelo rodar.sh: só o ambiente que o subir.sh desta rodada levantou (se ele parou antes, por porta ocupada,
# o ambiente é de outro).
if [ -n "${E2E_DONO:-}" ] && [ "$(cat "$estado/dono" 2>/dev/null)" != "$E2E_DONO" ]; then echo "nada desta rodada para derrubar"; exit 0; fi
# Cada processo com os descendentes: o `npx vite preview` deixa o `vite preview` como filho, que seguraria a porta 5173
# (e a próxima rodada serviria o build antigo).
matar() {
  for f in $(pgrep -P "$1"); do matar "$f"; done
  kill "$1" 2>/dev/null
}
for p in vite api gotrue gateway; do
  [ -f "$estado/$p.pid" ] && matar "$(cat "$estado/$p.pid")"
  # Windows: quem escuta na porta guardada (netstat -ano: protocolo, local, remoto, estado, PID), com a árvore.
  if [ -f "$estado/$p.porta" ]; then
    for w in $(netstat -ano | awk -v p=":$(cat "$estado/$p.porta")" '$1 == "TCP" && substr($2, length($2) - length(p) + 1) == p && $NF != 0 { print $NF }' | sort -u); do
      taskkill //F //T //PID "$w" >/dev/null 2>&1
    done
  fi
  rm -f "$estado/$p.pid" "$estado/$p.porta"
done
if [ -f "$estado/pg.dir" ]; then
  d="$(cat "$estado/pg.dir")"
  b="$(cat "$estado/pg.bin" 2>/dev/null || pg_config --bindir)"
  ${como[@]+"${como[@]}"} "$b/pg_ctl" -D "$d/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$d" "$estado/pg.dir" "$estado/pg.bin"
fi
rm -rf "$estado"
echo parado
