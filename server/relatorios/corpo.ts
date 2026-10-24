import type { SupabaseClient } from "@supabase/supabase-js"

import { lerWidget, type Melhor, type Widget } from "../../shared/widgets/esquema.js"
import { calcularPecas, leitorDaPessoa } from "../dashboards/dados.js"
import { miniaturasDe } from "../fontes/miniaturas.js"
import { somarDias } from "../fontes/meta.js"
import { diaCurto, faixa, somar, type Somas } from "../ia/textos.js"
import { somas, type LinhaDoBanco } from "../rotas/midia.js"
import {
  comparacaoDoPeriodo,
  diasNoMes,
  formatar,
  inicioDoMes,
  juntar,
  lerMeta,
  metricas,
  metricasComMeta,
  minuscula,
  nomeDoMes,
  ponto,
  SEVERIDADE,
  valorDe,
  variacao,
  type IdDaMetrica,
} from "./formato.js"
import { secoesDosBlocos, TITULO_DA_SECAO, type BlocoDoDocumento } from "./blocos.js"
import { SECOES, type Bloco, type ContextoDaExecucao, type CorpoDoRelatorio, type Grafico, type Kpi, type Leitor, type Secao } from "./tipos.js"

// O corpo do relatório, montado no servidor do dado da Meta Ads, das metas e dos achados (PD-092 · contrato 08). Cada
// seção escolhida vira um bloco (evidência · indicadores · lista · tabela), na ordem fixa das seções; seção sem fonte
// conectada não existe (Produtos e Funil voltam com a loja · PD-095). Lê com a sessão de quem gerou ou, na agenda, em
// nome de quem criou (leitor.ts): o mesmo dado que a pessoa veria nas telas.

type Dia = Somas & { dia: string }
type Entidade = LinhaDoBanco & { id: string; nome: string }
type Achado = {
  id: string
  entidadeId: string
  entidade: string
  grupo: string
  severidade: string
  titulo: string
  estado: string
  decisao: { texto?: string; criterio?: string | null; verificarEm?: string } | null
  leitura: { interpretacao?: string; hipotese?: string; recomendacao?: string } | null
}

const ORDEM_DA_SEVERIDADE: Record<string, number> = { high: 0, medium: 1, info: 2, opportunity: 3 }

