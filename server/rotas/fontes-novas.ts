import type { Mastra } from "@mastra/core"
import type { SupabaseClient } from "@supabase/supabase-js"
import { createAuthMiddleware } from "@mastra/hono"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { FONTES, ehFonte } from "../fontes/catalogo.js"
import { criarCofre, criarEstado, lerEstado } from "../fontes/cofre.js"
import type { ContaDaFonte } from "../fontes/conector.js"
import { criarGoogle, type FonteDoGoogle } from "../fontes/google.js"
import { criarHubspot } from "../fontes/hubspot.js"
import { ErroDaFonte, somarDias } from "../fontes/meta.js"
import { criarNuvemshop } from "../fontes/nuvemshop.js"
import { contaDoRd } from "../fontes/rdstation.js"
import { inicioDoHistorico, sincronizarFila } from "../fontes/sincronizar.js"
import { DEF_DE_FONTE, type Familia, type MetricaDeFonte } from "../dashboards/fontes.js"
import { hojeEmBrasilia } from "../ia/textos.js"
import type { AppDaApi } from "../tipos.js"

// As fontes novas (PD-122 a PD-127): GA4 e Search Console (um OAuth do Google), Nuvemshop (app de parceiro), HubSpot
// (OAuth) e RD Station CRM (token da conta). Conectar é do Administrador, como na Meta Ads: a sessão confere, o token vai
// cifrado para o banco pela chave secreta e a primeira sincronização começa. Tentar agora, desconectar e a agenda são
// os de server/rotas/fontes.ts.
//
//   POST /api/empresas/:id/fontes/:fonte/autorizar     { url } do login (ga4 · search_console · nuvemshop · hubspot)
//   GET  /api/fontes/google/retorno                     volta do Google → /integrations?conectar=<ga4|search_console>
//   GET  /api/fontes/nuvemshop/retorno                  volta da Nuvemshop: a loja é a conta → /integrations?conectada=nuvemshop
//   GET  /api/fontes/hubspot/retorno                    volta do HubSpot: o portal é a conta → /integrations?conectada=hubspot
//   GET  /api/empresas/:id/fontes/:fonte/contas         propriedades do GA4 ou sites do Search Console
//   POST /api/empresas/:id/fontes/:fonte/conta          { id } escolhe a propriedade ou o site
//   POST /api/empresas/:id/fontes/rd_station_crm/token  { token } confere e conecta o RD Station CRM
//   GET  /api/empresas/:id/fontes                       as fontes conectadas (Configurações › Sistemas integrados), com o
//                                                       número principal dos últimos 30 dias e a série dele (os cartões)

const Id = z.uuid()
const DO_GOOGLE = new Set<string>(["ga4", "search_console"])
const ContaEscolhida = z.object({ id: z.string().min(1).max(300) })
const TokenDoRd = z.object({ token: z.string().trim().min(8).max(200).regex(/^[A-Za-z0-9_-]+$/) })

