import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import type { AppDaApi } from "../tipos.js"

// Anexos de imagem nas conversas (PD-089): o print do Gerenciador de Anúncios que a pessoa manda à IA.
//
//   POST /api/empresas/:id/anexos     { tipo, nome, base64 } → { id }   (a tela já reduziu a imagem)
//   GET  /api/anexos/:id              a imagem, para quem enviou (a tela busca com a sessão e mostra)
//
// A mensagem da conversa guarda só a referência (`anexo:<id>` na parte `file`); a API lê os bytes quando manda ao modelo.

const Id = z.uuid()
const Envio = z.object({
  tipo: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  nome: z.string().max(200).optional(),
  // 4 MB depois de reduzida (o limite do banco), em base64.
  base64: z.string().min(4).max(5_600_000).regex(/^[A-Za-z0-9+/=]+$/),
})

export function rotasDosAnexos(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))

  app.post("/api/empresas/:empresa/anexos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    if (corpo.length > 5_700_000) return c.json({ erro: "anexo_grande" }, 413)
    const p = Envio.safeParse(JSON.parse(corpo || "null"))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("guardar_anexo", { p_empresa: empresa.data, p_tipo: p.data.tipo, p_nome: p.data.nome ?? null, p_base64: p.data.base64 })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ id: data as string })
  })

  app.get("/api/anexos/:anexo", autenticado, async (c) => {
    const anexo = Id.safeParse(c.req.param("anexo"))
    if (!anexo.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("anexo", { p_anexo: anexo.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    const a = data as { tipo: string; base64: string } | null
    if (!a) return c.json({ erro: "nao_encontrado" }, 404)
    return new Response(Buffer.from(a.base64, "base64"), { headers: { "Content-Type": a.tipo, "Cache-Control": "private, max-age=86400" } })
  })
}
