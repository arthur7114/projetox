// A conta de demonstração (PD-231): cria as pessoas no Auth e aplica a semente (scripts/demo/semente.sql).
//
//   npm run demo:criar       cria ou recria tudo, com o dado terminando hoje
//   npm run demo:atualizar   o mesmo (rodar na manhã da gravação)
//   npm run demo:apagar      tira a empresa (e, com um dono só da demonstração, o espaço e as pessoas)
//   node --import tsx scripts/demo/demo.ts pessoas   só cria as pessoas no Auth (sem DEMO_DB_URL)
//   node --import tsx scripts/demo/demo.ts sql       imprime a semente pronta para o execute_sql do Supabase
//
// Variáveis (no .env.local; nada disso é impresso):
//   SUPABASE_URL e SUPABASE_SECRET_KEY   o Auth
//   DEMO_EMAIL                           o dono da empresa
//   DEMO_DONO=existente                  o dono é uma conta de verdade: a empresa entra no espaço dele, ao lado das
//                                        outras, e o login dele nunca é criado, trocado nem apagado
//   DEMO_SENHA                           a senha do dono, só quando ele é uma conta da demonstração
//   DEMO_EQUIPE_EMAIL                    a base dos e-mails da equipe (+ana, +lucas, +marina); sem ela, o DEMO_EMAIL
//   DEMO_DB_URL                          a conexão do Postgres para o psql; sem ela, use `pessoas` e `sql`

import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js"

const aqui = dirname(fileURLToPath(import.meta.url))
const EMPRESA = "b415a000-0000-4000-8000-00000000d3e0"

/** O dono (quando é da demonstração) e as 3 pessoas da equipe. */
const DONO = { nome: "Júlia Campos" }
const EQUIPE = [
  { mais: "ana", nome: "Ana Ribeiro" },
  { mais: "lucas", nome: "Lucas Tavares" },
  { mais: "marina", nome: "Marina Costa" },
] as const

type Config = { email: string; equipe: string; donoExistente: boolean }

function exigir(nome: string): string {
  const v = process.env[nome]
  if (!v) throw new Error(`falta ${nome} no ambiente (.env.local)`)
  return v
}

function config(): Config {
  const email = exigir("DEMO_EMAIL")
  return { email, equipe: process.env.DEMO_EQUIPE_EMAIL?.trim() || email, donoExistente: process.env.DEMO_DONO === "existente" }
}

const mais = (email: string, nome: string) => email.replace("@", `+${nome}@`)

/** Os e-mails que o script cria, troca ou apaga: o do dono só quando ele é da demonstração. */
const daDemonstracao = (c: Config) => [...(c.donoExistente ? [] : [c.email]), ...EQUIPE.map((p) => mais(c.equipe, p.mais))]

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
async function garantirPessoas(admin: SupabaseClient, c: Config, trocarSenha: boolean) {
  const existentes = await todas(admin)
  const pessoas = [...(c.donoExistente ? [] : [{ email: c.email, nome: DONO.nome, entra: true }]), ...EQUIPE.map((p) => ({ email: mais(c.equipe, p.mais), nome: p.nome, entra: false }))]
  if (c.donoExistente && !existentes.some((u) => u.email?.toLowerCase() === c.email.toLowerCase())) throw new Error("DEMO_DONO=existente, mas o DEMO_EMAIL não existe no Auth")
  for (const p of pessoas) {
    const achada = existentes.find((u) => u.email?.toLowerCase() === p.email.toLowerCase())
    // Só o dono da demonstração entra; as da equipe ficam com uma senha que ninguém sabe.
    const password = p.entra ? exigir("DEMO_SENHA") : crypto.randomUUID() + crypto.randomUUID()
    if (achada) {
      if (p.entra && trocarSenha) {
        const { error } = await admin.auth.admin.updateUserById(achada.id, { password })
        if (error) throw error
      }
      continue
    }
    const { error } = await admin.auth.admin.createUser({ email: p.email, password, email_confirm: true, user_metadata: { nome: p.nome, termos_versao: "2026-09" } })
    if (error) throw error
    console.log(`criada no Auth: ${p.nome}`)
  }
}