async function lerDias(leitor: SupabaseClient, empresa: string, de: string, ate: string, campanha: string | null): Promise<Dia[]> {
  const { data, error } = await leitor.rpc("midia_dias_da_empresa", { p_empresa: empresa, p_de: de, p_ate: ate, p_campanha: campanha })
  if (error) throw new Error(`midia_dias_da_empresa: ${error.message}`)
  return ((data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => ({ dia: l.dia, ...somas(l) }))
}

async function lerEntidades(leitor: SupabaseClient, empresa: string, nivel: string, de: string, ate: string, pai: string | null, id: string | null = null): Promise<Entidade[]> {
  const { data, error } = await leitor.rpc("midia_por_entidade", { p_empresa: empresa, p_de: de, p_ate: ate, p_nivel: nivel, p_pai: pai, p_id: id })
  if (error) throw new Error(`midia_por_entidade: ${error.message}`)
  return (data ?? []) as Entidade[]
}

async function lerMetas(leitor: SupabaseClient, empresa: string, mes: string): Promise<Map<IdDaMetrica, number>> {
  const { data, error } = await leitor.rpc("metas_da_empresa", { p_empresa: empresa, p_mes: mes })
  if (error) throw new Error(`metas_da_empresa: ${error.message}`)
  const metas = (data as { metas?: { metrica: IdDaMetrica; alvo: number | string }[] } | null)?.metas ?? []
  return new Map(metas.map((m) => [m.metrica, Number(m.alvo)]))
}

async function lerAchados(leitor: SupabaseClient, empresa: string): Promise<Achado[]> {
  const { data, error } = await leitor.rpc("achados_da_empresa", { p_empresa: empresa })
  if (error) throw new Error(`achados_da_empresa: ${error.message}`)
  return (data ?? []) as Achado[]
}

const vazio = (titulo: string, secao: Secao, texto: string): Bloco => ({ tipo: "lista", secao, titulo, itens: [texto], vazio: true })

/** Só os widgets que passam no schema da biblioteca (um gráfico ruim nunca derruba o retrato). */
const validos = (ws: unknown[]): Widget[] => ws.map(lerWidget).filter((w): w is Widget => w !== null)

/**
 * O corpo do relatório. `paraQuem` (PD-147) muda o que entra: com o foco em criativos, o bloco dos anúncios com a
 * miniatura. Os gráficos (PD-148) vão em cada bloco como widgets da biblioteca: os números com a variação e a minilinha,
 * o progresso e a cascata da meta, a comparação com o período anterior em antes e depois e na linha por dia, e o ranking
 * das campanhas. O e-mail fica com o texto dos blocos.
 */
export async function montarCorpo(
  leitor: SupabaseClient,
  ctx: ContextoDaExecucao,
  paraQuem: Leitor | null = null,
  /** Os blocos do documento (PD-211): com eles, o corpo segue a ordem deles; sem, as seções de sempre. */
  documento: BlocoDoDocumento[] | null = null,
): Promise<{ corpo: CorpoDoRelatorio; nota: string; dadoAte: string | null }> {
  const r = ctx.relatorio
  const empresa = ctx.empresa.id
  const v = ctx.empresa.vocabulario
  const defs = metricas(v)
  const moeda = ctx.conta?.moeda ?? "BRL"
  const fm = (id: IdDaMetrica, s: Somas) => formatar(defs[id].unidade, valorDe(id, s), moeda)
  const resultado = minuscula(defs.leads.rotulo)
  const { de, ate } = ctx.periodo
  const comp = comparacaoDoPeriodo(r.periodo.tipo, de, ate)
  const campanha = r.entidade?.nivel === "campanha" ? r.entidade.id : null
  const pedidas = documento ? secoesDosBlocos(documento) : r.secoes
  const tem = (s: Secao) => pedidas.includes(s)
  const escopo = r.escopo ?? "empresa"
  const sincronizada = ctx.conta?.sincronizadaAte ?? null
  const dadoAte = sincronizada ? (sincronizada < ate ? sincronizada : ate) : null
  const mesDe = inicioDoMes(ate)

  const precisaMes = tem("indicadores_vs_meta") || tem("resumo_do_dia") || tem("resumo_executivo")
  // O texto da IA do documento (PD-211) lê o dado do período: os totais, as campanhas e os achados abertos.
  const comTextoDaIa = !!documento?.some((b) => b.tipo === "texto" && b.modo === "ia")
  const precisaFilhos = tem("campanhas") || tem("o_que_mudou") || comTextoDaIa
  const precisaMetas = tem("indicadores_vs_meta") || tem("resumo_executivo") || tem("resumo_do_dia")
  const precisaAchados = tem("precisa_de_acao") || tem("recomendacoes") || tem("proximas_acoes") || tem("resumo_executivo") || comTextoDaIa
  const comCriativos = paraQuem?.foco === "criativos"
  // O mês passado, para dizer algo onde não há meta ("sem meta · mês passado R$ 900").
  const mesPassadoDe = inicioDoMes(somarDias(mesDe, -1))
  const mesPassadoAte = somarDias(mesDe, -1)
  const nivelDosFilhos = campanha ? "conjunto" : "campanha"
  const sem = <T,>(): Promise<T[]> => Promise.resolve([])

  const [dias, diasAntes, doMesLido, filhos, filhosAntes, metas, achados, cabecalho, mesPassadoLido, anuncios] = await Promise.all([
    lerDias(leitor, empresa, de, ate, campanha),
    lerDias(leitor, empresa, comp.de, comp.ate, campanha),
    precisaMes && de !== mesDe ? lerDias(leitor, empresa, mesDe, ate, campanha) : sem<Dia>(),
    precisaFilhos ? lerEntidades(leitor, empresa, nivelDosFilhos, de, ate, campanha) : sem<Entidade>(),
    precisaFilhos ? lerEntidades(leitor, empresa, nivelDosFilhos, comp.de, comp.ate, campanha) : sem<Entidade>(),
    precisaMetas ? lerMetas(leitor, empresa, mesDe) : Promise.resolve(new Map<IdDaMetrica, number>()),
    precisaAchados ? lerAchados(leitor, empresa) : sem<Achado>(),
    campanha ? lerEntidades(leitor, empresa, "campanha", de, ate, null, campanha) : sem<Entidade>(),
    tem("indicadores_vs_meta") && !campanha ? lerDias(leitor, empresa, mesPassadoDe, mesPassadoAte, null).catch(() => [] as Dia[]) : sem<Dia>(),
    comCriativos ? lerEntidades(leitor, empresa, "anuncio", de, ate, null).catch(() => [] as Entidade[]) : sem<Entidade>(),
  ])
  const mesPassado = somar(mesPassadoLido)
  const doMes = precisaMes && de === mesDe ? dias : doMesLido
  const nomeDaCampanha = campanha ? (cabecalho[0]?.nome ?? r.entidade?.nome ?? campanha) : null
  const quem = nomeDaCampanha ? `${nomeDaCampanha}, ` : ""

  const total = somar(dias)
  const antes = somar(diasAntes)
  const temComparacao = antes.investimento > 0 || antes.impressoes > 0
  const mes = somar(doMes)
  const fimDoMes = dadoAte && dadoAte >= mesDe ? dadoAte : ate
  const fracao = Math.min(1, Number(fimDoMes.slice(8, 10)) / diasNoMes(ate))
  const dComp = (id: IdDaMetrica) => variacao(defs[id], valorDe(id, total), valorDe(id, antes))

  // Os gráficos (PD-148), na biblioteca de widgets: a mesma casca (moeda, fonte e período) e o sentido de cada métrica.
  const casca = { moeda, fonte: "Meta Ads", periodo: { rotulo: faixa(de, ate), de, ate } }
  const comparacao = temComparacao ? { comparacao: { rotulo: `vs ${faixa(comp.de, comp.ate)}` } } : {}
  const melhorDe = (id: IdDaMetrica): Melhor => (id === "spend" ? "neutro" : defs[id].maiorMelhor ? "maior" : "menor")
  const vw = (id: IdDaMetrica, s: Somas) => {
    const x = valorDe(id, s)
    return x === null || !Number.isFinite(x) ? null : Math.round(x * 10_000) / 10_000
  }
  const principais: IdDaMetrica[] = v === "venda" ? ["spend", "leads", "cpl", "roas"] : ["spend", "leads", "cpl", "ctr"]

  const doEscopo = achados.filter((a) => !campanha || a.entidadeId === campanha)
  const acao = doEscopo
    .filter((a) => a.grupo === "action" && (a.estado === "aberto" || a.estado === "visto"))
    .sort((a, b) => (ORDEM_DA_SEVERIDADE[a.severidade] ?? 9) - (ORDEM_DA_SEVERIDADE[b.severidade] ?? 9))
  const decididos = doEscopo.filter((a) => a.estado === "decidido" && a.decisao?.texto)
  const decisaoEmTexto = (a: Achado) => {
    const d = a.decisao!
    const verificar = d.verificarEm ? ` Verificar em ${diaCurto(d.verificarEm)}${d.criterio ? `: ${ponto(minuscula(d.criterio))}` : "."}` : ""
    return `${a.titulo}. Decisão: ${ponto(minuscula(d.texto!))}${verificar}`
  }

  const blocos: Partial<Record<Secao, Bloco>> = {}

  if (tem("resumo_do_dia")) {
    const dia = dadoAte && dadoAte >= de ? dadoAte : ate
    const doDia = dias.find((d) => d.dia === dia) ?? { dia, ...somar([]) }
    const custoMeta = metas.get("cpl")
    blocos.resumo_do_dia = {
      tipo: "kpis",
      secao: "resumo_do_dia",
      titulo: "Resumo do dia",
      subtitulo: `${quem}${diaCurto(dia)}`,
      kpis: [
        { rotulo: "Investimento", valor: fm("spend", doDia), nota: `no mês, ${fm("spend", mes)}` },
        { rotulo: defs.leads.rotulo, valor: fm("leads", doDia), nota: `no mês, ${fm("leads", mes)}` },
        {
          rotulo: defs.cpl.rotulo,
          valor: fm("cpl", doDia),
          // Sem resultado no mês, o custo não existe: a nota some (nunca "no mês, —" · PD-046).
          ...(custoMeta && !campanha
            ? { nota: `meta ${formatar("brl", custoMeta, moeda)}` }
            : valorDe("cpl", mes) !== null
              ? { nota: `no mês, ${fm("cpl", mes)}` }
              : {}),
        },
      ],
    }
  }

  if (tem("resumo_executivo")) {
    const dCusto = dComp("cpl")
    const dRoas = dComp("roas")
    // O custo sem resultado e o ROAS sem investimento não existem: o termo sai da frase (nunca "CPL —" · PD-046).
    const partes = [
      `investimento ${fm("spend", total)}`,
      `${fm("leads", total)} ${resultado}`,
      ...(valorDe("cpl", total) !== null ? [`${defs.cpl.rotulo} ${fm("cpl", total)}${dCusto ? ` (${dCusto.texto})` : ""}`] : []),
      ...(v === "venda" && valorDe("roas", total) !== null ? [`ROAS ${fm("roas", total)}${dRoas ? ` (${dRoas.texto})` : ""}`] : []),
    ]
    const dado = `${quem}${faixa(de, ate)}${temComparacao ? ` vs ${faixa(comp.de, comp.ate)}` : ""}: ${juntar(partes)}.`

    // A leitura pelas metas do mês (como Metas e o Início); sem meta, pelo que mudou contra o período anterior.
    const leituras: string[] = []
    if (!campanha) {
      const ids: IdDaMetrica[] = escopo === "midia" ? ["spend", "cpl"] : ["leads", "cpl"]
      for (const id of ids) {
        const alvo = metas.get(id)
        const l = alvo ? lerMeta(defs[id], alvo, valorDe(id, mes), fracao, moeda) : null
        if (l) leituras.push(`${defs[id].rotulo} do mês: ${l.rotulo}, ${l.alvo}${l.projecao ? `, ${l.projecao}` : ""}.`)
      }
    }
    if (!leituras.length) {
      const mudou = (["leads", "cpl"] as IdDaMetrica[]).map((id) => [defs[id].rotulo, dComp(id)?.texto] as const).filter(([, d]) => d && d !== "0%")
      leituras.push(temComparacao && mudou.length ? `${juntar(mudou.map(([m, d], i) => `${i ? minuscula(m) : m} ${d}`))} vs o período anterior.` : "Sem dado no período anterior para comparar.")
    }
    const principal = acao.find((a) => a.leitura?.recomendacao)
    const decidido = decididos[0]
    blocos.resumo_executivo = {
      widgets: validos([
        {
          ...casca,
          ...comparacao,
          tipo: "numeros",
          titulo: "O período em números",
          dados: {
            itens: principais.map((id) => ({
              rotulo: defs[id].rotulo,
              valor: vw(id, total),
              unidade: defs[id].unidade,
              melhor: melhorDe(id),
              ...(temComparacao ? { anterior: vw(id, antes) } : {}),
              ...(dias.length >= 2 && dias.length <= 92 ? { sparkline: dias.map((d) => vw(id, d)) } : {}),
            })),
          },
        },
      ]),
      tipo: "evidencia",
      secao: "resumo_executivo",
      titulo: "Resumo executivo",
      dado,
      interpretacao: leituras.join(" "),
      ...(principal
        ? { recomendacao: ponto(principal.leitura!.recomendacao!) }
        : decidido
          ? { recomendacao: `Decidido: ${ponto(minuscula(decidido.decisao!.texto!))}${decidido.decisao!.verificarEm ? ` Verificar em ${diaCurto(decidido.decisao!.verificarEm)}.` : ""}` }
          : {}),
    }
  }

  if (tem("indicadores_vs_meta")) {
    if (!campanha) {
      const ids = metricasComMeta(v).filter((id) => ["spend", "leads", "cpl", "roas"].includes(id) || metas.has(id))
      const kpis: Kpi[] = ids.map((id) => {
        const valor = valorDe(id, mes)
        const alvo = metas.get(id)
        const l = alvo ? lerMeta(defs[id], alvo, valor, fracao, moeda) : null
        return {
          rotulo: defs[id].rotulo,
          valor: formatar(defs[id].unidade, valor, moeda),
          // Sem meta, o mês passado como referência (o relatório sem meta "não dizia nada").
          nota: l ? [l.alvo, l.rotulo, l.projecao].filter(Boolean).join(", ") : mesPassadoLido.length && valorDe(id, mesPassado) !== null ? `sem meta · ${nomeDoMes(mesPassadoDe)}: ${formatar(defs[id].unidade, valorDe(id, mesPassado), moeda)}` : "sem meta",
          ...(l ? { tom: l.status === "on-track" ? ("bom" as const) : l.status === "below" ? ("ruim" as const) : ("neutro" as const) } : {}),
        }
      })
      const principal: IdDaMetrica = escopo === "midia" ? "spend" : "leads"
      let acumulado = 0
      const grafico: Grafico = {
        nome: principal === "spend" ? "Investimento acumulado" : `${defs.leads.rotulo} ${v === "venda" ? "acumuladas" : "acumulados"}`,
        unidade: principal === "spend" ? "brl" : "int",
        pontos: doMes.map((d) => {
          acumulado += principal === "spend" ? d.investimento : d.resultado
          return { dia: d.dia, valor: Math.round(acumulado * 100) / 100 }
        }),
        meta: metas.get(principal) ?? null,
        diasNoMes: diasNoMes(ate),
      }
      const mesNome = nomeDoMes(ate)
      const comMeta = ids.filter((id) => metas.has(id))
      const diaDoMes = Number(fimDoMes.slice(8, 10))
      const alvoPrincipal = metas.get(principal)
      blocos.indicadores_vs_meta = {
        widgets: validos([
          ...(alvoPrincipal
            ? [
                {
                  ...casca,
                  periodo: { rotulo: `${mesNome} até ${diaCurto(fimDoMes)}`, de: mesDe, ate: fimDoMes },
                  tipo: "cascata_meta",
                  titulo: `${principal === "spend" ? "Orçamento" : defs.leads.rotulo} do mês: cascata da meta`,
                  unidade: defs[principal].unidade,
                  dados: { atual: valorDe(principal, mes) ?? 0, meta: alvoPrincipal, diaDoMes: Math.max(1, diaDoMes), diasNoMes: diasNoMes(ate), melhor: principal === "spend" ? "neutro" : "maior" },
                },
              ]
            : []),
          ...(comMeta.length
            ? [
                {
                  ...casca,
                  periodo: { rotulo: `${mesNome} até ${diaCurto(fimDoMes)}`, de: mesDe, ate: fimDoMes },
                  tipo: "progresso_meta",
                  titulo: "Cada meta do mês",
                  dados: { itens: comMeta.map((id) => ({ rotulo: defs[id].rotulo, atual: vw(id, mes), meta: metas.get(id)!, unidade: defs[id].unidade, melhor: melhorDe(id), ...(defs[id].cumulativa ? { ritmo: fracao } : {}) })) },
                },
              ]
            : []),
        ]),
        tipo: "kpis",
        secao: "indicadores_vs_meta",
        titulo: "Indicadores vs meta",
        subtitulo: `${mesNome.charAt(0).toUpperCase()}${mesNome.slice(1)} até ${diaCurto(fimDoMes)}`,
        kpis,
        grafico,
      }
    } else {
      // Relatório de uma campanha: a meta do mês é da empresa; só as taxas servem de referência ("meta da conta").
      const ids: IdDaMetrica[] = v === "venda" ? ["spend", "leads", "cpl", "roas"] : ["spend", "leads", "cpl", "ctr"]
      blocos.indicadores_vs_meta = {
        tipo: "kpis",
        secao: "indicadores_vs_meta",
        titulo: "Indicadores vs meta",
        subtitulo: `${quem}${faixa(de, ate)}`,
        kpis: ids.map((id) => {
          const d = dComp(id)
          const alvo = defs[id].cumulativa ? undefined : metas.get(id)
          const nota = [d && `${d.texto} vs ${faixa(comp.de, comp.ate)}`, alvo && `meta da conta ${formatar(defs[id].unidade, alvo, moeda)}`].filter(Boolean).join(", ")
          return { rotulo: defs[id].rotulo, valor: fm(id, total), ...(nota ? { nota } : {}), ...(d ? { variacao: d.texto, tom: d.tom } : {}) }
        }),
      }
    }
  }

  if (tem("o_que_mudou")) {
    if (!temComparacao) blocos.o_que_mudou = vazio("O que mudou", "o_que_mudou", "Sem dado no período anterior para comparar.")
    else {
      const ids: IdDaMetrica[] = v === "venda" ? ["spend", "leads", "cpl", "roas", "ctr", "cpm"] : ["spend", "leads", "cpl", "ctr", "cpm"]
      // Métrica sem variação fica de fora.
      const partes = ids.map((id) => [defs[id].rotulo, dComp(id)?.texto] as const).filter(([, d]) => d && d !== "0%")
      const itens = [partes.length ? `${juntar(partes.map(([m, d], i) => `${i ? minuscula(m) : m} ${d}`))} vs ${faixa(comp.de, comp.ate)}.` : `Sem variação contra ${faixa(comp.de, comp.ate)}.`]
      // Quem mais puxou a mudança, um nível abaixo (campanhas da conta, ou conjuntos da campanha).
      const porId = new Map(filhosAntes.map((l) => [l.id, somas(l)]))
      const pares = filhos.map((l) => ({ nome: l.nome, atual: somas(l), antes: porId.get(l.id) })).filter((p): p is { nome: string; atual: Somas; antes: Somas } => !!p.antes)
      const custo = pares
        .filter((p) => p.atual.resultado > 0 && p.antes.resultado > 0)
        .map((p) => ({ ...p, razao: valorDe("cpl", p.atual)! / valorDe("cpl", p.antes)! }))
        .sort((a, b) => b.razao - a.razao)[0]
      if (custo && custo.razao >= 1.1) itens.push(`Maior alta de ${defs.cpl.rotulo}: ${custo.nome}, de ${fm("cpl", custo.antes)} para ${fm("cpl", custo.atual)}.`)
      const queda = pares
        .filter((p) => p.antes.resultado >= 3)
        .map((p) => ({ ...p, razao: p.atual.resultado / p.antes.resultado }))
        .sort((a, b) => a.razao - b.razao)[0]
      if (queda && queda.razao <= 0.9) itens.push(`Maior queda de ${resultado}: ${queda.nome}, de ${fm("leads", queda.antes)} para ${fm("leads", queda.atual)}.`)
      // A comparação com o período anterior em gráfico (PD-148): cada número antes e depois, e o resultado dia a dia
      // com o período anterior tracejado (alinhado pela posição do dia).
      blocos.o_que_mudou = {
        widgets: validos([
          { ...casca, ...comparacao, tipo: "antes_depois", titulo: `Antes (${faixa(comp.de, comp.ate)}) e agora`, dados: { itens: ids.map((id) => ({ rotulo: defs[id].rotulo, antes: vw(id, antes), depois: vw(id, total), unidade: defs[id].unidade, melhor: melhorDe(id) })) } },
          ...(dias.length >= 2
            ? [
                {
                  ...casca,
                  ...comparacao,
                  tipo: "linha",
                  titulo: `${defs.leads.rotulo} por dia, contra o período anterior`,
                  unidade: "int",
                  dados: { categorias: dias.map((d) => d.dia), series: [{ rotulo: defs.leads.rotulo, valores: dias.map((d) => d.resultado) }], anterior: dias.map((_, i) => diasAntes[i]?.resultado ?? null) },
                },
              ]
            : []),
        ]),
        tipo: "lista",
        secao: "o_que_mudou",
        titulo: "O que mudou",
        itens,
      }
    }
  }

  if (tem("precisa_de_acao")) {
    const linha = (a: Achado) => `${a.titulo}${a.titulo.includes(a.entidade) ? "" : ` em ${a.entidade}`}, severidade ${SEVERIDADE[a.severidade] ?? a.severidade}.`
    blocos.precisa_de_acao = acao.length
      ? { tipo: "lista", secao: "precisa_de_acao", titulo: "Precisa de ação", itens: acao.map(linha) }
      : vazio("Precisa de ação", "precisa_de_acao", "Nada precisa de ação agora.")
  }

  if (tem("campanhas")) {
    const titulo = campanha ? "Conjuntos de anúncios" : "Campanhas"
    const porId = new Map(filhosAntes.map((l) => [l.id, somas(l)]))
    const linhas = filhos.filter((l) => Number(l.investimento) > 0 || Number(l.impressoes) > 0).slice(0, 10)
    const comResultado = linhas.filter((l) => Number(l.resultado) > 0).slice(0, 8)
    blocos.campanhas = linhas.length
      ? {
          widgets: validos(
            comResultado.length
              ? [
                  {
                    ...casca,
                    ...comparacao,
                    tipo: "ranking",
                    titulo: `${defs.leads.rotulo} por ${campanha ? "conjunto" : "campanha"}`,
                    unidade: "int",
                    dados: { melhor: "maior", itens: comResultado.map((l) => ({ rotulo: l.nome.slice(0, 200), valor: Number(l.resultado), ...(temComparacao ? { anterior: porId.get(l.id)?.resultado ?? 0 } : {}) })) },
                  },
                ]
              : [],
          ),
          tipo: "tabela",
          secao: "campanhas",
          titulo,
          colunas: [campanha ? "Conjunto" : "Campanha", "Investimento", defs.leads.rotulo, defs.cpl.rotulo, ...(v === "venda" ? ["ROAS"] : []), "CTR", `${defs.cpl.rotulo} vs anterior`],
          linhas: linhas.map((l) => {
            const s = somas(l)
            const b = porId.get(l.id)
            const d = b ? variacao(defs.cpl, valorDe("cpl", s), valorDe("cpl", b)) : null
            return [l.nome, fm("spend", s), fm("leads", s), fm("cpl", s), ...(v === "venda" ? [fm("roas", s)] : []), fm("ctr", s), d?.texto ?? "—"]
          }),
        }
      : vazio(titulo, "campanhas", "Sem investimento no período.")
  }

  if (tem("recomendacoes")) {
    const vistas = new Set<string>()
    const itens = acao
      .filter((a) => a.leitura?.recomendacao)
      .map((a) => `${a.titulo}: ${ponto(a.leitura!.recomendacao!)}`)
      .filter((t) => !vistas.has(t) && !!vistas.add(t))
    blocos.recomendacoes = itens.length
      ? { tipo: "lista", secao: "recomendacoes", titulo: "Recomendações", itens }
      : vazio("Recomendações", "recomendacoes", "Sem recomendação aberta.")
  }

  if (tem("proximas_acoes")) {
    blocos.proximas_acoes = decididos.length
      ? { tipo: "lista", secao: "proximas_acoes", titulo: "Próximas ações", itens: decididos.map(decisaoEmTexto) }
      : vazio("Próximas ações", "proximas_acoes", "Nenhuma decisão em acompanhamento.")
  }

  // Foco em criativos (PD-147): os anúncios que mais trouxeram resultado, com a miniatura quando a sessão lê (na agenda,
  // sem a miniatura).
  let blocoDeCriativos: Bloco | null = null
  if (comCriativos) {
    const comDado = anuncios.filter((a) => Number(a.investimento) > 0 || Number(a.resultado) > 0)
    const top = [...comDado].sort((a, b) => Number(b.resultado) - Number(a.resultado) || Number(b.investimento) - Number(a.investimento)).slice(0, 6)
    const fotos = top.length ? await miniaturasDe(leitor, empresa, top.map((a) => a.id)).catch(() => ({}) as Awaited<ReturnType<typeof miniaturasDe>>) : {}
    const metricasDo = (s: Somas) => (["leads", "cpl", "ctr", "spend"] as IdDaMetrica[]).map((id) => ({ rotulo: defs[id].rotulo, valor: vw(id, s), unidade: defs[id].unidade }))
    blocoDeCriativos = top.length
      ? {
          widgets: validos([
            {
              ...casca,
              tipo: "grade_criativos",
              titulo: `Anúncios que mais trouxeram ${resultado}`,
              dados: { criativos: top.map((a, i) => ({ id: a.id, nome: (a.nome || a.id).slice(0, 200), miniatura: fotos[a.id]?.url ?? null, ...(fotos[a.id]?.formato ? { formato: fotos[a.id]!.formato! } : {}), ...(i === 0 && Number(a.resultado) > 0 ? { selo: { tom: "bom" as const, texto: "Mais resultado" } } : {}), metricas: metricasDo(somas(a)) })) },
            },
          ]),
          tipo: "tabela",
          secao: "criativos",
          titulo: "Criativos",
          colunas: ["Anúncio", defs.leads.rotulo, defs.cpl.rotulo, "CTR", "Investimento"],
          linhas: top.map((a) => {
            const s = somas(a)
            return [a.nome || a.id, fm("leads", s), fm("cpl", s), fm("ctr", s), fm("spend", s)]
          }),
        }
      : { tipo: "lista", secao: "criativos", titulo: "Criativos", itens: ["Nenhum anúncio com investimento no período."], vazio: true }
  }

  const nota = `${quem}${faixa(de, ate)}: ${fm("spend", total)} investidos, ${fm("leads", total)} ${resultado}${total.resultado > 0 ? `, ${defs.cpl.rotulo} ${fm("cpl", total)}` : ""}`
  // O dado que o texto da IA lê (não aparece na tela): o resumo do período escreve sobre ele mesmo sem bloco de dado.
  const linhaDe = (s: Somas) => [`investimento ${fm("spend", s)}`, `${resultado} ${fm("leads", s)}`, `${defs.cpl.rotulo} ${fm("cpl", s)}`, `CTR ${fm("ctr", s)}`, ...(v === "venda" ? [`ROAS ${fm("roas", s)}`] : [])].join(", ")
  const dadoParaIa = comTextoDaIa
    ? [
        `No período (${faixa(de, ate)}): ${linhaDe(total)}.`,
        temComparacao ? `No período anterior (${faixa(comp.de, comp.ate)}): ${linhaDe(antes)}.` : "Sem dado no período anterior.",
        filhos.length
          ? `Por ${nivelDosFilhos}, do maior investimento ao menor: ${[...filhos]
              .sort((a, b) => somas(b).investimento - somas(a).investimento)
              .slice(0, 8)
              .map((f) => `${f.nome || f.id} (${linhaDe(somas(f))})`)
              .join("; ")}.`
          : "",
        acao.length ? `Achados que pedem ação: ${acao.slice(0, 5).map((a) => a.titulo).join("; ")}.` : "Nenhum achado pede ação.",
      ]
        .filter(Boolean)
        .join("\n")
    : null
  const corpo: CorpoDoRelatorio = {
    versao: 1,
    tipo: "relatorio",
    titulo: r.nome,
    escopo,
    entidade: campanha ? { nivel: "campanha", id: campanha, nome: nomeDaCampanha! } : null,
    periodo: { de, ate, rotulo: faixa(de, ate) },
    comparacao: temComparacao ? { ...comp, rotulo: faixa(comp.de, comp.ate) } : null,
    dadoAte,
    moeda,
    ...(dadoAte && dadoAte < ate ? { aviso: `A Meta Ads tem dado até ${diaCurto(dadoAte)}.` } : {}),
    fontes: ["Meta Ads", ctx.conta?.nome, faixa(de, ate)].filter(Boolean).join(" · "),
    blocos: documento
      ? [...(await blocosDoDocumento(documento, blocos, leitor, ctx, temComparacao ? comp : null)), ...(blocoDeCriativos ? [blocoDeCriativos] : [])]
      : [...SECOES.map((s) => blocos[s]).filter((b): b is Bloco => !!b), ...(blocoDeCriativos ? [blocoDeCriativos] : [])],
    ...(paraQuem ? { leitor: paraQuem } : {}),
    ...(dadoParaIa ? { dadoParaIa } : {}),
    ...(precisaMetas && !campanha ? { metas: { mes: mesDe, quantas: metas.size } } : {}),
  }
  return { corpo, nota: nota.slice(0, 300), dadoAte }
}

/**
 * Os blocos do documento, na ordem dele (PD-211): a seção vem do que o corpo montou; o título e o texto fixo vão como
 * estão; o texto da IA sai vazio (`semTexto`), e quem executa pede à IA depois (`executar.ts`); a peça é calculada pela
 * mesma conta dos dashboards no período do retrato, com a comparação.
 */
async function blocosDoDocumento(
  documento: BlocoDoDocumento[],
  secoes: Partial<Record<Secao, Bloco>>,
  leitor: SupabaseClient,
  ctx: ContextoDaExecucao,
  comparacao: { de: string; ate: string } | null,
): Promise<Bloco[]> {
  const pecas = documento.flatMap((b) => (b.tipo === "peca" ? [b.peca] : []))
  const dados = pecas.length
    ? await calcularPecas(pecas, leitorDaPessoa(leitor, ctx.empresa.id), ctx.empresa.vocabulario, ctx.periodo, comparacao).catch((e) => {
        console.error("relatorios: peças do documento", e instanceof Error ? e.message : e)
        return []
      })
    : []
  const porId = new Map(dados.map((d) => [d.id, d]))
  return documento.flatMap((b): Bloco[] => {
    // Um bloco do corpo por bloco do documento (o editor casa um com o outro pela posição): a seção sem dado sai vazia.
    if (b.tipo === "secao") return [secoes[b.secao] ?? { tipo: "lista", secao: b.secao, titulo: TITULO_DA_SECAO[b.secao], itens: ["Sem dado no período."], vazio: true }]
    if (b.tipo === "titulo") return [{ tipo: "titulo", secao: "bloco", titulo: b.texto }]
    if (b.tipo === "texto")
      return b.modo === "fixo"
        ? [{ tipo: "texto", secao: "bloco", titulo: "", texto: b.texto ?? "", id: b.id, ...(b.destaque ? { destaque: true } : {}) }]
        : [{ tipo: "texto", secao: "bloco", titulo: "", texto: "", id: b.id, instrucao: b.instrucao, semTexto: true, ...(b.destaque ? { destaque: true } : {}) }]
    const d = porId.get(b.peca.id)
    return [{ tipo: "peca", secao: "bloco", titulo: b.peca.titulo, peca: b.peca, dados: d ?? { id: b.peca.id, tipo: b.peca.tipo, erro: "sem_dado" } }]
  })
}
