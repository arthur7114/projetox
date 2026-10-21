#!/usr/bin/env bash
# npm run e2e: compila o Auth (uma vez), sobe o ambiente, roda o roteiro no navegador e derruba tudo.
set -euo pipefail
e2e="$(cd "$(dirname "$0")" && pwd)"
# E2E_CACHE e E2E_CHROMIUM também para o roteiro (no Windows, o caminho C:/… e o Chrome ou o Edge da máquina).
. "$e2e/comum.sh"
# Node 24, como a produção (Vercel). No Node 22 (undici 6), quando o coletor de lixo recolhe o clone do Request que o
# Mastra lê antes das rotas (c.req.raw.clone().json()), o corpo do original se perde e a API responde 500 "Body is
# unusable" num POST qualquer, ao acaso.
if [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 24 ]; then
  echo "o e2e precisa do Node 24, o da produção (este é o $(node --version)): ver scripts/e2e/README.md" >&2
  exit 1
fi
mkdir -p "$aqui"
# Um e2e por máquina: as portas fixas e a pasta de cache são as mesmas para todas as worktrees. Quem chega depois
# espera, em vez de falhar e derrubar o ambiente de quem está rodando. A trava de um processo que já morreu (sessão
# encerrada à força, sem o trap) é retomada, e o ambiente que ele deixou de pé, só ele, é derrubado antes.
espera=0
until mkdir "$trava" 2>/dev/null; do
  dono="$(cat "$trava/dono" 2>/dev/null || true)"
  # Sem dono há mais de 1 min: o processo morreu entre criar a trava e gravar o dono.
  [ -z "$dono" ] && [ -n "$(find "$trava" -maxdepth 0 -mmin +1 2>/dev/null)" ] && dono=0
  if [ -n "$dono" ] && ! kill -0 "$dono" 2>/dev/null; then
    echo "a trava era do processo $dono, que já morreu: derrubo o que ele deixou e sigo" >&2
    E2E_DONO="$dono" E2E_CACHE="$(cat "$trava/cache" 2>/dev/null || echo "$aqui")" "$e2e/parar.sh" >/dev/null 2>&1 || true
    rm -rf "$trava"
    continue
  fi
  [ $espera = 0 ] && echo "outro e2e está rodando nesta máquina (processo ${dono:-?}); esperando…" >&2
  espera=$((espera + 5))
  [ $espera -gt 1800 ] && { echo "desisti depois de 30 min esperando o outro e2e" >&2; exit 1; }
  sleep 5
done
echo "$aqui" > "$trava/cache"
echo $$ > "$trava/dono"
export E2E_DONO=$$
trap 'rm -rf "$trava"' EXIT
# Quem roda o e2e sem a trava (versão antiga do script) também ocupa as portas fixas: espera elas vagarem.
espera=0
while p="$(for p in 54329 9999 54321 54322 2525; do if ocupada $p; then echo $p; break; fi; done)"; [ -n "$p" ]; do
  [ $espera = 0 ] && echo "porta $p ocupada (outro e2e?); esperando…" >&2
  espera=$((espera + 5))
  [ $espera -gt 1800 ] && { echo "desisti depois de 30 min esperando a porta $p" >&2; exit 1; }
  sleep 5
done
"$e2e/preparar-auth.sh"
trap '"$e2e/parar.sh" >/dev/null; rm -rf "$trava"' EXIT
"$e2e/subir.sh"
node "$e2e/conta.e2e.mjs"
