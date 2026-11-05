// A conta de demonstração (PD-231): cria as pessoas no Auth e aplica a semente (scripts/demo/semente.sql).
//
//   npm run demo:criar       cria ou recria tudo, com o dado terminando hoje
//   npm run demo:atualizar   o mesmo (rodar na manhã da gravação)
//   npm run demo:apagar      tira a empresa, o espaço e as pessoas da demonstração
//   node --import tsx scripts/demo/demo.ts sql   imprime a semente pronta para o execute_sql do Supabase
//
// Variáveis (no .env.local): SUPABASE_URL e SUPABASE_SECRET_KEY (o Auth), DEMO_EMAIL e DEMO_SENHA (o login) e
// DEMO_DB_URL (a conexão do Postgres para o psql; sem ela, use o comando `sql`). Nada disso é impresso.

import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js"

const aqui = dirname(fileURLToPath(import.meta.url))
const EMPRESA = "b415a000-0000-4000-8000-00000000d3e0"

/** A pessoa que entra e as 3 da equipe (o mesmo e-mail com +nome). */
const EQUIPE = [
  { mais: null, nome: "Júlia Campos" },
  { mais: "ana", nome: "Ana Ribeiro" },
  { mais: "lucas", nome: "Lucas Tavares" },
  { mais: "marina", nome: "Marina Costa" },
] as const

function exigir(nome: string): string {
  const v = process.env[nome]
  if (!v) throw new Error(`falta ${nome} no ambiente (.env.local)`)
  return v
}

const mais = (email: string, nome: string | null) => (nome ? email.replace("@", `+${nome}@`) : email)

async function todas(admin: SupabaseClient): Promise<User[]> {
  const lista: User[] = []
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    lista.push(...data.users)
    if (data.users.length < 1000) return lista
  }
}

/** `trocarSenha`: só no criar. No atualizar (manhã da gravação), trocar a senha derrubaria a sessão aberta. */
async function garantirPessoas(admin: SupabaseClient, email: string, senha: string, trocarSenha: boolean) {
  const existentes = await todas(admin)
  for (const p of EQUIPE) {
    const e = mais(email, p.mais)
    const achada = existentes.find((u) => u.email?.toLowerCase() === e.toLowerCase())
    // Só a pessoa principal entra; as da equipe ficam com uma senha que ninguém sabe.
    const password = p.mais ? crypto.randomUUID() + crypto.randomUUID() : senha
    if (achada) {
      if (!p.mais && trocarSenha) {
        const { error } = await admin.auth.admin.updateUserById(achada.id, { password })
        if (error) throw error
      }
      continue
    }
    const { error } = await admin.auth.admin.createUser({
      email: e,
      password,
      email_confirm: true,
      user_metadata: { nome: p.nome, termos_versao: "2026-09" },
    })
    if (error) throw error
    console.log(`criada no Auth: ${p.nome}`)
  }
}

/** O texto entre aspas para o SQL. */
const literal = (s: string) => `'${s.replace(/'/g, "''")}'`

/**
 * A semente com o e-mail logo depois do `begin`, na mesma transação (com o pooler de transação, uma linha antes dela
 * poderia ir para outra conexão). Sem psql (execute_sql), sai sem os comandos de barra.
 */
function semente(email: string, paraPsql: boolean): string {
  const bruta = readFileSync(join(aqui, "semente.sql"), "utf8").replace(/\r\n/g, "\n")
  const sql = bruta.replace("\nbegin;\n", `\nbegin;\nselect set_config('demo.email', ${literal(email)}, false);\n`)
  if (sql === bruta) throw new Error("a semente não tem a linha begin;")
  return paraPsql ? sql : sql.split("\n").filter((l) => !l.startsWith("\\")).join("\n")
}

/**
 * Nenhum dos 4 e-mails da demonstração pode ser de quem está numa empresa de verdade: trocar a senha, mexer no espaço
 * ou apagar a pessoa seria com alguém real. Para antes de tocar no Auth.
 */
function conferirQueEhDaDemonstracao(email: string) {
  const emails = EQUIPE.map((p) => literal(mais(email, p.mais).toLowerCase())).join(", ")
  psql(`do $$ begin
    if exists (select 1 from public.pessoas p join public.membros m on m.pessoa_id = p.id join public.empresas e on e.id = m.empresa_id
               where lower(p.email) in (${emails}) and not e.demonstracao)
       or exists (select 1 from public.pessoas p join public.espacos s on s.criado_por = p.id join public.empresas e on e.espaco_id = s.id
               where lower(p.email) in (${emails}) and not e.demonstracao) then
      raise exception 'DEMO_EMAIL é de uma pessoa com empresa de verdade: use um e-mail só para a demonstração';
    end if;
  end $$;`)
}

function psql(sql: string) {
  const r = spawnSync("psql", [exigir("DEMO_DB_URL"), "-X", "-q", "-v", "ON_ERROR_STOP=1", "-f", "-"], { input: sql, encoding: "utf8", stdio: ["pipe", "inherit", "inherit"] })
  if (r.error) throw r.error
  if (r.status !== 0) throw new Error(`psql saiu com ${r.status}`)
}

async function main() {
  const comando = process.argv[2]
  const email = exigir("DEMO_EMAIL")
  if (comando === "sql") {
    process.stdout.write(semente(email, false))
    return
  }
  const admin = createClient(exigir("SUPABASE_URL"), exigir("SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } })
  // Sem DEMO_DB_URL: só cria as pessoas no Auth (nunca troca a senha de quem já existe); a semente vai pelo execute_sql.
  if (comando === "pessoas") {
    await garantirPessoas(admin, email, exigir("DEMO_SENHA"), false)
    console.log("pessoas da demonstração no Auth")
    return
  }
  if (comando === "criar" || comando === "atualizar" || comando === "apagar") conferirQueEhDaDemonstracao(email)
  if (comando === "criar" || comando === "atualizar") {
    await garantirPessoas(admin, email, exigir("DEMO_SENHA"), comando === "criar")
    psql(semente(email, true))
    console.log("demonstração pronta: dado até hoje")
    return
  }
  if (comando === "apagar") {
    psql(`begin;
      delete from public.notificacoes where empresa_id = '${EMPRESA}';
      delete from public.empresas where id = '${EMPRESA}' and demonstracao;
      delete from public.espacos s where not exists (select 1 from public.empresas e where e.espaco_id = s.id)
        and s.criado_por = (select id from public.pessoas where lower(email) = lower(${literal(email)}));
      commit;`)
    const existentes = await todas(admin)
    for (const p of EQUIPE) {
      const u = existentes.find((x) => x.email?.toLowerCase() === mais(email, p.mais).toLowerCase())
      if (!u) continue
      const { error } = await admin.auth.admin.deleteUser(u.id)
      if (error) throw error
    }
    console.log("demonstração apagada")
    return
  }
  throw new Error("uso: demo.ts criar | atualizar | apagar | pessoas | sql")
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
