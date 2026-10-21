#!/usr/bin/env bash
# Sobe o ambiente de ponta a ponta: Postgres + Supabase Auth (gotrue) + gateway (no lugar do Kong e do PostgREST, com
# uma Meta e um OpenRouter de mentira) + API (server/) + Vite. App e API em $E2E_PORTA_WEB e $E2E_PORTA_API (padrão 5173 e
# 4111, as de desenvolvimento); Postgres 54329, gotrue 9999, gateway 54321 (e 54322 em TLS) e SMTP 2525 fixos: um e2e por
# máquina de cada vez. Logs em $E2E_CACHE/logs.
set -euo pipefail

e2e="$(cd "$(dirname "$0")" && pwd)"
raiz="$(cd "$e2e/../.." && pwd)"
. "$e2e/comum.sh"
mkdir -p "$aqui"
# Antes de tocar em qualquer arquivo do cache: com outro e2e de pé, nada dele é sobrescrito.
porta=54329
web=$E2E_PORTA_WEB api=$E2E_PORTA_API
# Porta ocupada (o `npm run dev` ou outro e2e) derrubaria o roteiro no meio: para antes, dizendo qual.
for p in $porta 9999 54321 54322 2525 $web $api; do
  ! ocupada "$p" ||
    { echo "porta $p ocupada: pare o que está nela (outro e2e, npm run dev) ou use E2E_PORTA_WEB e E2E_PORTA_API" >&2; exit 1; }
done
# De quem é o ambiente: o parar.sh do rodar.sh só derruba o que o próprio subir.sh dele levantou.
rm -rf "$estado"
mkdir -p "$estado"
echo "${E2E_DONO:-manual}" > "$estado/dono"
bin="$(pg_config --bindir)"
dados="$(mktemp -d /tmp/pg-e2e.XXXXXX)"
# Unix: também o socket na pasta do cluster. Windows: só TCP, caminhos C:/… e locale C (o C.UTF-8 não existe lá).
socket="-k $dados "
locale=C.UTF-8
if [ -n "$windows" ]; then
  e2e="$(cygpath -m "$e2e")" raiz="$(cygpath -m "$raiz")" dados="$(cygpath -m "$dados")"
  socket= locale=C
fi
echo "$dados" > "$estado/pg.dir"
# O parar.sh acha o pg_ctl por aqui, mesmo num terminal sem o Postgres no PATH.
echo "$bin" > "$estado/pg.bin"
logs="$aqui/logs"
export JWT_SECRET="segredo-de-teste-com-mais-de-32-caracteres-0123456789"