/** O texto entre aspas para o SQL. */
const literal = (s: string) => `'${s.replace(/'/g, "''")}'`

/**
 * A semente com os parâmetros logo depois do `begin`, na mesma transação (com o pooler de transação, uma linha antes
 * dela poderia ir para outra conexão). Sem psql (execute_sql), sai sem os comandos de barra.
 */
function semente(c: Config, paraPsql: boolean): string {
  const bruta = readFileSync(join(aqui, "semente.sql"), "utf8").replace(/\r\n/g, "\n")
  const params = [
    `select set_config('demo.email', ${literal(c.email)}, false);`,
    `select set_config('demo.equipe', ${literal(c.equipe)}, false);`,
    `select set_config('demo.dono', ${literal(c.donoExistente ? "existente" : "")}, false);`,
  ].join("\n")
  const sql = bruta.replace("\nbegin;\n", `\nbegin;\n${params}\n`)
  if (sql === bruta) throw new Error("a semente não tem a linha begin;")
  return paraPsql ? sql : sql.split("\n").filter((l) => !l.startsWith("\\")).join("\n")
}

/**
 * Nenhum e-mail que o script cria, troca ou apaga pode ser de quem está numa empresa de verdade (com o dono existente,
 * só os da equipe entram nessa conta). Para antes de tocar no Auth.
 */
function conferirQueEhDaDemonstracao(c: Config) {
  const emails = daDemonstracao(c)
    .map((e) => literal(e.toLowerCase()))
    .join(", ")
  psql(`do $$ begin
    if exists (select 1 from public.pessoas p join public.membros m on m.pessoa_id = p.id join public.empresas e on e.id = m.empresa_id
               where lower(p.email) in (${emails}) and not e.demonstracao)
       or exists (select 1 from public.pessoas p join public.espacos s on s.criado_por = p.id join public.empresas e on e.espaco_id = s.id
               where lower(p.email) in (${emails}) and not e.demonstracao) then
      raise exception 'um e-mail da demonstração é de uma pessoa com empresa de verdade: use e-mails só para a demonstração';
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
  const c = config()
  if (comando === "sql") {
    process.stdout.write(semente(c, false))
    return
  }
  const admin = createClient(exigir("SUPABASE_URL"), exigir("SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } })
  // Sem DEMO_DB_URL: só cria as pessoas no Auth (nunca troca a senha de quem já existe); a semente vai pelo execute_sql.
  if (comando === "pessoas") {
    await garantirPessoas(admin, c, false)
    console.log("pessoas da demonstração no Auth")
    return
  }
  if (comando === "criar" || comando === "atualizar" || comando === "apagar") conferirQueEhDaDemonstracao(c)
  if (comando === "criar" || comando === "atualizar") {
    await garantirPessoas(admin, c, comando === "criar")
    psql(semente(c, true))
    console.log("demonstração pronta: dado até hoje")
    return
  }
  if (comando === "apagar") {
    // Com o dono existente, só a empresa sai: o espaço dele tem as outras empresas e o login dele fica.
    psql(`begin;
      delete from public.notificacoes where empresa_id = '${EMPRESA}';
      delete from public.empresas where id = '${EMPRESA}' and demonstracao;
      ${
        c.donoExistente
          ? ""
          : `delete from public.espacos s where not exists (select 1 from public.empresas e where e.espaco_id = s.id)
        and s.criado_por = (select id from public.pessoas where lower(email) = lower(${literal(c.email)}));`
      }
      commit;`)
    const existentes = await todas(admin)
    for (const e of daDemonstracao(c)) {
      const u = existentes.find((x) => x.email?.toLowerCase() === e.toLowerCase())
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
