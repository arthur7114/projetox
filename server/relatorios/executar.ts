import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { enviarRelatorio, type SecaoDoEmail } from "../email.js"
import { iaDaEmpresa } from "../ia/configuracao.js"
import { registrarUso, type IaPronta } from "../ia/modelo.js"
import { faixa } from "../ia/textos.js"
import { montarCorpo } from "./corpo.js"
import { escreverResumo } from "./resumo.js"
import type { ContextoDaExecucao, Corpo, Entrega } from "./tipos.js"

// Uma execução de relatório ou de resumo da IA, do contexto aberto (`relatorio_iniciar`) ao fim (`relatorio_concluir`):
// monta o corpo, cobra o resumo, entrega no aplicativo (sempre: a execução gravada é a entrega) e por e-mail (Resend,
// quando configurado) e grava o retrato. O mesmo caminho para a agenda e para o "Gerar agora"; muda quem lê e quem paga.

/** Débito de 1 crédito do resumo: com a sessão (`cobrar`) no "Gerar agora", em nome de quem criou (`ia_cobrar`) na agenda. */
export type Cobranca = (titulo: string) => Promise<"ok" | "sem_saldo" | "erro">

export type OpcoesDaExecucao = {
  leitor: SupabaseClient
  cobrar: Cobranca
  /** Hora-limite (ms) para a IA: o resumo é interrompido antes dela. */
  prazo: number
  /** A IA já resolvida pela rota (o "Gerar agora" confere antes de abrir a execução). */
  ia?: IaPronta | null
}

/** Por que não deu: a rota escolhe o código HTTP; a tela, o texto. */
export type Motivo = "sem_dado" | "sem_saldo" | "ia_sem_configuracao" | "ia_sem_resposta" | "erro_interno"

export type Resultado = { execucao: string; estado: "ok" | "erro" | "sem_saldo"; motivo?: Motivo }

const NOTAS: Record<Motivo, string> = {
  sem_dado: "Sem dado da Meta Ads: conecte a conta em Integrações ou espere a primeira sincronização.",
  sem_saldo: "Sem créditos de IA no espaço.",
  ia_sem_configuracao: "A IA não está configurada: conecte o OpenRouter em Integrações.",
  ia_sem_resposta: "A IA não respondeu desta vez.",
  erro_interno: "Não deu para gerar agora.",
}

async function concluir(
  job: SupabaseClient,
  ctx: ContextoDaExecucao,
  estado: Resultado["estado"],
  r: { corpo?: Corpo | null; nota: string; dadoAte?: string | null; creditos?: number; entregas?: Entrega[] },
): Promise<void> {
  const { error } = await job.rpc("relatorio_concluir", {
    p_execucao: ctx.execucao,
    p_estado: estado,
    p_corpo: r.corpo ?? null,
    p_nota: r.nota,
    p_dado_ate: r.dadoAte ?? null,
    p_creditos: r.creditos ?? 0,
    p_entregas: r.entregas ?? [],
  })
  if (error) throw new Error(`relatorio_concluir: ${error.message}`)
}

/** O corpo em seções de e-mail: os indicadores, as listas e a tabela; a evidência em linhas rotuladas. */
function secoesDoEmail(corpo: Corpo): SecaoDoEmail[] {
  if (corpo.tipo === "resumo_ia") {
    const a = corpo.resposta
    const linhas = [
      a.note,
      a.evidence.dado,
      a.evidence.interpretacao && `Interpretação: ${a.evidence.interpretacao}`,
      a.evidence.hipotese && `Hipótese: ${a.evidence.hipotese}`,
      a.evidence.recomendacao && `Recomendação: ${a.evidence.recomendacao}`,
    ].filter((l): l is string => !!l)
    return [
      { titulo: "O que você pediu", linhas: [corpo.instrucao] },
      {
        titulo: "Resposta",
        linhas,
        ...(a.kpis?.length ? { kpis: a.kpis.map((k) => ({ rotulo: k.label, valor: k.value, ...(k.delta ? { nota: k.delta } : {}) })) } : {}),
        ...(a.table ? { tabela: { colunas: a.table.columns, linhas: a.table.rows } } : {}),
      },
    ]
  }
  return corpo.blocos.map((b): SecaoDoEmail => {
    if (b.tipo === "evidencia")
      return { titulo: b.titulo, linhas: [b.dado, b.interpretacao, b.recomendacao && `Recomendação: ${b.recomendacao}`].filter((l): l is string => !!l) }
    if (b.tipo === "kpis") return { titulo: b.titulo, ...(b.subtitulo ? { subtitulo: b.subtitulo } : {}), kpis: b.kpis }
    if (b.tipo === "lista") return { titulo: b.titulo, linhas: b.itens }
    return { titulo: b.titulo, tabela: { colunas: b.colunas, linhas: b.linhas } }
  })
}

