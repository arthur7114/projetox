import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { enviarRelatorios, type DadosDoRelatorio, type SecaoDoEmail } from "../email.js"
import { iaDaEmpresa } from "../ia/configuracao.js"
import { motivoDoOpenRouter, registrarUso, TEXTO_DO_OPENROUTER, type IaPronta, type MotivoDoOpenRouter, type Uso } from "../ia/modelo.js"
import { diaCurto, faixa } from "../ia/textos.js"
import { montarCorpo } from "./corpo.js"
import { escreverResumo } from "./resumo.js"
import { linkDeSaida } from "./sair.js"
import type { ContextoDaExecucao, Corpo, Entrega } from "./tipos.js"

// Uma execução de relatório ou de resumo da IA, do contexto aberto (`relatorio_iniciar`) ao fim (`relatorio_concluir`):
// monta o corpo, entrega no aplicativo (sempre: a execução gravada é a entrega) e por e-mail (Resend, quando
// configurado) para quem o banco pôs em `para`, e grava o retrato. O crédito do resumo é reservado ao abrir e a
// conclusão o confirma só com a resposta com dado (PD-064); qualquer outro fim o devolve, e a execução que cai no meio
// também (o banco a encerra depois de 15 minutos). O mesmo caminho para a agenda e para quem clica; muda quem lê e quem
// paga.

export type OpcoesDaExecucao = {
  leitor: SupabaseClient
  /** Hora-limite (ms) para a IA: o resumo é interrompido antes dela. */
  prazo: number
  /** A IA já resolvida pela rota (o "Gerar agora" confere antes de abrir a execução). */
  ia?: IaPronta | null
}

/** Por que não deu: a rota escolhe o código HTTP; a tela, o texto. */
export type Motivo = "sem_dado" | "sem_dado_no_periodo" | "sem_saldo" | "ia_sem_configuracao" | "ia_sem_resposta" | MotivoDoOpenRouter | "erro_interno"

export type Resultado = { execucao: string; estado: "ok" | "erro" | "sem_saldo"; motivo?: Motivo }

const NOTAS: Record<Motivo, string> = {
  sem_dado: "Sem dado da Meta Ads: conecte a conta em Integrações ou espere a primeira sincronização.",
  sem_dado_no_periodo: "A Meta Ads ainda não tem dado do período.",
  sem_saldo: "Sem créditos de IA no espaço.",
  ia_sem_configuracao: "A IA não está configurada: conecte o OpenRouter em Integrações.",
  ia_sem_resposta: "A IA não respondeu desta vez.",
  ...TEXTO_DO_OPENROUTER,
  erro_interno: "Não deu para gerar agora.",
}

