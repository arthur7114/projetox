import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { enviarRelatorios, type DadosDoRelatorio, type SecaoDoEmail } from "../email.js"
import { iaDaEmpresa } from "../ia/configuracao.js"
import { motivoDoOpenRouter, registrarUso, TEXTO_DO_OPENROUTER, usoVazio, type IaPronta, type MotivoDoOpenRouter, type OrigemDaIa, type Uso } from "../ia/modelo.js"
import { diaCurto, faixa } from "../ia/textos.js"
import { pecaEmLinhas } from "./pecas-em-texto.js"
import { montarCorpo } from "./corpo.js"
import { lerBlocos } from "./blocos.js"
import { escreverLeitura, escreverTextos } from "./leitura.js"
import { escreverResumo } from "./resumo.js"
import { linkDeSaida } from "./sair.js"
import type { Bloco, ContextoDaExecucao, Corpo, Entrega, Leitor } from "./tipos.js"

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
    if (b.tipo === "leitura") return { titulo: b.titulo, linhas: [b.texto, ...b.destaques] }
    // Os blocos do documento (PD-211): o título sozinho, o texto como linha e a peça em linhas de texto.
    if (b.tipo === "titulo") return { titulo: b.titulo }
    if (b.tipo === "texto") return { titulo: b.titulo, linhas: b.semTexto ? [] : [b.texto] }
    if (b.tipo === "peca") return { titulo: b.titulo, linhas: pecaEmLinhas(b.dados, corpo.moeda) }
    return { titulo: b.titulo, tabela: { colunas: b.colunas, linhas: b.linhas } }
  }).filter((x) => x.titulo || x.linhas?.length || x.kpis?.length || x.tabela)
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

/** Para quem é o relatório (o job lê também na agenda); sem leitor, ou num banco sem a tabela, nulo. */
async function leitorDe(job: SupabaseClient, relatorio: string): Promise<Leitor | null> {
  const { data, error } = await job.rpc("leitor_do_relatorio", { p_relatorio: relatorio })
  if (error) {
    if (error.code !== "PGRST202") console.error("relatorios: leitor", error.message)
    return null
  }
  const l = data as { publico?: string; objetivo?: string | null; foco?: string } | null
  if (!l?.publico) return null
  const foco = l.foco === "diretoria" || l.foco === "midia" || l.foco === "criativos" ? l.foco : "geral"
  return { publico: l.publico, objetivo: l.objetivo ?? null, foco }
}

/** Os blocos do documento (PD-211), já validados; sem blocos (ou banco sem a função), o relatório segue pelas seções. */
async function blocosDe(job: SupabaseClient, relatorio: string, v: ContextoDaExecucao["empresa"]["vocabulario"]) {
  const { data, error } = await job.rpc("blocos_do_relatorio", { p_relatorio: relatorio })
  if (error) {
    if (error.code !== "PGRST202") console.error("relatorios: blocos", error.message)
    return null
  }
  return lerBlocos(data, v)
}

/** Soma dois usos da IA (a leitura para quem lê e os textos do documento, na mesma execução). */
function somarUsos(a: Uso, b: Uso): Uso {
  return Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, (Number((a as Record<string, unknown>)[k]) || 0) + (Number((b as Record<string, unknown>)[k]) || 0)])) as Uso
}

