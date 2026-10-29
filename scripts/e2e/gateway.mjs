// Gateway local no lugar do Kong do Supabase, só para teste:
//   /auth/v1/*        → Supabase Auth (gotrue) compilado do código
//   /rest/v1/rpc/:fn  → chamada da função no Postgres com o papel e as claims do JWT, como o PostgREST faz
//   /templates/*.html → modelos de e-mail de supabase/templates (o gotrue busca por URL)
//   /resend/emails    → imita a API do Resend e grava o e-mail (/batch: o lote dos relatórios, um por pessoa)
//   /meta/dialog/*    → login da Meta de mentira (Permitir ou Cancelar)
//   /meta/graph/*     → Graph API da Meta de mentira: token, contas, campanhas, conjuntos, anúncios e métricas
//   /openrouter/*     → OpenRouter de mentira (PD-088): login com PKCE, troca do código, conferência da chave colada e
//                       Chat Completions (Copiloto, leitura do achado e Insights)
//   /searchapi/*      → SearchAPI de mentira (PD-190 a PD-192): as bibliotecas de anúncios da Meta, do Google e do LinkedIn
//                       com o cenário do concorrente do roteiro; /searchapi/registro devolve as chamadas
//   /storage/v1/*     → o Storage do Supabase, só o que a API usa: a sincronização sobe a miniatura do criativo
//                       (POST/PUT com a chave secreta, em memória) e a tela abre pelo endereço público (PD-107 · PD-160)
//   HTTPS :54322      → o mesmo gateway em TLS, com o certificado de teste do subir.sh: a API fala com ele, para o
//                       endereço da miniatura e a imagem da Meta de mentira serem https como em produção
//   /teste/*          → controle do roteiro: falhas da Meta, fila vencida, o minuto entre dois "Gerar agora", contagens
//                       do banco e a medição da IA
//   SMTP :2525        → recebe os e-mails do gotrue e grava
// Todos os e-mails vão para correio.jsonl ({ para, assunto, html, texto }).
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto"
import { appendFileSync, readFileSync } from "node:fs"
import { createServer } from "node:http"
import { createServer as createHttpsServer } from "node:https"
import { simpleParser } from "mailparser"
import pg from "pg"
import { SMTPServer } from "smtp-server"

import { meta } from "./meta-falsa.mjs"
import { openrouter } from "./openrouter-falsa.mjs"
import { searchapi } from "./searchapi-falsa.mjs"

const { JWT_SECRET, PGHOST, PGPORT, GOTRUE, TEMPLATES, CORREIO, TLS_CERT, TLS_CHAVE } = process.env
// `date` como o PostgREST devolve ("2026-09-29"), não como Date do JavaScript.
pg.types.setTypeParser(1082, (v) => v)
const pool = new pg.Pool({ host: PGHOST, port: Number(PGPORT), user: "postgres", database: "postgres", max: 8 })

const b64 = (s) => Buffer.from(s, "base64url")
function verificar(token) {
  const [h, p, sig] = token.split(".")
  if (!h || !p || !sig) return null
  const esperado = createHmac("sha256", JWT_SECRET).update(`${h}.${p}`).digest()
  const recebido = b64(sig)
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null
  const claims = JSON.parse(b64(p).toString())
  if (claims.exp && claims.exp * 1000 < Date.now()) return null
  return claims
}

function guardar(email) {
  appendFileSync(CORREIO, JSON.stringify({ ...email, quando: new Date().toISOString() }) + "\n")
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version, prefer, accept-profile, content-profile",
  "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "access-control-expose-headers": "content-range, x-supabase-api-version",
}

async function corpo(req) {
  let b = ""
  for await (const c of req) b += c
  return b
}

async function bytes(req) {
  const partes = []
  for await (const c of req) partes.push(c)
  return Buffer.concat(partes)
}