/** Fecha a execução e devolve os créditos gastos (`p_cobrar` confirma a reserva do resumo com resposta com dado). */
async function concluir(
  job: SupabaseClient,
  ctx: ContextoDaExecucao,
  estado: Resultado["estado"],
  r: { corpo?: Corpo | null; nota: string; dadoAte?: string | null; cobrar?: number; entregas?: Entrega[] },
): Promise<number> {
  const { data, error } = await job.rpc("relatorio_concluir", {
    p_execucao: ctx.execucao,
    p_estado: estado,
    p_corpo: r.corpo ?? null,
    p_nota: r.nota,
    p_dado_ate: r.dadoAte ?? null,
    p_cobrar: r.cobrar ?? 0,
    p_entregas: r.entregas ?? [],
  })
  if (error) throw new Error(`relatorio_concluir: ${error.message}`)
  return typeof data === "number" ? data : 0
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

/**
 * Por e-mail, um por pessoa (ninguém vê o endereço do outro), num lote só por execução (limite do Resend), para quem o
 * banco pôs em `para`: a lista, só quem pediu o teste ou ninguém. Fora do teste, o rodapé diz quem configurou e como
 * sair. O lote sai ou não sai inteiro.
 */
async function entregarPorEmail(ambiente: Ambiente, ctx: ContextoDaExecucao, corpo: Corpo): Promise<Entrega[]> {
  const para = ctx.para
  if (!para.length) return []
  if (ctx.limite) return para.map((p) => ({ canal: "email", para: p, estado: "erro", erro: "limite diário de e-mails do espaço" }))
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
  const lote: DadosDoRelatorio[] = para.map((p) => ({
    ...dados,
    para: p,
    ...(ctx.teste
      ? {}
      : { lista: { quem: ctx.criador?.nome ?? null, empresa: ctx.empresa.nome, sair: linkDeSaida(ambiente, ctx.relatorio.id, p), responderPara: ctx.criador?.email ?? null } }),
  }))
  const ok = await enviarRelatorios(ambiente, lote, `relatorio:${ctx.execucao}`)
  return para.map((p) => (ok ? { canal: "email", para: p, estado: "ok" } : { canal: "email", para: p, estado: "erro", erro: "o envio falhou" }))
}

export async function executar(ambiente: Ambiente, job: SupabaseClient, ctx: ContextoDaExecucao, op: OpcoesDaExecucao): Promise<Resultado> {
  const parar = async (estado: "erro" | "sem_saldo", motivo: Motivo, nota = NOTAS[motivo]): Promise<Resultado> => {
    await concluir(job, ctx, estado, { nota })
    return { execucao: ctx.execucao, estado, motivo }
  }
  // O uso da IA é medido sempre que ela rodou (Q86 A), com o crédito que a execução de fato gastou.
  let usoDaIa: { modelo: string; uso: Uso } | null = null
  let creditos = 0
  try {
    const sincronizada = ctx.conta?.sincronizadaAte
    if (!sincronizada || ctx.conta?.estado === "primeira_sincronizacao") return await parar("erro", "sem_dado")
    // Nenhum dia do período sincronizado: sem relatório de zeros (PD-087), nem resumo da IA sobre nada.
    if (sincronizada < ctx.periodo.de)
      return await parar("erro", "sem_dado_no_periodo", `A Meta Ads tem dado até ${diaCurto(sincronizada)}, antes do período (${faixa(ctx.periodo.de, ctx.periodo.ate)}).`)

    let corpo: Corpo
    let nota: string
    let dadoAte: string | null = null
    let cobrar = 0

    if (ctx.relatorio.tipo === "resumo_ia") {
      // O crédito foi reservado ao abrir (`relatorio_iniciar`); sem reserva, o espaço estava sem saldo.
      if (!ctx.reservado) return await parar("sem_saldo", "sem_saldo")
      const ia = op.ia === undefined ? await iaDaEmpresa(ambiente, job, ctx.empresa.id) : op.ia
      if (!ia) return await parar("erro", "ia_sem_configuracao")
      const limite = Math.max(10_000, op.prazo - Date.now() - 15_000)
      const escrito = await escreverResumo(ia, op.leitor, ctx, AbortSignal.timeout(limite))
      usoDaIa = { modelo: ia.modelo, uso: escrito.uso }
      if (!escrito.answer) return await parar("erro", "ia_sem_resposta")
      // Só a resposta com dado entregue pela IA gasta (PD-064, como no Perguntar à IA): a conclusão confirma a reserva.
      if (escrito.resposta && !escrito.resposta.semDado) cobrar = ctx.custo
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
      dadoAte = sincronizada < ctx.periodo.ate ? sincronizada : ctx.periodo.ate
    } else {
      const montado = await montarCorpo(op.leitor, ctx)
      corpo = montado.corpo
      nota = montado.nota
      dadoAte = montado.dadoAte
    }

    const entregas: Entrega[] = [{ canal: "app", estado: "ok" }, ...(await entregarPorEmail(ambiente, ctx, corpo))]
    creditos = await concluir(job, ctx, "ok", { corpo, nota: nota.length > 300 ? `${nota.slice(0, 299)}…` : nota, dadoAte, cobrar, entregas })
    return { execucao: ctx.execucao, estado: "ok" }
  } catch (e) {
    console.error("relatorios: execução", ctx.execucao, e)
    // A conta do OpenRouter recusou o resumo (chave, saldo, modelo): o motivo diz o que fazer; o resto é falha nossa.
    const motivo: Motivo = motivoDoOpenRouter(e) ?? "erro_interno"
    try {
      return await parar("erro", motivo)
    } catch (x) {
      // O banco não fechou a execução: ela fica "rodando" e a agenda a marca com erro depois de 15 minutos.
      console.error("relatorios: concluir", ctx.execucao, x)
      return { execucao: ctx.execucao, estado: "erro", motivo }
    }
  } finally {
    if (usoDaIa) {
      const { modelo, uso } = usoDaIa
      await registrarUso(job, { empresa: ctx.empresa.id, pessoa: ctx.pessoa.id, funcionalidade: "resumos", modelo, uso, creditos }).catch((e: unknown) =>
        console.error("relatorios: uso da IA", e),
      )
    }
  }
}
