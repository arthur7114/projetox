import { timingSafeEqual } from "node:crypto"

import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { ehFonte } from "../fontes/catalogo.js"
import { criarCofre, criarEstado, lerEstado } from "../fontes/cofre.js"
import { fontesDisponiveis } from "../fontes/conectores.js"
import { criarMeta, ErroDaFonte } from "../fontes/meta.js"
import { inicioDoHistorico, sincronizarFila } from "../fontes/sincronizar.js"
import { escreverComIA } from "../ia/leituras.js"
import type { AppDaApi } from "../tipos.js"

// Fontes de dado da empresa real (fase 2 do ADR-002 · PD-043 · PD-060): a Meta Ads conecta de verdade. Conectar,
// escolher conta, tentar agora e desconectar são do Administrador; o banco confere (sessão da pessoa). O token da Meta
// fica cifrado e só é lido com a chave secreta, e sempre depois de a sessão dizer que a pessoa é Administrador.
//
//   GET    /api/empresas/:id/conexoes                   estado das fontes (qualquer pessoa da empresa)
//   POST   /api/empresas/:id/fontes/meta_ads/autorizar  { url } do login da Meta
//   GET    /api/fontes/meta_ads/retorno                 volta do login → /integrations
//   GET    /api/empresas/:id/fontes/meta_ads/contas     contas de anúncios que o login alcança
//   POST   /api/empresas/:id/fontes/meta_ads/conta      { id } escolhe a conta e começa a primeira sincronização
//   POST   /api/empresas/:id/fontes/:fonte/sincronizar  Tentar agora (qualquer fonte)
//   DELETE /api/empresas/:id/fontes/:fonte              desconectar (qualquer fonte; os dados ficam)
//   GET    /api/tarefas/sincronizar                     job de hora em hora (Supabase Cron, com o CRON_SECRET): rodadas e IA
//
// As fontes novas (GA4, Search Console, Nuvemshop, RD Station CRM e HubSpot) conectam em server/rotas/fontes-novas.ts e
// andam na mesma fila; o Tentar agora, o desconectar e o job daqui servem a todas.

const FONTE = "meta_ads"
const Id = z.uuid()
const ContaEscolhida = z.object({ id: z.string().regex(/^act_\d{1,30}$/) })

/** Por que uma conta não se escolhe (account_status da Meta · 1 = ativa). */
const CONTA_PARADA: Record<number, string> = {
  2: "Conta desativada na Meta.",
  3: "Conta com pagamento pendente na Meta.",
  7: "Conta em análise na Meta.",
  8: "Conta com pagamento pendente na Meta.",
  9: "Conta em período de carência na Meta.",
  100: "Conta em encerramento na Meta.",
  101: "Conta encerrada na Meta.",
}

type Conexao = { estado: string; proximaSincronizacaoEm: string | null }