rm -rf "$logs" "$aqui/correio.jsonl"
mkdir -p "$logs"
touch "$aqui/correio.jsonl"
if [ ${#como[@]} -gt 0 ]; then chown postgres "$dados"; fi
# O processo de fundo, para o parar.sh. No Windows, a porta: o PID do Git Bash não é o do processo nativo.
guardar() { if [ -n "$windows" ]; then echo "$3" > "$estado/$2.porta"; else echo "$1" > "$estado/$2.pid"; fi; }

${como[@]+"${como[@]}"} "$bin/initdb" -D "$dados/data" -U postgres --auth=trust --encoding=UTF8 --locale=$locale >/dev/null
${como[@]+"${como[@]}"} "$bin/pg_ctl" -D "$dados/data" -l "$dados/pg.log" -w -o "$socket-c listen_addresses=127.0.0.1 -p $porta" start >/dev/null
psql_() { "$bin/psql" -h 127.0.0.1 -p "$porta" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 "$@"; }

# Papéis e privilégios padrão que o Supabase já traz.
psql_ <<'SQL'
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create schema auth;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
SQL

# Supabase Auth com o mesmo que o config.toml pede: e-mail confirmado, senha de 8 com letra e número, modelos em pt-BR.
export GOTRUE_API_HOST=127.0.0.1 PORT=9999
export API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1
export GOTRUE_SITE_URL=http://$E2E_HOST:$web
export GOTRUE_URI_ALLOW_LIST="http://$E2E_HOST:$web/**"
export GOTRUE_JWT_SECRET="$JWT_SECRET" GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role
export GOTRUE_DISABLE_SIGNUP=false GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_MAILER_AUTOCONFIRM=false
export GOTRUE_SMTP_HOST=127.0.0.1 GOTRUE_SMTP_PORT=2525 GOTRUE_SMTP_ADMIN_EMAIL=nao-responda@thegrowth.teste GOTRUE_SMTP_SENDER_NAME="The Growth" GOTRUE_SMTP_MAX_FREQUENCY=1s
export GOTRUE_MAILER_TEMPLATES_CONFIRMATION=http://127.0.0.1:54321/templates/confirmar.html
export GOTRUE_MAILER_TEMPLATES_RECOVERY=http://127.0.0.1:54321/templates/senha-nova.html
export GOTRUE_MAILER_SUBJECTS_CONFIRMATION="Confirme seu e-mail na The Growth"
export GOTRUE_MAILER_SUBJECTS_RECOVERY="Crie uma senha nova na The Growth"
export GOTRUE_PASSWORD_MIN_LENGTH=8
export GOTRUE_PASSWORD_REQUIRED_CHARACTERS="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789"
export GOTRUE_RATE_LIMIT_EMAIL_SENT=1000 GOTRUE_RATE_LIMIT_VERIFY=1000 GOTRUE_RATE_LIMIT_TOKEN_REFRESH=1000
export GOTRUE_LOG_LEVEL=warn
# Supabase Auth: migrations do próprio Auth (schema auth, auth.users, auth.uid()).
export GOTRUE_DB_DRIVER=postgres
export DATABASE_URL="postgres://postgres@127.0.0.1:$porta/postgres?sslmode=disable&search_path=auth"
export GOTRUE_DB_MIGRATIONS_PATH="$aqui/auth-src/migrations"
export GOTRUE_DB_NAMESPACE=auth
"$aqui/gotrue$exe" migrate > "$logs/gotrue-migrate.log" 2>&1

psql_ <<'SQL'
grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
SQL

for m in "$raiz"/supabase/migrations/*.sql; do psql_ -o /dev/null -f "$m"; done

# Chave publicável de teste: um JWT com papel anon, como a antiga chave "anon".
ANON_KEY=$(node -e '
const { createHmac } = require("crypto")
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")
const h = b({ alg: "HS256", typ: "JWT" }), p = b({ role: "anon", iss: "supabase", iat: 1700000000, exp: 2000000000 })
console.log(`${h}.${p}.${createHmac("sha256", process.env.JWT_SECRET).update(`${h}.${p}`).digest("base64url")}`)')
echo "$ANON_KEY" > "$aqui/anon.key"
# Chave secreta de teste (papel service_role): só o job e o token das fontes usam (fase 2).
SERVICE_KEY=$(node -e '
const { createHmac } = require("crypto")
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")
const h = b({ alg: "HS256", typ: "JWT" }), p = b({ role: "service_role", iss: "supabase", iat: 1700000000, exp: 2000000000 })
console.log(`${h}.${p}.${createHmac("sha256", process.env.JWT_SECRET).update(`${h}.${p}`).digest("base64url")}`)')
# Sem "/" nem "+" (o decodificador de base64 do Node aceita os dois alfabetos): no Windows, o Git Bash trata um valor que
# começa com "/" como caminho e o converte ao passar para o Node.
CHAVE_DOS_TOKENS=$(node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))')
echo "segredo-do-job-de-teste" > "$aqui/cron.secret"

# O gateway também em TLS (PD-160): o endereço da miniatura do criativo e a imagem da Meta só valem em https (o banco e a
# API recusam outro). Certificado de teste para 127.0.0.1, gerado uma vez por cache; a API confia nele
# (NODE_EXTRA_CA_CERTS) e o Chromium do roteiro ignora o aviso de certificado.
tls="$aqui/tls"
if [ ! -s "$tls/cert.pem" ] || [ ! -s "$tls/chave.pem" ]; then
  mkdir -p "$tls"
  MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=127.0.0.1" \
    -addext "subjectAltName=IP:127.0.0.1,DNS:localhost" -keyout "$tls/chave.pem" -out "$tls/cert.pem" > "$logs/tls.log" 2>&1 ||
    { echo "não deu para gerar o certificado de teste (openssl); veja $logs/tls.log" >&2; exit 1; }
fi

# Gateway (Kong local) e SMTP.
# Requisição lenta ou presa no gateway, na API e no vite preview vai para o log de cada um (lento.mjs).
export E2E_LOGS="$logs"
lento="--import=$(node -e 'console.log(require("url").pathToFileURL(process.argv[1]).href)' "$e2e/lento.mjs")"
E2E_NOME=gateway NODE_OPTIONS="$lento" PGHOST=127.0.0.1 PGPORT=$porta GOTRUE=http://127.0.0.1:9999 TEMPLATES="$raiz/supabase/templates" CORREIO="$aqui/correio.jsonl" \
  TLS_CERT="$tls/cert.pem" TLS_CHAVE="$tls/chave.pem" \
  nohup node "$e2e/gateway.mjs" > "$logs/gateway.log" 2>&1 &
guardar $! gateway 54321

nohup "$aqui/gotrue$exe" serve > "$logs/gotrue.log" 2>&1 &
guardar $! gotrue 9999

# API e Vite com as variáveis que a Vercel teria. OPENROUTER_API_KEY (a chave da plataforma) e IA_MODELO_PADRAO vazias,
# mesmo que o terminal tenha: a IA liga quando quem gerencia o espaço conecta o OpenRouter em Integrações (PD-088), como
# o roteiro faz, e o modelo é o padrão do código. A SearchAPI é a de mentira do gateway (PD-190 a PD-192); a DataForSEO
# fica desligada (o roteiro confere a Configuração pendente do SEO).
cd "$raiz"
# A API e o repasse de /api do Vite na porta do roteiro, mesmo que o .env.local da worktree tenha outra PORTA_API.
export PORTA_API=$api
# A API fala com o gateway em TLS (as miniaturas saem com o endereço https do Storage, como em produção).
SUPABASE_URL=https://127.0.0.1:54322 NODE_EXTRA_CA_CERTS="$tls/cert.pem" SUPABASE_PUBLISHABLE_KEY="$ANON_KEY" RESEND_API_KEY=resend-de-teste RESEND_API_URL=http://127.0.0.1:54321/resend/emails \
  EMAIL_REMETENTE="The Growth <convites@thegrowth.teste>" APP_URL=http://$E2E_HOST:$web \
  SUPABASE_SECRET_KEY="$SERVICE_KEY" CHAVE_DOS_TOKENS="$CHAVE_DOS_TOKENS" CRON_SECRET="$(cat "$aqui/cron.secret")" \
  META_APP_ID=app-de-teste META_APP_SECRET=segredo-da-meta META_GRAPH_URL=http://127.0.0.1:54321/meta/graph META_DIALOG_URL=http://127.0.0.1:54321/meta/dialog \
  OPENROUTER_BASE_URL=http://127.0.0.1:54321/openrouter/api/v1 OPENROUTER_AUTH_URL=http://127.0.0.1:54321/openrouter/auth OPENROUTER_API_KEY= IA_MODELO_PADRAO= \
  EMAIL_DOS_PEDIDOS=time@thegrowth.teste \
  SEARCHAPI_API_KEY=searchapi-de-teste SEARCHAPI_URL=http://127.0.0.1:54321/searchapi/api/v1/search DATAFORSEO_LOGIN= DATAFORSEO_PASSWORD= \
  E2E_NOME=api NODE_OPTIONS="$lento" nohup node --import tsx server/dev.ts > "$logs/api.log" 2>&1 &
guardar $! api $api
# O app é o build de produção (o que vai para a Vercel), servido pelo `vite preview` com o mesmo repasse de /api.
# O servidor de desenvolvimento reempacota dependências no meio do roteiro e recarrega a página.
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_PUBLISHABLE_KEY="$ANON_KEY" URL_TERMOS=https://thegrowth.teste/termos URL_PRIVACIDADE=https://thegrowth.teste/privacidade \
  npx vite build --sourcemap --outDir "$aqui/dist" --emptyOutDir > "$logs/build.log" 2>&1
E2E_NOME=vite NODE_OPTIONS="$lento" nohup npx vite preview --outDir "$aqui/dist" --port $web --strictPort --host $E2E_HOST > "$logs/vite.log" 2>&1 &
guardar $! vite $web

for i in $(seq 1 60); do
  if curl -sf http://127.0.0.1:54321/auth/v1/health >/dev/null && curl -sfk https://127.0.0.1:54322/auth/v1/health >/dev/null && curl -sf http://$E2E_HOST:$api/api/saude >/dev/null && curl -sf http://$E2E_HOST:$web/ >/dev/null; then
    echo "pronto: app http://$E2E_HOST:$web · api :$api · gateway :54321 (TLS :54322)"
    exit 0
  fi
  sleep 1
done
echo "não subiu; veja $logs" >&2
exit 1