/** Por e-mail, um envio por pessoa (ninguém vê o endereço do outro), um de cada vez (limite do Resend). */
async function entregarPorEmail(ambiente: Ambiente, ctx: ContextoDaExecucao, corpo: Corpo): Promise<Entrega[]> {
  const para = ctx.teste ? [ctx.pessoa.email] : ctx.relatorio.emails
  if (!para.length) return []
  if (!ambiente.email) return para.map((p) => ({ canal: "email", para: p, estado: "nao_configurado", erro: "e-mail não configurado" }))
  const periodo = faixa(ctx.periodo.de, ctx.periodo.ate)
  const dados = {
    assunto: `${ctx.teste ? "Teste: " : ""}${ctx.relatorio.nome}, ${ctx.empresa.nome}, ${periodo}`,
    titulo: ctx.relatorio.nome,
    linha: `${ctx.empresa.nome}, ${corpo.tipo === "relatorio" && corpo.entidade ? `${corpo.entidade.nome}, ` : ""}${periodo}`,
    ...(corpo.tipo === "relatorio" && corpo.aviso ? { aviso: corpo.aviso } : {}),
    secoes: secoesDoEmail(corpo),
    fontes: corpo.tipo === "relatorio" ? corpo.fontes : corpo.resposta.sources,
    ...(ambiente.appUrl ? { link: `${ambiente.appUrl}/reports?execucao=${ctx.execucao}` } : {}),
    teste: ctx.teste,
  }
  const entregas: Entrega[] = []
  for (const p of para) {
    const ok = await enviarRelatorio(ambiente, { ...dados, para: p })
    entregas.push(ok ? { canal: "email", para: p, estado: "ok" } : { canal: "email", para: p, estado: "erro", erro: "o envio falhou" })
  }
  return entregas
}

export async function executar(ambiente: Ambiente, job: SupabaseClient, ctx: ContextoDaExecucao, op: OpcoesDaExecucao): Promise<Resultado> {
  const parar = async (estado: "erro" | "sem_saldo", motivo: Motivo, gastos = 0): Promise<Resultado> => {
    await concluir(job, ctx, estado, { nota: NOTAS[motivo], creditos: gastos })
    return { execucao: ctx.execucao, estado, motivo }
  }
  let creditos = 0
  try {
    if (!ctx.conta?.sincronizadaAte || ctx.conta.estado === "primeira_sincronizacao") return await parar("erro", "sem_dado")

    let corpo: Corpo
    let nota: string
    let dadoAte: string | null = null

    if (ctx.relatorio.tipo === "resumo_ia") {
      if (ctx.saldo < ctx.custo) return await parar("sem_saldo", "sem_saldo")
      const ia = op.ia === undefined ? await iaDaEmpresa(ambiente, job, ctx.empresa.id) : op.ia
      if (!ia) return await parar("erro", "ia_sem_configuracao")
      const limite = Math.max(10_000, op.prazo - Date.now() - 15_000)
      const escrito = await escreverResumo(ia, op.leitor, ctx, AbortSignal.timeout(limite))
      // Só a resposta com dado entregue pela IA gasta (PD-064, como no Perguntar à IA); sem saldo na hora, vai assim mesmo.
      if (escrito.resposta && !escrito.resposta.semDado) creditos = (await op.cobrar(`Resumo da IA: ${ctx.relatorio.nome}`)) === "ok" ? ctx.custo : 0
      await registrarUso(job, { empresa: ctx.empresa.id, pessoa: ctx.pessoa.id, funcionalidade: "resumos", modelo: ia.modelo, uso: escrito.uso, creditos })
      if (!escrito.answer) return await parar("erro", "ia_sem_resposta")
      const periodo = { ...ctx.periodo, rotulo: faixa(ctx.periodo.de, ctx.periodo.ate) }
      corpo = {
        versao: 1,
        tipo: "resumo_ia",
        titulo: ctx.relatorio.nome,
        instrucao: ctx.relatorio.instrucao ?? "",
        periodo,
        resposta: escrito.answer,
        ...(escrito.resposta?.sugestoes.length ? { sugestoes: escrito.resposta.sugestoes.slice(0, 3) } : {}),
      }
      nota = escrito.answer.evidence.dado ?? ctx.relatorio.nome
      dadoAte = ctx.conta.sincronizadaAte < ctx.periodo.ate ? ctx.conta.sincronizadaAte : ctx.periodo.ate
    } else {
      const montado = await montarCorpo(op.leitor, ctx)
      corpo = montado.corpo
      nota = montado.nota
      dadoAte = montado.dadoAte
    }

    const entregas: Entrega[] = [{ canal: "app", estado: "ok" }, ...(await entregarPorEmail(ambiente, ctx, corpo))]
    await concluir(job, ctx, "ok", { corpo, nota: nota.length > 300 ? `${nota.slice(0, 299)}…` : nota, dadoAte, creditos, entregas })
    return { execucao: ctx.execucao, estado: "ok" }
  } catch (e) {
    console.error("relatorios: execução", ctx.execucao, e)
    try {
      return await parar("erro", "erro_interno", creditos)
    } catch (x) {
      // O banco não fechou a execução: ela fica "rodando" e a agenda a marca com erro depois de 15 minutos.
      console.error("relatorios: concluir", ctx.execucao, x)
      return { execucao: ctx.execucao, estado: "erro", motivo: "erro_interno" }
    }
  }
}
