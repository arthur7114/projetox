#!/usr/bin/env bash
# npm run e2e: compila o Auth (uma vez), sobe o ambiente, roda o roteiro no navegador e derruba tudo.
set -euo pipefail
e2e="$(cd "$(dirname "$0")" && pwd)"
# E2E_CACHE e E2E_CHROMIUM também para o roteiro (no Windows, o caminho C:/… e o Chrome ou o Edge da máquina).
. "$e2e/comum.sh"
"$e2e/preparar-auth.sh"
trap '"$e2e/parar.sh" >/dev/null' EXIT
"$e2e/subir.sh"
node "$e2e/conta.e2e.mjs"
