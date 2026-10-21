import { hora } from "@/features/integrations/conexoes-dados"
import { fonteDaPeca, type Coluna, type DadoAte, type DadosDaPeca, type EstadoDoDashboard, type Fonte, type Peca } from "@/lib/conta/dashboards"
import { deltaDe, formatar, type Delta } from "@/lib/conta/metricas"
import { diaCurto, hojeEmBrasilia, type Comparar } from "@/lib/conta/periodo"

// Textos dos dashboards reais (PD-091 · PD-023 · PD-046): "dados até", Δ, fontes que faltam e os erros da API.

/** "5 créditos" · "1 crédito". */
export const creditos = (n: number) => `${n} ${n === 1 ? "crédito" : "créditos"}`

/** O dia de um instante em Brasília: "14 out". */
export function diaDoInstante(iso: string): string {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso))
  return diaCurto(dia)
}

/** "dados até 14:05 de hoje" · "dados até 15 out"; sem sincronização, nada. */
export function textoDoDadoAte(d: DadoAte): string | null {
  if (!d) return null
  if (d.dia === hojeEmBrasilia() && d.em) return `dados até ${hora(d.em)} de hoje`
  return `dados até ${diaCurto(d.dia)}`
}

export const ROTULO_DA_COMPARACAO: Record<Comparar, string | null> = { anterior: "vs período anterior", ano: "vs mesmo período do ano anterior", nenhum: null }

const TOM_NEUTRO = new Set(["investimento", "impressoes", "cliques", "cliques_no_link"])

/**
 * Δ em % contra a comparação: o `deltaDe` das telas, com o tom pelo sentido da métrica. Investimento e volume de
 * entrega (impressões, cliques) não têm tom: ele os trata como o investimento ("spend").
 */
export function variacao(c: Coluna, atual: number | null, anterior: number | null): Delta | null {
  const neutra = TOM_NEUTRO.has(c.metrica)
  return deltaDe({ id: neutra ? "spend" : "ctr", rotulo: c.rotulo, unidade: c.unidade, maiorMelhor: c.maiorMelhor, cumulativa: neutra }, atual, anterior)
}

/** "GA4" · "Google Ads e GA4" · "CRM, Meta Ads e Google Ads". */
export const nomesDasFontes = (fs: Fonte[]) => (fs.length < 2 ? (fs[0]?.nome ?? "") : `${fs.slice(0, -1).map((f) => f.nome).join(", ")} e ${fs[fs.length - 1].nome}`)

/**
 * As fontes que a linha do dashboard cita: com número, as que têm conector (PD-095 · PD-127: sai o Google Ads); sem
 * número (precisa de conector), as que ele vai mostrar.
 */
export const fontesDaLinha = (d: { fontes: Fonte[]; estado: EstadoDoDashboard }) => d.fontes.filter((f) => f.id !== "google_ads" || d.estado === "precisa")

/** "Precisa de GA4" · "Precisa de loja". */
export const precisaDe = (fs: Fonte[]) => `Precisa de ${nomesDasFontes(fs)}`

/** O rodapé da peça: a fonte e o filtro ("Meta Ads · campanhas com “implante” no nome"). */
export function rodapeDaPeca(p: Peca): string {
  const fonte = fonteDaPeca(p)
  if (fonte !== "Meta Ads") return p.dimensao === "etapa" ? `${fonte} · funil de hoje` : fonte
  const partes = ["Meta Ads"]
  const nome = p.filtro?.nomeContem
  const ativas = p.filtro?.status === "ativas"
  const coisas = p.tipo !== "numeros" && p.tipo !== "serie" && p.dimensao === "conjunto" ? "conjuntos" : p.tipo !== "numeros" && p.tipo !== "serie" && p.dimensao === "anuncio" ? "anúncios" : "campanhas"
  if (nome) partes.push(`${ativas ? `${coisas} ativas` : coisas} com “${nome}” no nome`)
  else if (ativas) partes.push(`só ${coisas} ativas`)
  return partes.join(" · ")
}

