import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import { waitUntil } from "@vercel/functions"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { somarDias } from "../fontes/meta.js"
import { hojeNoFuso } from "../fontes/sincronizar.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { conversarSobreMetas, type ContextoDasMetas, type LinhaDoContexto, type MetricaDeMeta } from "../ia/metas.js"
import { comAnexos } from "../ia/anexos.js"
import { registrarUso, usoVazio } from "../ia/modelo.js"
import { somar, type Vocabulario } from "../ia/textos.js"
import { diasNoMes, formatar, metricas, metricasComMeta, nomeDoMes, valorDe } from "../relatorios/formato.js"
import type { AppDaApi } from "../tipos.js"
import { historicoEmTexto, PedidoDeConversa, respostaEmStream, TAMANHO_DO_PEDIDO, textoDe } from "./conversa.js"
import { somas, type LinhaDoBanco } from "./midia.js"

// Metas, regras e achados da empresa real (fase 3 · PD-083). Administrador e Membro criam metas, ligam regras e
// fazem a triagem (Q81 A); o banco confere que a pessoa é da empresa e roda a detecção a cada mudança.
//
//   GET    /api/empresas/:id/metas?mes=           metas do mês e regras desligadas
//   POST   /api/empresas/:id/metas                { metrica, alvo, mes? } (sem mês, o corrente, horário de Brasília)
//   DELETE /api/empresas/:id/metas/:metrica?mes=
//   PUT    /api/empresas/:id/metas/:metrica/principal?mes=   a meta Principal do mês (PD-213): só ela puxa a cascata
// O mês é o corrente ou o próximo (PD-205): a meta de novembro se planeja em outubro; o passado nunca muda.
//   POST   /api/empresas/:id/metas/conversar      metas por conversa: stream com a pergunta da IA ou as metas propostas
//                                                 (data-propostas), que a pessoa aceita uma a uma ou todas (PD-150)
//   PUT    /api/empresas/:id/regras/:regra        { ligada } (as regras saíram da tela · PD-150: só o "Voltar ao padrão")
//   GET    /api/empresas/:id/achados
//   POST   /api/achados/:id/triagem               { acao, texto?, criterio? }

const Id = z.uuid()
const Metrica = z.enum(["spend", "leads", "cpl", "roas", "ctr", "cpm"])
const Regra = z.enum(["G1", "G2", "G3", "D1", "D2", "D3", "B1", "B2", "Q1", "Q2", "Q3"])
const Mes = z.string().regex(/^\d{4}-\d{2}-01$/)
const NovaMeta = z.object({ metrica: Metrica, alvo: z.number().positive().max(1e10), mes: Mes.optional() })
const Ligar = z.object({ ligada: z.boolean() })
const Triagem = z.object({
  acao: z.enum(["visto", "adiar", "resolver", "reabrir", "decidir"]),
  texto: z.string().trim().max(300).optional(),
  criterio: z.string().trim().max(300).optional(),
})

/** Primeiro dia do mês corrente em Brasília (PD-054: toda meta é do mês corrente). */
const mesCorrente = () => `${hojeNoFuso("America/Sao_Paulo").slice(0, 8)}01`
/** O primeiro dia do próximo mês: do dia 1, 31 dias à frente cai sempre no mês seguinte. */
const proximoMes = () => `${somarDias(mesCorrente(), 31).slice(0, 8)}01`
/** O mês pedido (PD-205): sem mês, o corrente; com mês, só o corrente ou o próximo. Outro (o passado) é inválido. */
export function mesPedido(mes: string | undefined | null): string | null {
  if (!mes) return mesCorrente()
  return Mes.safeParse(mes).success && (mes === mesCorrente() || mes === proximoMes()) ? mes : null
}