// O Storage (só o bucket público dos criativos): "bucket/caminho" → { tipo, bytes }, em memória.
const arquivos = new Map()
async function storage(req, res, publico, bucket, caminho) {
  const chave = `${bucket}/${caminho}`
  if (!publico && (req.method === "POST" || req.method === "PUT")) {
    const claims = verificar(req.headers.authorization?.replace(/^Bearer\s+/i, "") ?? "")
    if (claims?.role !== "service_role") {
      res.writeHead(403, { ...CORS, "content-type": "application/json" })
      return res.end(JSON.stringify({ statusCode: "403", error: "Unauthorized", message: "só a chave secreta escreve" }))
    }
    if (req.method === "POST" && arquivos.has(chave) && req.headers["x-upsert"] !== "true") {
      res.writeHead(400, { ...CORS, "content-type": "application/json" })
      return res.end(JSON.stringify({ statusCode: "409", error: "Duplicate", message: "The resource already exists" }))
    }
    arquivos.set(chave, { tipo: req.headers["content-type"] ?? "application/octet-stream", bytes: await bytes(req) })
    res.writeHead(200, { ...CORS, "content-type": "application/json" })
    return res.end(JSON.stringify({ Id: randomUUID(), Key: chave }))
  }
  const a = publico && ["GET", "HEAD"].includes(req.method) ? arquivos.get(chave) : null
  if (!a) {
    res.writeHead(404, { ...CORS, "content-type": "application/json" })
    return res.end(JSON.stringify({ statusCode: "404", error: "not_found", message: "Object not found" }))
  }
  res.writeHead(200, { ...CORS, "content-type": a.tipo, "content-length": a.bytes.length, "cache-control": "max-age=60" })
  res.end(req.method === "HEAD" ? undefined : a.bytes)
}

async function rpc(req, res, fn) {
  const auth = req.headers.authorization?.replace(/^Bearer\s+/i, "")
  const claims = auth ? verificar(auth) : { role: "anon" }
  if (!claims) {
    res.writeHead(401, { ...CORS, "content-type": "application/json" })
    return res.end(JSON.stringify({ code: "PGRST301", message: "JWT inválido", details: null, hint: null }))
  }
  const papel = ["anon", "authenticated", "service_role"].includes(claims.role) ? claims.role : "anon"
  const args = JSON.parse((await corpo(req)) || "{}")
  const cliente = await pool.connect()
  try {
    const info = await cliente.query(
      `select p.proretset, p.prorettype = 'void'::regtype as void, p.proargnames as nomes,
              array(select format_type(t, null) from unnest(p.proargtypes) t) as tipos
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = $1`,
      [fn]
    )
    if (info.rowCount === 0) {
      res.writeHead(404, { ...CORS, "content-type": "application/json" })
      return res.end(JSON.stringify({ code: "PGRST202", message: `função ${fn} não encontrada`, details: null, hint: null }))
    }
    const nomes = Object.keys(args).filter((k) => /^[a-z_][a-z0-9_]*$/.test(k))
    const chamada = `public.${fn}(${nomes.map((n, i) => `${n} => $${i + 1}`).join(", ")})`
    // Como o PostgREST: lista vira array do Postgres quando o parâmetro é array, e JSON quando é jsonb.
    const tipoDe = Object.fromEntries((info.rows[0].nomes ?? []).map((n, i) => [n, info.rows[0].tipos[i]]))
    const valores = nomes.map((n) => {
      const v = args[n]
      if (v === null || v === undefined) return null
      if (tipoDe[n]?.endsWith("[]")) return v
      return typeof v === "object" ? JSON.stringify(v) : String(v)
    })
    await cliente.query("begin")
    await cliente.query(`set local role ${papel}`)
    await cliente.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)])
    const { proretset, void: vazio } = info.rows[0]
    const r = proretset ? await cliente.query(`select * from ${chamada}`, valores) : await cliente.query(`select ${chamada} as v`, valores)
    await cliente.query("commit")
    const dado = proretset ? r.rows : vazio ? null : r.rows[0]?.v ?? null
    // Diagnóstico: a /api/eu de quem está logado sem nenhuma empresa leva o app à Configuração inicial (PD-087).
    if (fn === "eu" && papel === "authenticated" && !dado?.espacos?.some((e) => e.empresas.length > 0)) console.log("eu sem empresa", claims.sub, JSON.stringify(dado))
    res.writeHead(200, { ...CORS, "content-type": "application/json" })
    res.end(JSON.stringify(dado))
  } catch (e) {
    await cliente.query("rollback").catch(() => {})
    const status = e.code === "42501" ? (papel === "anon" ? 401 : 403) : 400
    res.writeHead(status, { ...CORS, "content-type": "application/json" })
    res.end(JSON.stringify({ code: e.code, message: e.message, details: e.detail ?? null, hint: e.hint ?? null }))
  } finally {
    cliente.release()
  }
}

