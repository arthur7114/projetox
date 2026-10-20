#!/usr/bin/env bash
# npm run e2e: compila o Auth (uma vez), sobe o ambiente, roda o roteiro no navegador e derruba tudo.
set -euo pipefail
e2e="$(cd "$(dirname "$0")" && pwd)"
# E2E_CACHE e E2E_CHROMIUM também para o roteiro (no Windows, o caminho C:/… e o Chrome ou o Edge da máquina).
. "$e2e/comum.sh"
mkdir -p "$aqui"
# Um e2e por máquina: as portas fixas e a pasta de cache são as mesmas para todas as worktrees. Quem chega depois
# espera, em vez de falhar e derrubar o ambiente de quem está rodando. A trava de um processo que já morreu é retomada.
espera=0
until mkdir "$aqui/trava" 2>/dev/null; do
  dono="$(cat "$aqui/trava/dono" 2>/dev/null || true)"
  if [ -n "$dono" ] && ! kill -0 "$dono" 2>/dev/null; then rm -rf "$aqui/trava"; continue; fi
  [ $espera = 0 ] && echo "outro e2e está rodando nesta máquina (processo ${dono:-?}); esperando…" >&2
  espera=$((espera + 5))
  [ $espera -gt 1800 ] && { echo "desisti depois de 30 min esperando o outro e2e" >&2; exit 1; }
  sleep 5
done
echo $$ > "$aqui/trava/dono"
export E2E_DONO=$$
trap 'rm -rf "$aqui/trava"' EXIT
"$e2e/preparar-auth.sh"
trap '"$e2e/parar.sh" >/dev/null; rm -rf "$aqui/trava"' EXIT
"$e2e/subir.sh"
node "$e2e/conta.e2e.mjs"
