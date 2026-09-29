#!/usr/bin/env bash
# Compila o Supabase Auth (gotrue) do código, pelo proxy de módulos do Go, numa pasta de cache fora do repositório.
# Uma vez por máquina (~5 min). Versão fixa: o Auth do Supabase de 22/09/2026 (commit ce9a8eee0cc0).
set -euo pipefail

cache="${E2E_CACHE:-/tmp/thegrowth-e2e}"
versao="v1.11.1-0.20260922104245-ce9a8eee0cc0"
commit="${versao##*-}"
[ -x "$cache/gotrue" ] && [ -d "$cache/auth-src/migrations" ] && exit 0
command -v go >/dev/null || { echo "precisa do Go (go.dev/dl)" >&2; exit 1; }

mkdir -p "$cache"
export GOPATH="$cache/gopath" GOMODCACHE="$cache/gopath/pkg/mod" GOFLAGS=-mod=mod
dir() { go mod download -json "$1" | grep '"Dir"' | cut -d'"' -f4; }
rm -rf "$cache/auth-src"
cp -r "$(dir "github.com/supabase/auth@$versao")" "$cache/auth-src"
# O go.mod troca o godotenv por um fork interno que o módulo publicado não traz junto: vem pelo mesmo commit.
mkdir -p "$cache/auth-src/internal/forks"
cp -r "$(dir "github.com/supabase/auth/internal/forks/godotenv@$commit")" "$cache/auth-src/internal/forks/godotenv"
chmod -R u+w "$cache/auth-src"
(cd "$cache/auth-src" && go build -o "$cache/gotrue" .)
echo "Supabase Auth em $cache/gotrue"
