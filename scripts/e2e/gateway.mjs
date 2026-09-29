// Gateway local no lugar do Kong do Supabase, só para teste:
//   /auth/v1/*        → Supabase Auth (gotrue) compilado do código
//   /rest/v1/rpc/:fn  → chamada da função no Postgres com o papel e as claims do JWT, como o PostgREST faz
//   /templates/*.html → modelos de e-mail de supabase/templates (o gotrue busca por URL)
//   /resend/emails    → imita a API do Resend e grava o e-mail
//   SMTP :2525        → recebe os e-mails do gotrue e grava
// Todos os e-mails vão para correio.jsonl ({ para, assunto, html, texto }).
import { createHmac, timingSafeEqual } from "node:crypto"
import { appendFileSync, readFileSync } from "node:fs"
import { createServer } from "node:http"
import { simpleParser } from "mailparser"
import pg from "pg"
import { SMTPServer } from "smtp-server"

const { JWT_SECRET, PGHOST, PGPORT, GOTRUE, TEMPLATES, CORREIO } = process.env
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
    const meta = await cliente.query("select p.proretset, p.prorettype = 'void'::regtype as void from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = $1", [fn])
    if (meta.rowCount === 0) {
      res.writeHead(404, { ...CORS, "content-type": "application/json" })
      return res.end(JSON.stringify({ code: "PGRST202", message: `função ${fn} não encontrada`, details: null, hint: null }))
    }
    const nomes = Object.keys(args).filter((k) => /^[a-z_]+$/.test(k))
    const chamada = `public.${fn}(${nomes.map((n, i) => `${n} => $${i + 1}`).join(", ")})`
    const valores = nomes.map((n) => (args[n] === null ? null : typeof args[n] === "object" ? JSON.stringify(args[n]) : String(args[n])))
    await cliente.query("begin")
    await cliente.query(`set local role ${papel}`)
    await cliente.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)])
    const { proretset, void: vazio } = meta.rows[0]
    const r = proretset ? await cliente.query(`select * from ${chamada}`, valores) : await cliente.query(`select ${chamada} as v`, valores)
    await cliente.query("commit")
    const dado = proretset ? r.rows : vazio ? null : r.rows[0]?.v ?? null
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

createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS)
      return res.end()
    }
    const url = new URL(req.url, "http://x")
    if (url.pathname.startsWith("/auth/v1")) return await repassar(req, res)
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/)
    if (m) return await rpc(req, res, m[1])
    const t = url.pathname.match(/^\/templates\/([\w-]+\.html)$/)
    if (t) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
      return res.end(readFileSync(`${TEMPLATES}/${t[1]}`))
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
    res.writeHead(404, CORS)
    res.end("{}")
  } catch (e) {
    console.error(e)
    res.writeHead(502, CORS)
    res.end("{}")
  }
}).listen(54321, "127.0.0.1", () => console.log("gateway em http://127.0.0.1:54321"))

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