export async function executar(ambiente: Ambiente, job: SupabaseClient, ctx: ContextoDaExecucao, op: OpcoesDaExecucao): Promise<Resultado> {
  const parar = async (estado: "erro" | "sem_saldo", motivo: Motivo, nota = NOTAS[motivo]): Promise<Resultado> => {
    await concluir(job, ctx, estado, { nota })
    return { execucao: ctx.execucao, estado, motivo }
  }
  // O uso da IA é medido sempre que ela rodou (Q86 A), com o crédito que a execução de fato gastou.
  let usoDaIa: { modelo: string; uso: Uso; origem: OrigemDaIa } | null = null
  try {
    const sincronizada = ctx.conta?.sincronizadaAte
    if (!sincronizada || ctx.conta?.estado === "primeira_sincronizacao") return await parar("erro", "sem_dado")
    // Nenhum dia do período sincronizado: sem relatório de zeros (PD-087), nem resumo da IA sobre nada.
    if (sincronizada < ctx.periodo.de)
      return await parar("erro", "sem_dado_no_periodo", `A Meta Ads tem dado até ${diaCurto(sincronizada)}, antes do período (${faixa(ctx.periodo.de, ctx.periodo.ate)}).`)

    let corpo: Corpo
    let nota: string
    let dadoAte: string | null = null
    if (ctx.relatorio.tipo === "resumo_ia") {
      // Os créditos saíram do produto (PD-131): o resumo roda sem saldo. A agenda ainda reserva 1 crédito ao abrir, quando
      // há (`relatorio_iniciar`), e a conclusão sem cobrar devolve a reserva.
      const ia = op.ia === undefined ? await iaDaEmpresa(ambiente, job, ctx.empresa.id) : op.ia
      if (!ia) return await parar("erro", "ia_sem_configuracao")
      const limite = Math.max(10_000, op.prazo - Date.now() - 15_000)
      const escrito = await escreverResumo(ia, op.leitor, ctx, AbortSignal.timeout(limite))
      usoDaIa = { modelo: ia.modelo, uso: escrito.uso, origem: ia.origem }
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
      dadoAte = sincronizada < ctx.periodo.ate ? sincronizada : ctx.periodo.ate
    } else {
      // Para quem é (PD-147): o leitor muda os blocos e, com a IA do espaço, abre o retrato com a leitura para ele.
      const [paraQuem, documento] = await Promise.all([leitorDe(job, ctx.relatorio.id), blocosDe(job, ctx.relatorio.id, ctx.empresa.vocabulario)])
      const montado = await montarCorpo(op.leitor, ctx, paraQuem, documento)
      corpo = montado.corpo
      nota = montado.nota
      dadoAte = montado.dadoAte
      if (paraQuem && corpo.tipo === "relatorio") {
        const ia = op.ia === undefined ? await iaDaEmpresa(ambiente, job, ctx.empresa.id).catch(() => null) : op.ia
        if (ia) {
          const uso = usoVazio()
          try {
            const limite = Math.max(10_000, op.prazo - Date.now() - 20_000)
            const l = await escreverLeitura(ia, corpo, paraQuem, ctx.empresa, uso, AbortSignal.timeout(limite))
            if (l) {
              const bloco: Bloco = { tipo: "leitura", secao: "leitura", titulo: `Para ${paraQuem.publico}`, texto: l.texto, destaques: l.destaques }
              corpo = { ...corpo, blocos: [bloco, ...corpo.blocos] }
            }
          } catch (e) {
            // A leitura é um acréscimo: sem ela, o relatório sai com os números.
            console.error("relatorios: leitura para quem lê", ctx.execucao, e instanceof Error ? e.message : e)
          } finally {
            usoDaIa = { modelo: ia.modelo, uso, origem: ia.origem }
          }
        }
      }
    }

    // Os textos da IA do documento (PD-211): todos numa chamada, sobre o retrato montado. Sem IA, o bloco sai com o aviso.
    if (corpo.tipo === "relatorio") {
      const pedidos = corpo.blocos.flatMap((b) => (b.tipo === "texto" && b.semTexto && b.id && b.instrucao ? [{ id: b.id, instrucao: b.instrucao }] : []))
      if (pedidos.length) {
        const ia = op.ia === undefined ? await iaDaEmpresa(ambiente, job, ctx.empresa.id).catch(() => null) : op.ia
        if (ia) {
          const uso = usoVazio()
          try {
            const limite = Math.max(10_000, op.prazo - Date.now() - 20_000)
            const leitorDoCorpo = corpo.leitor ?? null
            const textos = await escreverTextos(ia, corpo, pedidos, leitorDoCorpo, ctx.empresa, uso, AbortSignal.timeout(limite))
            corpo = { ...corpo, blocos: corpo.blocos.map((b) => (b.tipo === "texto" && b.id && textos.has(b.id) ? { ...b, texto: textos.get(b.id)!, semTexto: undefined } : b)) }
          } catch (e) {
            console.error("relatorios: textos da IA", ctx.execucao, e instanceof Error ? e.message : e)
          } finally {
            usoDaIa = usoDaIa ? { ...usoDaIa, uso: somarUsos(usoDaIa.uso, uso) } : { modelo: ia.modelo, uso, origem: ia.origem }
          }
        }
      }
    }

    const entregas: Entrega[] = [{ canal: "app", estado: "ok" }, ...(await entregarPorEmail(ambiente, ctx, corpo))]
    await concluir(job, ctx, "ok", { corpo, nota: nota.length > 300 ? `${nota.slice(0, 299)}…` : nota, dadoAte, cobrar: 0, entregas })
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
      const { modelo, uso, origem } = usoDaIa
      await registrarUso(job, { empresa: ctx.empresa.id, pessoa: ctx.pessoa.id, funcionalidade: ctx.relatorio.tipo === "resumo_ia" ? "resumos" : "relatorios", modelo, uso, origem }).catch((e: unknown) =>
        console.error("relatorios: uso da IA", e),
      )
    }
  }
}