export function rotasDasFontesNovas(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const fontes = ambiente.fontes
  const cofre = fontes ? criarCofre(fontes.chaveDosTokens) : null
  const job = fontes ? bancoDoJob(ambiente, fontes.chaveSecreta) : null
  const google = fontes?.google ? criarGoogle(fontes.google) : null
  const nuvemshop = fontes?.nuvemshop ? criarNuvemshop(fontes.nuvemshop) : null
  const hubspot = fontes?.hubspot ? criarHubspot(fontes.hubspot) : null

  const pessoa = (c: Context): string | undefined => (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id
  const origem = (c: Context): string | null => {
    if (ambiente.appUrl) return ambiente.appUrl
    const url = new URL(c.req.url)
    return url.hostname === "localhost" || url.hostname === "127.0.0.1" ? url.origin : null
  }
  const retorno = (base: string, app: "google" | "nuvemshop" | "hubspot") => `${base}/api/fontes/${app}/retorno`

  const carona = (empresa: string) => {
    if (!fontes) return
    waitUntil(sincronizarFila(ambiente, { empresa, limite: 2, orcamentoMs: 45_000 }).catch((e) => console.error("carona:", e)))
  }

  /** A fonte do caminho, com o app configurado neste deploy. */
  const configurada = (fonte: string): boolean =>
    DO_GOOGLE.has(fonte) ? !!google : fonte === "nuvemshop" ? !!nuvemshop : fonte === "hubspot" ? !!hubspot : fonte === "rd_station_crm"

  /** Empresa do caminho + a sessão dizendo que a pessoa é Administrador dela. */
  const administrador = async (c: Context): Promise<{ empresa: string; pessoa: string } | Response> => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const quem = pessoa(c)
    if (!job || !cofre || !quem) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const { data, error } = await banco(c).rpc("sou_admin", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    if (data !== true) return c.json({ erro: "sem_permissao" }, 403)
    return { empresa: empresa.data, pessoa: quem }
  }

  /** Token guardado da conexão desta fonte na empresa (só depois de `administrador`). */
  const guardado = async (empresa: string, fonte: string): Promise<string | null> => {
    const { data: conexoes } = await job!.rpc("fonte_conexao", { p_empresa: empresa, p_fonte: fonte })
    const conexao = (conexoes as { id: string; estado: string }[] | null)?.[0]
    if (!conexao || conexao.estado === "desconectada") return null
    const { data: tokens } = await job!.rpc("fonte_token", { p_conexao: conexao.id })
    const t = (tokens as { cifrado: string }[] | null)?.[0]
    return t ? cofre!.decifrar(t.cifrado) : null
  }

  /** A conta atual da conexão (para não recomeçar a importação quando reconecta a mesma conta). */
  const contaAtual = async (empresa: string, fonte: string): Promise<{ conta: string | null; estado: string | null }> => {
    const { data } = await job!.rpc("fonte_conexao", { p_empresa: empresa, p_fonte: fonte })
    const c = (data as { estado: string; conta_id: string | null }[] | null)?.[0]
    return { conta: c?.conta_id ?? null, estado: c?.estado ?? null }
  }

  /**
   * Guarda o token e, quando a autorização já diz a conta (loja, portal, token do RD), define a conta. A mesma conta de
   * antes, com a conexão parada: volta a sincronizar de onde estava (o `fonte_guardar_autorizacao` cuida disso).
   */
  const conectar = async (p: { empresa: string; pessoa: string; fonte: string; cifrado: string; conta?: { id: string; nome: string; moeda: string; fuso: string } }) => {
    const antes = p.conta ? await contaAtual(p.empresa, p.fonte) : null
    const { error } = await job!.rpc("fonte_guardar_autorizacao", { p_empresa: p.empresa, p_pessoa: p.pessoa, p_fonte: p.fonte, p_cifrado: p.cifrado, p_expira: null })
    if (error) throw error
    if (!p.conta) return
    if (antes?.conta === p.conta.id && antes.estado !== "desconectada" && antes.estado !== "autorizada") return
    const { error: e2 } = await job!.rpc("fonte_definir_conta", {
      p_empresa: p.empresa,
      p_pessoa: p.pessoa,
      p_fonte: p.fonte,
      p_conta_id: p.conta.id,
      p_conta_nome: p.conta.nome,
      p_moeda: p.conta.moeda,
      p_fuso: p.conta.fuso,
      p_desde: inicioDoHistorico(p.conta.fuso),
    })
    if (e2) throw e2
  }

  const erroDaFonte = (c: Context, e: unknown) => {
    if (e instanceof ErroDaFonte && (e.tipo === "expirada" || e.tipo === "permissao")) return c.json({ erro: "autorizacao_expirada" }, 409)
    console.error("fonte:", e instanceof ErroDaFonte ? `${e.codigo ?? ""} ${e.message}` : e)
    return c.json({ erro: "fonte_indisponivel" }, 502)
  }

  // ─── Autorizar ──────────────────────────────────────────────────────────────────────────────────────────────

  app.post("/api/empresas/:empresa/fontes/:fonte/autorizar", autenticado, async (c) => {
    const fonte = c.req.param("fonte")
    if (fonte === "meta_ads" || fonte === "rd_station_crm" || !ehFonte(fonte)) return c.json({ erro: "nao_encontrado" }, 404)
    if (!configurada(fonte)) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const base = origem(c)
    if (!base) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const estado = criarEstado(cofre!, { empresa: adm.empresa, pessoa: adm.pessoa, origem: base, fonte })
    if (DO_GOOGLE.has(fonte)) return c.json({ url: google!.urlDeLogin(fonte as FonteDoGoogle, retorno(base, "google"), estado) })
    if (fonte === "nuvemshop") return c.json({ url: nuvemshop!.urlDeLogin(estado) })
    return c.json({ url: hubspot!.urlDeLogin(retorno(base, "hubspot"), estado) })
  })

  // Volta do login, no navegador e sem a sessão do app: quem, qual empresa e qual fonte vêm do `state` assinado, e o
  // banco confere de novo que a pessoa é Administrador. Redirecionamento relativo (mesmo endereço).
  const voltar = (c: Context, fonte: string, q: string) => c.redirect(`/integrations?conectar=${fonte}${q}`, 302)
  const motivo = (e: unknown) => ((e as { message?: string } | null)?.message === "conta_em_uso" ? "conta_em_uso" : "falhou")

  app.get("/api/fontes/google/retorno", async (c) => {
    const estado = cofre ? lerEstado(cofre, c.req.query("state")) : null
    const fonte = estado?.fonte && DO_GOOGLE.has(estado.fonte) ? estado.fonte : "ga4"
    if (!google || !job || !cofre || !estado) return voltar(c, fonte, "&erro=falhou")
    if (c.req.query("error")) return voltar(c, fonte, "&erro=negado")
    const codigo = c.req.query("code")
    if (!codigo) return voltar(c, fonte, "&erro=falhou")
    try {
      const renovacao = await google.trocarCodigo(codigo, retorno(estado.origem, "google"), fonte as FonteDoGoogle)
      const { data, error } = await job.rpc("fonte_guardar_autorizacao", { p_empresa: estado.empresa, p_pessoa: estado.pessoa, p_fonte: fonte, p_cifrado: cofre.cifrar(renovacao), p_expira: null })
      if (error) throw error
      // Reconectar com a propriedade ou o site que já estava: volta a sincronizar, sem a escolha.
      if (data !== "autorizada") {
        carona(estado.empresa)
        return c.redirect(`/integrations?conectada=${fonte}`, 302)
      }
      return voltar(c, fonte, "")
    } catch (e) {
      console.error("retorno google:", e instanceof ErroDaFonte ? `${e.codigo ?? ""} ${e.message}` : e)
      return voltar(c, fonte, e instanceof ErroDaFonte && e.tipo === "permissao" ? "&erro=permissao" : "&erro=falhou")
    }
  })

  app.get("/api/fontes/nuvemshop/retorno", async (c) => {
    const estado = cofre ? lerEstado(cofre, c.req.query("state")) : null
    if (!nuvemshop || !job || !cofre || !estado) return voltar(c, "nuvemshop", "&erro=falhou")
    const codigo = c.req.query("code")
    if (!codigo) return voltar(c, "nuvemshop", c.req.query("error") ? "&erro=negado" : "&erro=falhou")
    try {
      const { token, loja } = await nuvemshop.trocarCodigo(codigo)
      const info = await nuvemshop.loja(token, loja)
      await conectar({ empresa: estado.empresa, pessoa: estado.pessoa, fonte: "nuvemshop", cifrado: cofre.cifrar(token), conta: { id: loja, nome: info.nome, moeda: info.moeda, fuso: "America/Sao_Paulo" } })
      carona(estado.empresa)
      return c.redirect("/integrations?conectada=nuvemshop", 302)
    } catch (e) {
      console.error("retorno nuvemshop:", e instanceof ErroDaFonte ? `${e.codigo ?? ""} ${e.message}` : e)
      return voltar(c, "nuvemshop", `&erro=${motivo(e)}`)
    }
  })

  app.get("/api/fontes/hubspot/retorno", async (c) => {
    const estado = cofre ? lerEstado(cofre, c.req.query("state")) : null
    if (!hubspot || !job || !cofre || !estado) return voltar(c, "hubspot", "&erro=falhou")
    if (c.req.query("error")) return voltar(c, "hubspot", "&erro=negado")
    const codigo = c.req.query("code")
    if (!codigo) return voltar(c, "hubspot", "&erro=falhou")
    try {
      const t = await hubspot.trocarCodigo(codigo, retorno(estado.origem, "hubspot"))
      const portal = await hubspot.portal(t.acesso)
      await conectar({ empresa: estado.empresa, pessoa: estado.pessoa, fonte: "hubspot", cifrado: cofre.cifrar(t.renovacao), conta: portal })
      carona(estado.empresa)
      return c.redirect("/integrations?conectada=hubspot", 302)
    } catch (e) {
      console.error("retorno hubspot:", e instanceof ErroDaFonte ? `${e.codigo ?? ""} ${e.message}` : e)
      return voltar(c, "hubspot", `&erro=${motivo(e)}`)
    }
  })

  // ─── Escolher a propriedade (GA4) ou o site (Search Console) ────────────────────────────────────────────────

  const contasDoGoogle = async (fonte: string, renovacao: string): Promise<ContaDaFonte[]> => {
    const t = await google!.acesso(renovacao)
    return fonte === "ga4" ? google!.propriedades(t) : google!.sites(t)
  }

  app.get("/api/empresas/:empresa/fontes/:fonte/contas", autenticado, async (c) => {
    const fonte = c.req.param("fonte")
    if (!DO_GOOGLE.has(fonte)) return c.json({ erro: "nao_encontrado" }, 404)
    if (!google) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const renovacao = await guardado(adm.empresa, fonte)
    if (!renovacao) return c.json({ erro: "sem_autorizacao" }, 409)
    try {
      const contas = await contasDoGoogle(fonte, renovacao)
      const { data: emUso } = await job!.rpc("fonte_conta_em_uso", { p_empresa: adm.empresa, p_fonte: fonte, p_contas: contas.map((x) => x.id) })
      const ocupadas = new Map(((emUso ?? []) as { conta_id: string; empresa: string }[]).map((u) => [u.conta_id, u.empresa]))
      return c.json({
        contas: contas.map((x) => {
          const outra = ocupadas.get(x.id)
          return outra ? { ...x, disponivel: false, motivo: `Já conectada na ${outra}: conecte na empresa dela.` } : x
        }),
      })
    } catch (e) {
      return erroDaFonte(c, e)
    }
  })

  // Nome, fuso e moeda vêm do Google, não do navegador: só vale a conta que este login alcança.
  app.post("/api/empresas/:empresa/fontes/:fonte/conta", autenticado, async (c) => {
    const fonte = c.req.param("fonte")
    if (!DO_GOOGLE.has(fonte)) return c.json({ erro: "nao_encontrado" }, 404)
    if (!google) return c.json({ erro: "fonte_sem_configuracao" }, 503)
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const escolha = ContaEscolhida.safeParse(await c.req.json().catch(() => null))
    if (!escolha.success) return c.json({ erro: "dados_invalidos" }, 400)
    const renovacao = await guardado(adm.empresa, fonte)
    if (!renovacao) return c.json({ erro: "sem_autorizacao" }, 409)
    let conta: ContaDaFonte | undefined
    try {
      conta = (await contasDoGoogle(fonte, renovacao)).find((x) => x.id === escolha.data.id)
    } catch (e) {
      return erroDaFonte(c, e)
    }
    if (!conta || !conta.disponivel) return c.json({ erro: "conta_indisponivel" }, 409)
    const { error } = await banco(c).rpc("escolher_conta_da_fonte", {
      p_empresa: adm.empresa,
      p_fonte: fonte,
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

  // ─── RD Station CRM pelo token ──────────────────────────────────────────────────────────────────────────────

  app.post("/api/empresas/:empresa/fontes/rd_station_crm/token", autenticado, async (c) => {
    const adm = await administrador(c)
    if (adm instanceof Response) return adm
    const corpo = TokenDoRd.safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "token_invalido" }, 400)
    let conta: { id: string; nome: string }
    try {
      conta = await contaDoRd(corpo.data.token)
    } catch (e) {
      if (e instanceof ErroDaFonte && (e.tipo === "expirada" || e.tipo === "permissao" || e.codigo === 404 || e.codigo === 400)) return c.json({ erro: "token_invalido" }, 400)
      return erroDaFonte(c, e)
    }
    try {
      await conectar({ empresa: adm.empresa, pessoa: adm.pessoa, fonte: "rd_station_crm", cifrado: cofre!.cifrar(corpo.data.token), conta: { ...conta, moeda: "BRL", fuso: "America/Sao_Paulo" } })
    } catch (e) {
      const m = (e as { message?: string } | null)?.message
      if (m === "conta_em_uso") return c.json({ erro: "conta_em_uso" }, 409)
      if (m === "sem_permissao") return c.json({ erro: "sem_permissao" }, 403)
      console.error("rd:", e)
      return c.json({ erro: "erro_interno" }, 500)
    }
    carona(adm.empresa)
    return c.json({ ok: true, conta: conta.nome })
  })

  // ─── Sistemas integrados (Configurações) ────────────────────────────────────────────────────────────────────

  // As fontes conectadas da empresa, com o nome da marca, a categoria, o estado e a conta (qualquer pessoa da empresa;
  // a RLS decide). Desconectada não entra. O caminho leva ao grupo dela em Integrações.
  app.get("/api/empresas/:empresa/fontes", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("conexoes_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    type Linha = { fonte: string; estado: string; contaNome: string | null; sincronizadaAte: string | null; ultimaSincronizacaoEm: string | null; falha: unknown }
    const lista = ((data ?? []) as Linha[])
      .filter((x) => x.estado !== "desconectada" && ehFonte(x.fonte))
      .map((x) => {
        const f = FONTES[x.fonte as keyof typeof FONTES]
        return {
          fonte: x.fonte,
          nome: f.nome,
          categoria: f.categoria,
          estado: x.estado,
          conta: x.contaNome,
          sincronizadaAte: x.sincronizadaAte,
          ultimaSincronizacaoEm: x.ultimaSincronizacaoEm,
          caminho: `/integrations?categoria=${f.categoria}`,
        }
      })
    // O número principal de cada fonte com dado nos últimos 30 dias (até ontem), com a série por dia para a minilinha.
    const ate = somarDias(hojeEmBrasilia(), -1)
    const de = somarDias(ate, -29)
    const db = banco(c)
    const resumos = await Promise.all(
      ((data ?? []) as Linha[]).map(async (x) => {
        if (!x.sincronizadaAte || x.estado === "primeira_sincronizacao" || !ehFonte(x.fonte)) return [x.fonte, null] as const
        try {
          return [x.fonte, await resumoDe(db, empresa.data, x.fonte, de, ate)] as const
        } catch (e) {
          console.error("fontes: resumo", x.fonte, e)
          return [x.fonte, null] as const
        }
      }),
    )
    const porFonte = new Map(resumos)
    return c.json({ fontes: lista.map((f) => ({ ...f, ultimos30Dias: porFonte.get(f.fonte) ?? null })), periodo: { de, ate } })
  })
}

/** A métrica principal de cada fonte no cartão de Integrações (PD-122). */
const PRINCIPAL: Record<string, { familia: Familia; metrica: MetricaDeFonte }> = {
  ga4: { familia: "site", metrica: "site_sessoes" },
  search_console: { familia: "busca", metrica: "busca_cliques" },
  nuvemshop: { familia: "loja", metrica: "loja_receita" },
  rd_station_crm: { familia: "crm", metrica: "crm_negocios" },
  hubspot: { familia: "crm", metrica: "crm_negocios" },
  // Sem conector (PD-095); só a conta de demonstração tem estas conexões (PD-231).
  google_ads: { familia: "anuncios_google", metrica: "google_investimento" },
  shopify: { familia: "loja", metrica: "loja_receita" },
}

type Resumo = { rotulo: string; unidade: string; valor: number; serie: number[] }

/** Total e série por dia da métrica principal de uma fonte (a Meta Ads, o investimento). Lido com a sessão da pessoa. */
async function resumoDe(db: SupabaseClient, empresa: string, fonte: string, de: string, ate: string): Promise<Resumo | null> {
  const dias = Array.from({ length: 30 }, (_, i) => somarDias(de, i))
  if (fonte === "meta_ads") {
    const { data, error } = await db.rpc("midia_dias_da_empresa", { p_empresa: empresa, p_de: de, p_ate: ate, p_campanha: null })
    if (error) throw error
    const porDia = new Map(((data ?? []) as { dia: string; investimento: number | string }[]).map((l) => [l.dia, Number(l.investimento) || 0]))
    const serie = dias.map((d) => porDia.get(d) ?? 0)
    return { rotulo: "Investimento", unidade: "brl", valor: serie.reduce((a, b) => a + b, 0), serie }
  }
  const p = PRINCIPAL[fonte]
  if (!p) return null
  const { data, error } = await db.rpc("fonte_somas", { p_empresa: empresa, p_fontes: [fonte], p_recorte: "total", p_de: de, p_ate: ate, p_por: "dia", p_ordem: null, p_limite: 50 })
  if (error) throw error
  const linhas = ((data as { linhas?: { dia: string; valores: Record<string, number | string> }[] } | null)?.linhas ?? []).map((l) => ({
    dia: l.dia,
    valores: Object.fromEntries(Object.entries(l.valores).map(([k, v]) => [k, Number(v) || 0])),
  }))
  const def = DEF_DE_FONTE[p.metrica]
  const porDia = new Map(linhas.map((l) => [l.dia, def.valor(l.valores) ?? 0]))
  const serie = dias.map((d) => porDia.get(d) ?? 0)
  // As métricas principais são somáveis: o total é a soma dos dias.
  return { rotulo: def.rotulo, unidade: def.unidade, valor: serie.reduce((a, b) => a + b, 0), serie }
}