export function rotasDasMetas(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const corpo = async (c: Context) => c.req.json().catch(() => null)
  const chamar = async (c: Context, funcao: string, args: Record<string, unknown>, status: 200 | 201 = 200) => {
    const { data, error } = await banco(c).rpc(funcao, args)
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data ?? { ok: true }, status)
  }

  app.get("/api/empresas/:empresa/metas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const mes = mesPedido(c.req.query("mes"))
    if (!mes) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "metas_da_empresa", { p_empresa: empresa.data, p_mes: mes })
  })

  app.post("/api/empresas/:empresa/metas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const meta = NovaMeta.safeParse(await corpo(c))
    const mes = meta.success ? mesPedido(meta.data.mes) : null
    if (!empresa.success || !meta.success || !mes) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "salvar_meta", { p_empresa: empresa.data, p_metrica: meta.data.metrica, p_mes: mes, p_alvo: meta.data.alvo }, 201)
  })

  app.delete("/api/empresas/:empresa/metas/:metrica", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const metrica = Metrica.safeParse(c.req.param("metrica"))
    const mes = mesPedido(c.req.query("mes"))
    if (!empresa.success || !metrica.success || !mes) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "excluir_meta", { p_empresa: empresa.data, p_metrica: metrica.data, p_mes: mes })
  })

  app.put("/api/empresas/:empresa/metas/:metrica/principal", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const metrica = Metrica.safeParse(c.req.param("metrica"))
    const mes = mesPedido(c.req.query("mes"))
    if (!empresa.success || !metrica.success || !mes) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "marcar_meta_principal", { p_empresa: empresa.data, p_metrica: metrica.data, p_mes: mes })
  })

  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  app.post("/api/empresas/:empresa/metas/conversar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const pedido = PedidoDeConversa.safeParse(await c.req.json().catch(() => null))
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { messages } = pedido.data
    const ultima = messages[messages.length - 1]
    const texto = textoDe(ultima)
    if (ultima.role !== "user" || !texto || texto.length > TAMANHO_DO_PEDIDO) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const mes = mesCorrente()
    const hoje = hojeNoFuso("America/Sao_Paulo")
    const passado = `${somarDias(mes, -1).slice(0, 8)}01`
    const [cx, dm, dias] = await Promise.all([
      db.rpc("contexto_da_pergunta", { p_empresa: empresa.data }),
      db.rpc("metas_da_empresa", { p_empresa: empresa.data, p_mes: mes }),
      db.rpc("midia_dias_da_empresa", { p_empresa: empresa.data, p_de: passado, p_ate: hoje, p_campanha: null }),
    ])
    const falha = cx.error ?? dm.error ?? dias.error
    if (falha) {
      const e = erroDoBanco(falha)
      return c.json({ erro: e.erro }, e.status)
    }
    const ctx = cx.data as { pessoa: { id: string } | null; empresa: { nome: string; vocabulario: Vocabulario }; conta: { moeda: string | null } | null }
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const v = ctx.empresa.vocabulario
    const defs = metricas(v)
    const moeda = ctx.conta?.moeda ?? "BRL"
    const linhas = ((dias.data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => ({ dia: l.dia, s: somas(l) }))
    const doMes = somar(linhas.filter((l) => l.dia >= mes).map((l) => l.s))
    // O ritmo pelos dias fechados (L-008): o dia de hoje chega parcial.
    const doMesFechado = somar(linhas.filter((l) => l.dia >= mes && l.dia < hoje).map((l) => l.s))
    const doPassado = somar(linhas.filter((l) => l.dia < mes).map((l) => l.s))
    const metas = new Map(((dm.data as { metas?: { metrica: string; alvo: number }[] } | null)?.metas ?? []).map((m) => [m.metrica, Number(m.alvo)]))
    const temPassado = doPassado.investimento > 0 || doPassado.impressoes > 0
    // Quanto do mês já passou até ontem (o dado da Meta Ads chega até ontem).
    const fracao = Math.max(0, Number(hoje.slice(8, 10)) - 1) / diasNoMes(mes)
    const contexto: ContextoDasMetas = {
      empresa: ctx.empresa.nome,
      vocabulario: v,
      mes: nomeDoMes(mes),
      dia: Number(hoje.slice(8, 10)),
      diasNoMes: diasNoMes(mes),
      linhas: metricasComMeta(v).map((id): LinhaDoContexto => {
        const d = defs[id]
        const p = valorDe(id, doPassado)
        const agora = valorDe(id, doMes)
        const fechado = valorDe(id, doMesFechado)
        // Cumulativa (orçamento, resultado): o que já foi feito até ontem esticado para o mês.
        const ritmo = d.cumulativa && fechado !== null && fechado > 0 && fracao > 0 ? fechado / fracao : null
        // A sugestão pelo histórico (PD-071), a mesma da tela: o mês passado com 5% de melhora; o orçamento igual. Na
        // cumulativa, nunca abaixo do ritmo do mês (PD-206): a meta não pede menos do que já está vindo.
        const base = !temPassado || p === null || p <= 0 ? null : id === "spend" ? Math.round(p) : Math.round((d.maiorMelhor ? p * 1.05 : p * 0.95) * 100) / 100
        const sugestao = base === null ? null : ritmo !== null ? Math.max(base, d.unidade === "int" ? Math.ceil(ritmo) : Math.round(ritmo * 100) / 100) : base
        // A faixa do histórico (PD-206): de 0,5× o menor a 2× o maior entre o mês passado e o mês corrente (no ritmo).
        const pontos = [temPassado ? p : null, ritmo ?? (d.cumulativa ? null : agora)].filter((x): x is number => x !== null && x > 0)
        const faixa = pontos.length ? { de: Math.min(...pontos) * 0.5, ate: Math.max(...pontos) * 2 } : null
        return { metrica: id as MetricaDeMeta, rotulo: d.rotulo, unidade: d.unidade, maiorMelhor: d.maiorMelhor, doMes: formatar(d.unidade, agora, moeda), mesPassado: temPassado ? formatar(d.unidade, p, moeda) : "sem dado", meta: metas.has(id) ? formatar(d.unidade, metas.get(id)!, moeda) : null, sugestao, faixa, faixaEmTexto: faixa ? `de ${formatar(d.unidade, faixa.de, moeda)} a ${formatar(d.unidade, faixa.ate, moeda)}` : null }
      }),
    }
    const historico = historicoEmTexto(messages.slice(0, -1), (p) => {
      const m = (p.data as { metas?: { metrica: string; alvo: number }[] } | undefined)?.metas
      return p.type === "data-propostas" && m ? `Metas propostas: ${m.map((x) => `${x.metrica} ${x.alvo}`).join(", ")}.` : null
    })
    const uso = usoVazio()
    return respostaEmStream(
      messages,
      c.req.raw.signal,
      async () => {
        // Com print anexado, a imagem vai junto (PD-209): a tela de outra ferramenta com as metas, por exemplo.
        const r = await conversarSobreMetas(ia, contexto, historico, await comAnexos(db, texto, ultima.parts ?? []), uso, c.req.raw.signal)
        const e = r.entrega
        if (e?.tipo === "propostas") return { texto: e.texto, partes: [{ tipo: "propostas", dado: { metas: e.metas } }] }
        if (e?.tipo === "pergunta") return { texto: e.texto, partes: e.sugestoes.length ? [{ tipo: "suggestions", dado: { items: e.sugestoes } }] : [] }
        return r.texto ? { texto: r.texto } : null
      },
      () => waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "metas", modelo: ia.modelo, uso, origem: ia.origem })),
    )
  })

  app.put("/api/empresas/:empresa/regras/:regra", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const regra = Regra.safeParse(c.req.param("regra"))
    const ligar = Ligar.safeParse(await corpo(c))
    if (!empresa.success || !regra.success || !ligar.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "ligar_regra", { p_empresa: empresa.data, p_regra: regra.data, p_ligada: ligar.data.ligada })
  })

  app.get("/api/empresas/:empresa/achados", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("achados_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ achados: data ?? [] })
  })

  app.post("/api/achados/:achado/triagem", autenticado, async (c) => {
    const achado = Id.safeParse(c.req.param("achado"))
    const t = Triagem.safeParse(await corpo(c))
    if (!achado.success || !t.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "triar_achado", { p_achado: achado.data, p_acao: t.data.acao, p_texto: t.data.texto ?? null, p_criterio: t.data.criterio ?? null })
  })
}