/** Os códigos de erro da API, no texto da tela. */
export const TEXTO_DO_ERRO: Record<string, string> = {
  sem_saldo: "Saldo insuficiente para montar um dashboard.",
  sem_dado: "As fontes deste dashboard ainda não têm dado para mostrar.",
  link_sem_fonte: "O link público mostra só a Meta Ads: dashboard com GA4, loja ou CRM ainda não abre por link.",
  ia_sem_configuracao: "A IA não está ligada neste espaço.",
  dados_invalidos: "Não deu para enviar esse pedido. Encurte o texto e tente de novo.",
  conversa_longa: "A conversa ficou longa. Salve o dashboard que gostou e comece outra.",
  limite_dashboards: "A empresa chegou a 100 dashboards. Exclua um para salvar outro.",
  limite_links: "A empresa chegou a 200 links ativos. Revogue algum para criar outro.",
  nao_encontrado: "Este dashboard não existe mais.",
  sem_permissao: "Você não tem acesso a esta empresa.",
  sem_conexao: "Sem conexão. Confira a internet e tente de novo.",
}

export const textoDoErro = (codigo: string | null | undefined, padrao = "Não foi possível concluir agora. Tente de novo.") => (codigo && TEXTO_DO_ERRO[codigo]) || padrao

/** Um resumo de cada peça em texto, para o contexto do Perguntar à IA. */
export function resumoDasPecas(pecas: Peca[], dados: DadosDaPeca[] | null, moeda: string): string[] {
  const porId = new Map((dados ?? []).map((d) => [d.id, d]))
  return pecas.map((p) => {
    const d = porId.get(p.id)
    if (!d || "erro" in d) return p.titulo
    if (d.tipo === "numeros") return `${p.titulo}: ${d.colunas.map((c) => `${c.rotulo} ${formatar(c.unidade, d.atual[c.metrica] ?? null, moeda)}`).join(", ")}`
    if (d.tipo === "serie") return `${p.titulo}: série por dia de ${d.colunas.map((c) => c.rotulo).join(" e ")}`
    const c = d.colunas[0]
    return `${p.titulo}: ${d.linhas
      .slice(0, 3)
      .map((l) => `${p.dimensao === "dia" ? diaCurto(l.nome) : l.nome} ${c ? formatar(c.unidade, l.atual[c.metrica] ?? null, moeda) : ""}`.trim())
      .join("; ")}`
  })
}

/** "CPA" fica como é (sigla); "Conversões" vira "conversões" no meio da frase. */
const naFrase = (rotulo: string, primeiro: boolean) => (primeiro || rotulo === rotulo.toUpperCase() ? rotulo : rotulo.charAt(0).toLowerCase() + rotulo.slice(1))

export type ResumoDoTopo = {
  /** Os números da primeira peça de números, na ordem dela ("Investimento", "R$ 12.400"). */
  itens: { rotulo: string; valor: string }[]
  /** A métrica que mais mudou contra a comparação, com o tom pelo sentido dela (investimento e volume não contam). */
  destaque: { rotulo: string; texto: string; tom: Delta["tom"] } | null
}

/**
 * A frase de dado do cabeçalho do dashboard (direção visual › 3.8): os totais da primeira peça de números e a variação
 * que mais pesou. Sem peça de números (um dashboard só de criativos, por exemplo), nada: o cabeçalho fica com o "para
 * quem".
 */
export function resumoDoTopo(pecas: Peca[], dados: DadosDaPeca[] | null, moeda: string): ResumoDoTopo | null {
  const peca = pecas.find((p) => p.tipo === "numeros" && p.visual !== "funil")
  const d = peca && dados?.find((x) => x.id === peca.id)
  if (!d || "erro" in d || d.tipo !== "numeros") return null
  const colunas = d.colunas.filter((c) => d.atual[c.metrica] !== null && d.atual[c.metrica] !== undefined).slice(0, 4)
  if (!colunas.length) return null
  let destaque: ResumoDoTopo["destaque"] = null
  let maior = 0
  for (const c of colunas) {
    const v = d.anterior ? variacao(c, d.atual[c.metrica] ?? null, d.anterior[c.metrica] ?? null) : null
    const n = v ? Number(v.texto.replace(/\D/g, "")) : 0
    if (v && v.tom !== "neutral" && n > maior) {
      maior = n
      destaque = { rotulo: c.rotulo, texto: v.texto, tom: v.tom }
    }
  }
  return { itens: colunas.map((c, i) => ({ rotulo: naFrase(c.rotulo, i === 0), valor: formatar(c.unidade, d.atual[c.metrica] ?? null, moeda) })), destaque }
}