export function rotasDasFontes(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const fontes = ambiente.fontes
  const meta = fontes?.meta ? criarMeta(fontes.meta) : null
  const cofre = fontes ? criarCofre(fontes.chaveDosTokens) : null
  const job = fontes ? bancoDoJob(ambiente, fontes.chaveSecreta) : null

  /** A pessoa logada (o middleware do Mastra conferiu o token no Supabase e pôs o usuário no contexto). */
  const pessoa = (c: Context): string | undefined => (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id

  /** Endereço do app no retorno do login (o mesmo cadastrado no app da Meta). Fora de localhost, só APP_URL ou o da Vercel. */
  const origem = (c: Context): string | null => {
    if (ambiente.appUrl) return ambiente.appUrl
    const url = new URL(c.req.url)
    return url.hostname === "localhost" || url.hostname === "127.0.0.1" ? url.origin : null
  }
  const retornoDoLogin = (base: string) => `${base}/api/fontes/${FONTE}/retorno`

  /** Rodada da fila desta empresa depois de responder: a primeira sincronização anda enquanto a pessoa acompanha. */
  const carona = (empresa: string) => {
    if (!fontes) return
    waitUntil(sincronizarFila(ambiente, { empresa, limite: 1, orcamentoMs: 45_000 }).catch((e) => console.error("carona:", e)))
  }

  /** Empresa do caminho + a sessão dizendo que a pessoa é Administrador dela. */
  const administrador = async (c: Context): Promise<{ empresa: string } | Response> => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!meta || !job || !cofre) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const { data, error } = await banco(c).rpc("sou_admin", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    if (data !== true) return c.json({ erro: "sem_permissao" }, 403)
    return { empresa: empresa.data }
  }

  /** Token da Meta da conexão desta empresa (só depois de `administrador`). */
  const tokenDaEmpresa = async (empresa: string): Promise<{ conexao: string; token: string } | null> => {
    const { data: conexoes } = await job!.rpc("fonte_conexao", { p_empresa: empresa, p_fonte: FONTE })
    const conexao = (conexoes as { id: string; estado: string }[] | null)?.[0]
    if (!conexao || conexao.estado === "desconectada") return null
    const { data: tokens } = await job!.rpc("fonte_token", { p_conexao: conexao.id })
    const t = (tokens as { cifrado: string; expira_em: string | null }[] | null)?.[0]
    if (!t || (t.expira_em && new Date(t.expira_em).getTime() <= Date.now())) return null
    return { conexao: conexao.id, token: cofre!.decifrar(t.cifrado) }
  }

  const erroDaMeta = (c: Context, e: unknown) => {
    if (e instanceof ErroDaFonte && (e.tipo === "expirada" || e.tipo === "permissao")) return c.json({ erro: "autorizacao_expirada" }, 409)
    console.error("meta:", e instanceof ErroDaFonte ? `${e.codigo ?? ""} ${e.message}` : e)
    return c.json({ erro: "fonte_indisponivel" }, 502)
  }

  app.get("/api/empresas/:empresa/conexoes", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("conexoes_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    const conexoes = (data ?? []) as Conexao[]
    // A leitura vem da RLS: quem não é da empresa recebe a lista vazia e não puxa nada.
    const naHora = conexoes.some((x) => ["primeira_sincronizacao", "ativa", "erro"].includes(x.estado) && x.proximaSincronizacaoEm && new Date(x.proximaSincronizacaoEm).getTime() <= Date.now())
    if (naHora) carona(empresa.data)
    return c.json({ disponiveis: job ? fontesDisponiveis(fontes) : [], conexoes })
  })

  app.post("/api/empresas/:empresa/fontes/meta_ads/autorizar", autenticado, async (c) => {
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const base = origem(c)
    const quem = pessoa(c)
    if (!base || !quem) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const estado = criarEstado(cofre!, { empresa: adm.empresa, pessoa: quem, origem: base })
    return c.json({ url: meta!.urlDeLogin(retornoDoLogin(base), estado) })
  })

  // Volta do login da Meta, no navegador (sem a sessão do app no cabeçalho): quem e qual empresa vêm do `state`
  // assinado, e o banco confere de novo que a pessoa é Administrador. O redirecionamento é relativo: mesmo endereço.
  app.get("/api/fontes/meta_ads/retorno", async (c) => {
    const para = (q: string) => c.redirect(`/integrations?conectar=${FONTE}${q}`, 302)
    if (!meta || !job || !cofre) return para("&erro=falhou")
    const estado = lerEstado(cofre, c.req.query("state"))
    if (!estado) return para("&erro=falhou")
    if (c.req.query("error")) return para("&erro=negado")
    const codigo = c.req.query("code")
    if (!codigo) return para("&erro=falhou")
    try {
      const { token, expiraEm } = await meta.trocarCodigo(codigo, retornoDoLogin(estado.origem))
      const { data, error } = await job.rpc("fonte_guardar_autorizacao", {
        p_empresa: estado.empresa,
        p_pessoa: estado.pessoa,
        p_fonte: FONTE,
        p_cifrado: cofre.cifrar(token),
        p_expira: expiraEm?.toISOString() ?? null,
      })
      if (error) {
        console.error("retorno:", error.message)
        return para("&erro=falhou")
      }
      // Reconectar com a conta que já estava: volta a sincronizar, sem abrir a escolha de conta.
      if (data !== "autorizada") {
        carona(estado.empresa)
        return c.redirect(`/integrations?conectada=${FONTE}`, 302)
      }
      return para("")
    } catch (e) {
      console.error("retorno:", e instanceof ErroDaFonte ? `${e.codigo ?? ""} ${e.message}` : e)
      return para("&erro=falhou")
    }
  })

  app.get("/api/empresas/:empresa/fontes/meta_ads/contas", autenticado, async (c) => {
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const acesso = await tokenDaEmpresa(adm.empresa)
    if (!acesso) return c.json({ erro: "sem_autorizacao" }, 409)
    try {
      const contas = await meta!.contas(acesso.token)
      const { data: emUso } = await job!.rpc("fonte_conta_em_uso", { p_empresa: adm.empresa, p_fonte: FONTE, p_contas: contas.map((x) => x.id) })
      const ocupadas = new Map(((emUso ?? []) as { conta_id: string; empresa: string }[]).map((u) => [u.conta_id, u.empresa]))
      return c.json({
        contas: contas.map((x) => {
          const outra = ocupadas.get(x.id)
          const motivo = outra ? `Conta da ${outra}: conecte na empresa dela.` : x.ativa ? null : (CONTA_PARADA[x.status] ?? "Conta indisponível na Meta.")
          return { id: x.id, nome: x.nome, moeda: x.moeda, fuso: x.fuso, disponivel: !motivo, motivo }
        }),
      })
    } catch (e) {
      return erroDaMeta(c, e)
    }
  })

  // Nome, moeda e fuso vêm da Meta, não do navegador: só vale conta que este login alcança.
  app.post("/api/empresas/:empresa/fontes/meta_ads/conta", autenticado, async (c) => {
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const escolha = ContaEscolhida.safeParse(await c.req.json().catch(() => null))
    if (!escolha.success) return c.json({ erro: "dados_invalidos" }, 400)
    const acesso = await tokenDaEmpresa(adm.empresa)
    if (!acesso) return c.json({ erro: "sem_autorizacao" }, 409)
    let conta
    try {
      conta = (await meta!.contas(acesso.token)).find((x) => x.id === escolha.data.id)
    } catch (e) {
      return erroDaMeta(c, e)
    }
    if (!conta || !conta.ativa) return c.json({ erro: "conta_indisponivel" }, 409)
    const { error } = await banco(c).rpc("escolher_conta_da_fonte", {
      p_empresa: adm.empresa,
      p_fonte: FONTE,
      p_conta_id: conta.id,
      p_conta_nome: conta.nome,
      p_moeda: conta.moeda,
      p_fuso: conta.fuso,
      p_desde: inicioDoHistorico(conta.fuso),
    })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    carona(adm.empresa)
    return c.json({ ok: true })
  })

  app.post("/api/empresas/:empresa/fontes/:fonte/sincronizar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const fonte = c.req.param("fonte")
    if (!empresa.success || !ehFonte(fonte)) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("pedir_sincronizacao", { p_empresa: empresa.data, p_fonte: fonte })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    carona(empresa.data)
    return c.json({ ok: true })
  })

  app.delete("/api/empresas/:empresa/fontes/:fonte", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const fonte = c.req.param("fonte")
    if (!empresa.success || !ehFonte(fonte)) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("desconectar_fonte", { p_empresa: empresa.data, p_fonte: fonte })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  // Job de hora em hora (PD-082): o Supabase Cron chama com `Authorization: Bearer <CRON_SECRET>` (o segredo também
  // fica no Vault do Supabase). Responde na hora e sincroniza depois (o pg_net não espera 4 minutos); `?esperar=1`
  // devolve o resumo da rodada (teste e chamada manual). Sem o segredo, não roda.
  app.get("/api/tarefas/sincronizar", async (c) => {
    const segredo = fontes?.segredoDoJob
    if (!segredo || !fontes) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const recebido = Buffer.from(tokenDaRequisicao(c.req.header("Authorization")) ?? "")
    const esperado = Buffer.from(segredo)
    if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return c.json({ erro: "sem_sessao" }, 401)
    // Primeiro as rodadas das fontes (até 200 s); no que sobra dos 300 s da função, a leitura dos achados que abriram e
    // os Insights do dia (PD-084).
    const rodada = async () => {
      const inicio = Date.now()
      const r = await sincronizarFila(ambiente, { limite: 25, orcamentoMs: 200_000 })
      return job ? { ...r, ...(await escreverComIA(ambiente, job, inicio + 290_000)) } : r
    }
    if (c.req.query("esperar") === "1") return c.json(await rodada())
    waitUntil(rodada().catch((e) => console.error("job:", e)))
    return c.json({ iniciado: true }, 202)
  })
}