async function repassar(req, res) {
  const destino = new URL(req.url.replace(/^\/auth\/v1/, "") || "/", GOTRUE)
  const headers = { ...req.headers }
  delete headers.host
  const b = ["GET", "HEAD"].includes(req.method) ? undefined : await corpo(req)
  const r = await fetch(destino, { method: req.method, headers, body: b, redirect: "manual" })
  const saida = { ...CORS }
  r.headers.forEach((v, k) => {
    if (!["content-encoding", "content-length", "transfer-encoding", "connection"].includes(k) && !k.startsWith("access-control-")) saida[k] = v
  })
  res.writeHead(r.status, saida)
  res.end(Buffer.from(await r.arrayBuffer()))
}

async function atender(req, res) {
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS)
      return res.end()
    }
    const url = new URL(req.url, "http://x")
    if (url.pathname.startsWith("/auth/v1")) return await repassar(req, res)
    const so = url.pathname.match(/^\/storage\/v1\/object\/(public\/)?([\w-]+)\/(.+)$/)
    if (so) return await storage(req, res, !!so[1], so[2], decodeURIComponent(so[3]))
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/)
    if (m) return await rpc(req, res, m[1])
    const t = url.pathname.match(/^\/templates\/([\w-]+\.html)$/)
    if (t) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
      return res.end(readFileSync(`${TEMPLATES}/${t[1]}`))
    }
    if (url.pathname.startsWith("/meta/")) return meta(req, res, url, await corpo(req))
    if (url.pathname.startsWith("/openrouter/")) return openrouter(req, res, url, await corpo(req))
    if (url.pathname.startsWith("/searchapi/")) return searchapi(req, res, url)
    if (url.pathname === "/teste/vencer" && req.method === "POST") {
      const corpoDoTeste = await corpo(req)
      // Fila vencida: o job da próxima chamada pega a conexão (no lugar de esperar o dia seguinte). Antes, espera a
      // rodada em andamento (prazo da fila nos próximos minutos) terminar, como o tempo passando de verdade.
      for (let i = 0; i < 40; i++) {
        const { rows } = await pool.query("select count(*)::int n from public.conexoes where proxima_sincronizacao_em between now() and now() + interval '6 minutes'")
        if (!rows[0].n) break
        await new Promise((r) => setTimeout(r, 500))
      }
      // `{ revisao: true }`: e a última revisão de 28 dias ficou para trás (passou um dia).
      const { revisao } = JSON.parse(corpoDoTeste || "{}")
      await pool.query(
        `update public.conexoes set proxima_sincronizacao_em = now()${revisao ? ", revisada_em = now() - interval '21 hours'" : ""}
         where estado in ('primeira_sincronizacao', 'ativa', 'erro')`
      )
      res.writeHead(200, { "content-type": "application/json" })
      return res.end("{}")
    }
    if (url.pathname === "/teste/contagem") {
      const r = await pool.query(`select
        (select coalesce(jsonb_object_agg(conta_id, n), '{}') from (select conta_id, count(*) n from public.midia_dias group by conta_id) d) as dias,
        (select count(*) from public.midia_entidades)::int as entidades,
        (select count(*) from public.midia_entidades where status is null)::int as so_nome,
        (select min(dia)::text from public.midia_dias) as primeiro_dia,
        (select count(*) from interno.tokens_das_fontes where cifrado like 'v1.%' and cifrado not like '%token-%')::int as tokens_cifrados,
        (select count(*) from interno.chaves_da_ia where cifrado like 'v2.%' and cifrado not like '%sk-or-%')::int as chaves_da_ia_cifradas,
        (select count(*) from public.midia_entidades where nivel = 'anuncio' and miniatura_url like 'https://%/storage/v1/object/public/criativos/%')::int as miniaturas,
        (select coalesce(jsonb_object_agg(id_externo, miniatura_formato), '{}') from public.midia_entidades where nivel = 'anuncio' and miniatura_formato is not null) as formatos`)
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ ...r.rows[0], arquivos: [...arquivos.keys()].filter((k) => k.startsWith("criativos/")).length }))
    }
    // O estado de 20/10 em produção (PD-160): anúncios importados antes de a cópia das miniaturas existir, sem nenhuma.
    if (url.pathname === "/teste/sem-miniaturas" && req.method === "POST") {
      const r = await pool.query(
        "update public.midia_entidades set criativo_meta_id = null, miniatura_url = null, miniatura_formato = null, miniatura_em = null, miniatura_tentada_em = null where nivel = 'anuncio'"
      )
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ anuncios: r.rowCount }))
    }
    // "Gerar agora" de uma pessoa vale uma vez por minuto em cada relatório (`relatorio_iniciar` › reenvio_recente): as
    // execuções ficam um minuto mais velhas, como o tempo passando.
    if (url.pathname === "/teste/passar-um-minuto" && req.method === "POST") {
      await pool.query("update public.relatorio_execucoes set iniciada_em = iniciada_em - interval '61 seconds', concluida_em = concluida_em - interval '61 seconds'")
      res.writeHead(200, { "content-type": "application/json" })
      return res.end("{}")
    }
    // A agenda dos relatórios (L-018): o relatório com esse nome fica vencido, como se a hora dele tivesse chegado.
    if (url.pathname === "/teste/vencer-relatorio" && req.method === "POST") {
      const { nome } = JSON.parse((await corpo(req)) || "{}")
      const r = await pool.query("update public.relatorios set proxima_em = now() - interval '1 minute' where nome = $1 and ativo and agenda is not null", [nome])
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ vencidos: r.rowCount }))
    }
    if (url.pathname === "/teste/proxima-do-relatorio") {
      const r = await pool.query("select proxima_em > now() as futura, (select count(*)::int from public.relatorio_execucoes x where x.relatorio_id = r.id) as execucoes from public.relatorios r where nome = $1 limit 1", [url.searchParams.get("nome")])
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify(r.rows[0] ?? null))
    }
    // Medição da IA (PD-084): execuções e créditos por funcionalidade.
    if (url.pathname === "/teste/uso") {
      const r = await pool.query(`select coalesce(jsonb_object_agg(funcionalidade, jsonb_build_object('n', n, 'creditos', c, 'custo', custo)), '{}') as uso
        from (select funcionalidade, count(*)::int n, sum(creditos)::int c, sum(custo_usd)::float custo from interno.uso_da_ia group by 1) x`)
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify(r.rows[0].uso))
    }
    if (url.pathname === "/resend/emails" && req.method === "POST") {
      if (req.headers.authorization !== "Bearer resend-de-teste") {
        res.writeHead(401)
        return res.end("{}")
      }
      const e = JSON.parse(await corpo(req))
      guardar({ via: "resend", de: e.from, para: e.to[0], assunto: e.subject, html: e.html, texto: e.text })
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ id: "teste" }))
    }
    // O lote dos relatórios (server/email.ts › enviarRelatorios): um e-mail por pessoa na mesma chamada, com a chave de
    // idempotência da execução, como o Resend.
    if (url.pathname === "/resend/emails/batch" && req.method === "POST") {
      if (req.headers.authorization !== "Bearer resend-de-teste") {
        res.writeHead(401)
        return res.end("{}")
      }
      const lote = JSON.parse(await corpo(req))
      for (const e of lote) guardar({ via: "resend-lote", de: e.from, para: e.to[0], assunto: e.subject, html: e.html, texto: e.text, sair: e.headers?.["List-Unsubscribe"] ?? null, chave: req.headers["idempotency-key"] ?? null })
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ data: lote.map((_, i) => ({ id: `teste-lote-${i}` })) }))
    }
    res.writeHead(404, CORS)
    res.end("{}")
  } catch (e) {
    console.error(e)
    res.writeHead(502, CORS)
    res.end("{}")
  }
}

createServer(atender).listen(54321, "127.0.0.1", () => console.log("gateway em http://127.0.0.1:54321"))
if (TLS_CERT && TLS_CHAVE)
  createHttpsServer({ cert: readFileSync(TLS_CERT), key: readFileSync(TLS_CHAVE) }, atender).listen(54322, "127.0.0.1", () => console.log("gateway em https://127.0.0.1:54322"))

new SMTPServer({
  authOptional: true,
  disabledCommands: ["STARTTLS"],
  onData(stream, _session, callback) {
    simpleParser(stream)
      .then((m) => {
        guardar({ via: "smtp", de: m.from?.text, para: m.to?.value?.[0]?.address, assunto: m.subject, html: m.html || "", texto: m.text || "" })
        callback()
      })
      .catch(callback)
  },
}).listen(2525, "127.0.0.1", () => console.log("smtp em 127.0.0.1:2525"))
