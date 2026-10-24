import { lazy, Suspense, useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { FaixaDaFonte, LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { GradeDeWidgets } from "@/components/widgets/widget"
import { CartaoDaMeta, EsqueletoDasMetas, GRADE_DAS_METAS } from "@/features/goals/cartao-da-meta"
import { metaPrincipal, widgetsDasMetas } from "@/features/goals/visual-das-metas"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { ControleSegmentado } from "@/features/performance/components/controle-segmentado"
import { chamarApi, type RespostaDaApi } from "@/lib/conta/api"
import { rotuloDoTipo, TIPOS_DE_CAMPANHA, type TipoDeCampanha } from "@/lib/conta/dashboards"
import { useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import {
  excluirMetaPorRecorte,
  formulaEmTexto,
  salvarMetaPorRecorte,
  useMetasPorRecorte,
  useMetricasDaEmpresa,
  type MetaDaConta,
  type MetaPorRecorte,
} from "@/lib/conta/metricas-da-empresa"
import { useIa } from "@/lib/conta/ia"
import { decorridoDoMes, fechadosDoMes, formatar, lerMeta, metricas, metricasComMeta, REGRAS, somar, valorDe, type DefinicaoDaMetrica } from "@/lib/conta/metricas"
import { hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 07 Metas (Q81 A · PD-054 · PD-083 · PD-087 · PD-150 · PD-151 · PD-205 · PD-206): metas do mês corrente sobre a Meta
// Ads. No topo, a conversa: a pessoa diz o que quer alcançar (ou pede sugestão) e aceita as metas que a IA propõe, dentro
// da faixa do histórico. Depois, o visual (a cascata da meta principal, o progresso de cada meta e a variação por dia
// contra a meta), as metas planejadas para o próximo mês e a sugestão pelo histórico do mês passado (PD-071), com
// "Aceitar todas". "Nova meta" fica sempre ativo (PD-206): o diálogo lista todas as métricas que aceitam meta, com o
// alvo atual de quem já tem, e escolher uma delas vira edição. O mês é o corrente ou o próximo; a régua e a detecção
// seguem só no corrente. As regras de detecção saíram da tela (PD-150): a que alguém desligou antes volta ao padrão por
// aqui. Sem dado da fonte a tela abre do mesmo jeito (definir a meta é um dos primeiros passos).

/** A conversa (AI Elements) carrega sob demanda: a tela abre sem ela. */
const MetasPorConversa = lazy(() => import("@/features/goals/metas-por-conversa"))

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
const nomeDoMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1]
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** O nome da meta na frase: sigla fica como é ("CPA"), o resto em minúscula ("orçamento"). */
function nomeNaFrase(def: DefinicaoDaMetrica) {
  const r = def.meta ?? def.rotulo
  return r === r.toUpperCase() ? r : r.toLowerCase()
}

/** "a, b e c". */
const juntar = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)

/** O alvo no campo, como se escreve em pt-BR: 8.54 → "8,54". */
const noCampo = (n: number) => String(n).replace(".", ",")

/**
 * O alvo digitado, como se escreve em pt-BR: vírgula é decimal e ponto antes de grupos de 3 dígitos é milhar.
 * "10.000" → 10000 · "1.500,50" → 1500.5 · "2,5" → 2.5. Ponto em outra posição segue decimal: "2.5" → 2.5.
 */
function numero(texto: string): number | null {
  const t = texto.trim().replace(/[R$\sx%]/g, "")
  if (!t) return null
  const milhar = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)
  const n = Number(milhar || t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t)
  return Number.isFinite(n) && n > 0 ? n : null
}

const arredondar = (def: DefinicaoDaMetrica, v: number) => (def.unidade === "int" ? Math.round(v) : def.unidade === "brl" ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10)

/**
 * Sugestão pelo seu histórico (PD-071): o mês passado com 5% de melhora no sentido da métrica; orçamento, o mesmo. Na
 * cumulativa do mês corrente (orçamento, resultado), nunca abaixo da projeção do ritmo (PD-206): a meta não pede menos
 * do que já está vindo.
 */
function sugestao(def: DefinicaoDaMetrica, passado: number | null, projecao: number | null): { alvo: number; pelo: "historico" | "ritmo" } | null {
  if (passado === null || passado <= 0) return null
  const base = def.id === "spend" ? Math.round(passado) : arredondar(def, def.maiorMelhor ? passado * 1.05 : passado * 0.95)
  if (def.cumulativa && projecao !== null && projecao > base) return { alvo: def.unidade === "int" ? Math.ceil(projecao) : Math.round(projecao), pelo: "ritmo" }
  return { alvo: base, pelo: "historico" }
}

/** O texto de cada código de erro da API (a API devolve o código, a tela escolhe o texto). */
function textoDoErro(codigo: string, oque = "salvar a meta"): string {
  switch (codigo) {
    case "sem_sessao":
      return `Sua sessão expirou. Entre de novo para ${oque}.`
    case "sem_permissao":
      return `Seu perfil nesta empresa não pode ${oque}. Peça a quem administra a empresa.`
    case "dados_invalidos":
      return "A meta não foi aceita: confira a métrica, o mês e o alvo."
    case "sem_conexao":
      return "Sem conexão com a internet. Confira a rede e tente de novo."
    default:
      return `Não foi possível ${oque} agora. Tente de novo em instantes.`
  }
}

/** O placeholder do alvo pela unidade: o CTR diz que é percentual. */
function exemploDoAlvo(def: DefinicaoDaMetrica | undefined) {
  if (!def) return ""
  return def.unidade === "brl" ? "R$ 0,00" : def.unidade === "x" ? "Em vezes, ex.: 2,5" : def.unidade === "pct" ? "Em %, ex.: 1,5 para 1,5%" : "Ex.: 300"
}

type QualMes = "corrente" | "proximo"
/**
 * O diálogo de Nova meta. `personalizada`: a métrica sua (PD-213), com o recorte dela; `recorte`: o tipo de campanha da
 * métrica padrão ("conta" é a conta toda, a meta de sempre, que entra na detecção).
 */
type Dialogo = { metrica: IdDaMeta | ""; alvo: string; mes: QualMes; preencher?: boolean; recorte: TipoDeCampanha | "conta"; personalizada: string | null }
type Falha = { onde: "topo" | "sugestoes" | "planejadas"; texto: string }

export function MetasDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Metas" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  return <Metas empresa={empresa} conexao={fontes.conexoes.find((c) => c.fonte === "meta_ads")} />
}

function Metas({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao | undefined }) {
  const hoje = hojeEmBrasilia()
  const mes = decorridoDoMes()
  const inicioDoPassado = `${somarDias(mes.mes, -1).slice(0, 8)}01`
  // Do dia 1, 31 dias à frente cai sempre no mês seguinte.
  const proximo = `${somarDias(mes.mes, 31).slice(0, 8)}01`
  const comDado = temDado(conexao)
  const { dados: midia, erro: erroDaMidia, recarregar: lerMidia } = useMidia(empresa.id, comDado ? inicioDoPassado : null, hoje, "nenhum")
  const { dados: metas, erro: erroDasMetas, recarregar } = useMetasReais(empresa.id)
  const { dados: planejadas, recarregar: recarregarPlanejadas } = useMetasReais(empresa.id, proximo)
  const ia = useIa(empresa.id)
  // As métricas suas e as metas por recorte (PD-213): à parte das da conta toda; viram achado pelas regras G4 e G5.
  const { dados: suasMetricas } = useMetricasDaEmpresa(empresa.id)
  const { dados: porRecorte, recarregar: lerPorRecorte } = useMetasPorRecorte(empresa.id, mes.mes)
  const { dados: porRecorteProximo, recarregar: lerPorRecorteProximo } = useMetasPorRecorte(empresa.id, proximo)
  const [avisoDaIa, setAvisoDaIa] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const defs = metricas(empresa.vocabulario)
  const disponiveis = metricasComMeta(empresa.vocabulario)
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [nota, setNota] = useState<{ texto: string; desfazer?: () => void } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [falha, setFalha] = useState<Falha | null>(null)
  // O que está gravando agora ("dialogo", "usar:cpl", "sugestoes", "desfazer"…): o botão fica ocupado, sem clique duplo.
  const [salvando, setSalvando] = useState<string | null>(null)

  const lista = (metas?.metas ?? []).filter((m) => disponiveis.includes(m.metrica))
  const listaProxima = (planejadas?.metas ?? []).filter((m) => disponiveis.includes(m.metrica))
  const semMeta = disponiveis.filter((id) => !lista.some((m) => m.metrica === id))
  // A Principal (PD-213): a marcada; sem marca, o resultado, depois o orçamento. Só ela puxa a cascata.
  const principal = metaPrincipal(lista)
  const mesDe = (q: QualMes) => (q === "corrente" ? mes.mes : proximo)
  const alvoDe = (q: QualMes, id: IdDaMeta | "") => (q === "corrente" ? lista : listaProxima).find((m) => m.metrica === id)?.alvo
  /** O alvo de uma meta por recorte que já existe (a mesma métrica, recorte e mês é a mesma meta). */
  const alvoDoRecorte = (q: QualMes, d: Pick<Dialogo, "metrica" | "recorte" | "personalizada">) =>
    ((q === "corrente" ? porRecorte : porRecorteProximo)?.metas ?? []).find((m) =>
      d.personalizada ? m.personalizada?.id === d.personalizada : m.metrica === d.metrica && m.recorteTipo === (d.recorte === "conta" ? null : d.recorte),
    )?.alvo
  const comRecorte = (d: Pick<Dialogo, "recorte" | "personalizada">) => !!d.personalizada || d.recorte !== "conta"
  const doTipo = (t: TipoDeCampanha) => `só ${(rotuloDoTipo(t) ?? t).toLowerCase()}`
  /** A definição de uma meta por recorte, para a régua e o cartão: a da métrica padrão no recorte, ou a da sua. */
  const defDoRecorte = (d: Pick<Dialogo, "metrica" | "recorte" | "personalizada">): DefinicaoDaMetrica | undefined => {
    if (d.personalizada) {
      const x = suasMetricas?.metricas.find((y) => y.id === d.personalizada)
      return x ? { id: "leads", rotulo: x.nome, unidade: x.unidade, maiorMelhor: x.maiorMelhor, cumulativa: x.operacao !== "dividir" && (x.unidade === "int" || x.unidade === "brl") } : undefined
    }
    if (!d.metrica) return undefined
    const base = defs[d.metrica]
    return d.recorte === "conta" ? base : { ...base, rotulo: `${base.meta ?? base.rotulo} · ${doTipo(d.recorte)}`, meta: undefined }
  }
  const nomeDoRecorte = (m: MetaPorRecorte) => m.personalizada?.nome ?? (m.metrica ? `${defs[m.metrica].meta ?? defs[m.metrica].rotulo} · ${m.recorteTipo ? doTipo(m.recorteTipo) : "a conta toda"}` : "a métrica")
  const defDeMeta = (m: MetaPorRecorte): DefinicaoDaMetrica => ({ id: m.metrica ?? "leads", rotulo: nomeDoRecorte(m), unidade: m.unidade, maiorMelhor: m.maiorMelhor, cumulativa: m.cumulativa })
  const recortesDoMes = porRecorte?.metas ?? []
  const recortesDoProximo = porRecorteProximo?.metas ?? []
  const alvoDoDialogo = (q: QualMes, d: Pick<Dialogo, "metrica" | "recorte" | "personalizada">) => (comRecorte(d) ? alvoDoRecorte(q, d) : alvoDe(q, d.metrica))

  /** Toda abertura do diálogo começa sem o erro da vez anterior. */
  const abrir = (d: Partial<Dialogo> = {}) => {
    setErro(null)
    const metrica = d.metrica ?? ""
    const q = d.mes ?? "corrente"
    const atual = metrica ? alvoDe(q, metrica) : undefined
    const recorte = d.recorte ?? "conta"
    const personalizada = d.personalizada ?? null
    const doRecorte = comRecorte({ recorte, personalizada }) ? alvoDoRecorte(q, { metrica, recorte, personalizada }) : atual
    setDialogo({ metrica, mes: q, alvo: d.alvo ?? (doRecorte !== undefined ? noCampo(doRecorte) : ""), preencher: d.preencher, recorte, personalizada })
  }

  // "Definir meta" do Início chega com `?nova=1&metrica=CPA`, e "Nova meta" da paleta com `?nova=1`: o diálogo abre com
  // a métrica (se já houver meta dela, vira edição com o alvo atual). A chegada é lida a cada mudança da URL, não só na
  // montagem: pela paleta (⌘K) com Metas já aberta, o diálogo também abre. A URL é limpa em seguida (efeito abaixo).
  const chegada = params.get("nova") === "1" ? `metrica=${params.get("metrica") ?? ""}` : null
  const [chegadaLida, setChegadaLida] = useState<string | null>(null)
  if (chegada !== chegadaLida) {
    setChegadaLida(chegada)
    if (chegada) {
      const rotulo = params.get("metrica")
      const id = disponiveis.find((d) => defs[d].rotulo === rotulo || defs[d].meta === rotulo)
      abrir({ metrica: id ?? semMeta[0] ?? "", preencher: true })
    }
  }
  // Pela URL, o diálogo pode abrir antes de as metas chegarem: o alvo atual entra quando elas chegam.
  if (dialogo?.preencher && metas && planejadas) {
    const atual = dialogo.metrica ? alvoDe(dialogo.mes, dialogo.metrica) : undefined
    setDialogo({ ...dialogo, preencher: false, alvo: dialogo.alvo || (atual !== undefined ? noCampo(atual) : "") })
  }
  const moeda = conexao?.moeda ?? "BRL"

  const doMes = somar((midia?.dias ?? []).filter((d) => d.dia >= mes.mes))
  const doPassado = somar((midia?.dias ?? []).filter((d) => d.dia < mes.mes))
  // Sem dado da fonte, nada de "R$ 0": o atual fica vazio e a meta, sem leitura.
  const atualDe = (id: IdDaMeta) => (comDado ? valorDe(id, doMes) : null)
  // O ritmo e a projeção pelos dias fechados, até ontem (L-008), como no Início e na detecção.
  const fechados = fechadosDoMes()
  const doMesFechado = somar((midia?.dias ?? []).filter((d) => d.dia >= mes.mes && d.dia < fechados.hoje))
  const fechadoDe = (id: IdDaMeta) => ({ atual: comDado ? valorDe(id, doMesFechado) : null, fracao: fechados.fracao })
  const projecaoDe = (id: IdDaMeta) => {
    const a = atualDe(id)
    const f = fechadoDe(id)
    if (!defs[id].cumulativa || a === null) return null
    return f.fracao > 0 && f.atual !== null ? f.atual / f.fracao : mes.fracao > 0 ? a / mes.fracao : null
  }
  const leituras = lista.map((m) => ({ m, def: defs[m.metrica], atual: atualDe(m.metrica), leitura: lerMeta(defs[m.metrica], m.alvo, atualDe(m.metrica), mes.fracao, moeda, fechadoDe(m.metrica)) }))
  const noAlvo = leituras.filter((l) => l.leitura?.status === "on-track").length
  const desligadas = new Set(metas?.regrasDesligadas ?? [])

  useAskScreenContext("Metas", [`${lista.length} metas em ${nomeDoMes(mes.mes)}`, ...leituras.map((l) => `${l.def.meta ?? l.def.rotulo}: ${l.leitura?.rotulo ?? "sem dado"}`)])

  const pedidoPelaUrl = params.get("nova") === "1"
  useEffect(() => {
    if (pedidoPelaUrl)
      setParams((p) => {
        const n = new URLSearchParams(p)
        n.delete("nova")
        n.delete("metrica")
        return n
      }, { replace: true })
  }, [pedidoPelaUrl, setParams])

  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 8000)
    return () => window.clearTimeout(t)
  }, [nota])

  const ler = async (q: QualMes) => (q === "corrente" ? recarregar() : recarregarPlanejadas())

  /** Grava uma meta no mês pedido; o mês corrente vai sem `mes` (o servidor usa o de Brasília). */
  const gravar = (metrica: IdDaMeta, alvo: number, q: QualMes = "corrente") =>
    chamarApi(`/api/empresas/${empresa.id}/metas`, { method: "POST", corpo: q === "corrente" ? { metrica, alvo } : { metrica, alvo, mes: proximo } })

  /** Roda a gravação com o botão ocupado; um segundo clique no meio não grava de novo. */
  const ocupado = async <T,>(chave: string, fazer: () => Promise<T>): Promise<T | null> => {
    if (salvando) return null
    setSalvando(chave)
    try {
      return await fazer()
    } finally {
      setSalvando(null)
    }
  }

  const enviar = async () => {
    if (!dialogo) return
    if (!dialogo.metrica && !dialogo.personalizada) return setErro("Escolha a métrica.")
    const alvo = numero(dialogo.alvo)
    if (alvo === null) return setErro("Digite um alvo maior que zero.")
    if (comRecorte(dialogo)) return enviarPorRecorte(dialogo, alvo)
    if (!dialogo.metrica) return setErro("Escolha a métrica.")
    const { metrica, mes: q } = dialogo
    const substituiu = alvoDe(q, metrica) !== undefined
    const r = await ocupado("dialogo", async () => {
      const r = await gravar(metrica, alvo, q)
      await ler(q)
      return r
    })
    if (!r) return
    if (!r.ok) return setErro(textoDoErro(r.erro))
    const def = defs[metrica]
    setNota({ texto: `Meta de ${nomeNaFrase(def)}${q === "proximo" ? ` de ${nomeDoMes(proximo)}` : ""} ${substituiu ? "atualizada" : "criada"}: ${formatar(def.unidade, alvo, moeda)}.` })
    setDialogo(null)
    setErro(null)
  }

  /** A meta por recorte (PD-213): a métrica padrão num tipo de campanha, ou uma métrica sua. */
  const enviarPorRecorte = async (d: Dialogo, alvo: number) => {
    const q = d.mes
    const substituiu = alvoDoRecorte(q, d) !== undefined
    const r = await ocupado("dialogo", async () => {
      const r = await salvarMetaPorRecorte(empresa.id, { mes: mesDe(q), metrica: d.personalizada ? null : (d.metrica as MetaDaConta), personalizada: d.personalizada, recorte: d.personalizada || d.recorte === "conta" ? null : d.recorte, alvo })
      await (q === "corrente" ? lerPorRecorte() : lerPorRecorteProximo())
      return r
    })
    if (!r) return
    if (!r.ok) return setErro(textoDoErro(r.erro))
    const def = defDoRecorte(d)
    setNota({ texto: `Meta de ${def ? def.rotulo : "a métrica"}${q === "proximo" ? ` de ${nomeDoMes(proximo)}` : ""} ${substituiu ? "atualizada" : "criada"}: ${def ? formatar(def.unidade, alvo, moeda) : alvo}.` })
    setDialogo(null)
    setErro(null)
  }

  const excluirPorRecorte = async (m: MetaPorRecorte, q: QualMes) => {
    const r = await ocupado(`excluir:recorte:${m.id}`, async () => {
      const r = await excluirMetaPorRecorte(empresa.id, m.id)
      await (q === "corrente" ? lerPorRecorte() : lerPorRecorteProximo())
      return r
    })
    if (!r) return
    if (!r.ok) return setFalha({ onde: "topo", texto: textoDoErro(r.erro, "excluir a meta") })
    setNota({ texto: `Meta de ${nomeDoRecorte(m)} excluída.` })
  }

  /** Marca a meta como a Principal do mês corrente (PD-213). */
  const tornarPrincipal = async (metrica: IdDaMeta) => {
    const r = await ocupado(`principal:${metrica}`, async () => {
      const r = await chamarApi(`/api/empresas/${empresa.id}/metas/${metrica}/principal`, { method: "PUT" })
      await recarregar()
      return r
    })
    if (!r) return
    if (!r.ok) return setFalha({ onde: "topo", texto: textoDoErro(r.erro, "trocar a meta principal") })
    setFalha(null)
    setNota({ texto: `${maiuscula(nomeNaFrase(defs[metrica]))} é a meta principal de ${nomeDoMes(mes.mes)}: ela puxa a cascata.` })
  }

  const excluir = async (metrica: IdDaMeta, alvo: number, q: QualMes = "corrente") => {
    // A marca de Principal vai junto com a meta; o desfazer a devolve.
    const eraPrincipal = q === "corrente" && !!lista.find((m) => m.metrica === metrica)?.principal
    const r = await ocupado(`excluir:${q}:${metrica}`, async () => {
      const r = await chamarApi(`/api/empresas/${empresa.id}/metas/${metrica}${q === "proximo" ? `?mes=${proximo}` : ""}`, { method: "DELETE" })
      await ler(q)
      return r
    })
    if (!r) return
    const def = defs[metrica]
    if (!r.ok) return setFalha({ onde: q === "proximo" ? "planejadas" : "topo", texto: textoDoErro(r.erro, "excluir a meta") })
    setFalha(null)
    setNota({
      texto: `Meta de ${nomeNaFrase(def)}${q === "proximo" ? ` de ${nomeDoMes(proximo)}` : ""} excluída.`,
      desfazer: () =>
        void ocupado("desfazer", async () => {
          const d = await gravar(metrica, alvo, q)
          if (d.ok && eraPrincipal) await chamarApi(`/api/empresas/${empresa.id}/metas/${metrica}/principal`, { method: "PUT" })
          await ler(q)
          return d
        }).then((d) => {
          if (!d) return
          setNota(null)
          if (!d.ok) setFalha({ onde: "topo", texto: textoDoErro(d.erro, "desfazer a exclusão") })
        }),
    })
  }

  // As regras saíram da tela (PD-150); a que alguém desligou antes volta ao padrão (ligada) por aqui.
  const voltarAoPadrao = async () => {
    const ok = await Promise.all([...desligadas].map((regra) => chamarApi(`/api/empresas/${empresa.id}/regras/${regra}`, { method: "PUT", corpo: { ligada: true } }).then((r) => r.ok)))
    await recarregar()
    setNota({ texto: ok.every(Boolean) ? "A detecção voltou ao padrão: todas as regras ligadas." : "Não foi possível religar todas agora." })
  }

  /** "Meta de CPA criada: R$ 10,00." · "2 metas criadas e 1 atualizada." */
  const notaDoAceite = (ms: { metrica: IdDaMeta; alvo: number }[]) => {
    const existia = (id: IdDaMeta) => lista.some((m) => m.metrica === id)
    if (ms.length === 1) return `Meta de ${nomeNaFrase(defs[ms[0].metrica])} ${existia(ms[0].metrica) ? "atualizada" : "criada"}: ${formatar(defs[ms[0].metrica].unidade, ms[0].alvo, moeda)}.`
    const novas = ms.filter((m) => !existia(m.metrica)).length
    const trocadas = ms.length - novas
    const partes = [novas ? `${novas} ${novas === 1 ? "meta criada" : "metas criadas"}` : null, trocadas ? `${trocadas} ${trocadas === 1 ? "atualizada" : "atualizadas"}` : null].filter(Boolean)
    return novas ? `${partes.join(" e ")}.` : `${trocadas} metas atualizadas.`
  }

  /**
   * Grava as metas aceitas (da conversa ou das sugestões), uma a uma; a lista lê de novo no fim. Devolve `true` ou o
   * texto do erro, que quem chamou mostra no lugar do clique.
   */
  const aceitar = async (ms: { metrica: IdDaMeta; alvo: number }[], chave = "conversa"): Promise<true | string> => {
    const texto = notaDoAceite(ms)
    const rs = await ocupado(chave, async () => {
      const rs = await Promise.all(ms.map((m) => gravar(m.metrica, m.alvo)))
      await recarregar()
      return rs
    })
    if (!rs) return "Aguarde: outra meta está sendo salva."
    const falhou = rs.find((r): r is Extract<RespostaDaApi<unknown>, { ok: false }> => !r.ok)
    if (falhou) return textoDoErro(falhou.erro, ms.length === 1 ? "salvar a meta" : "salvar as metas")
    setNota({ texto })
    return true
  }
  const aceitarNaTela = async (ms: { metrica: IdDaMeta; alvo: number }[], chave: string) => {
    const r = await aceitar(ms, chave)
    setFalha(r === true ? null : { onde: "sugestoes", texto: r })
  }

  const sugestoesPorMetrica = new Map(semMeta.map((id) => [id, comDado ? sugestao(defs[id], valorDe(id, doPassado), projecaoDe(id)) : null]))
  const sugestoes = [...sugestoesPorMetrica].flatMap(([metrica, s]) => (s ? [{ metrica, alvo: s.alvo }] : []))
  const visuais = comDado && metas ? widgetsDasMetas(lista.map((m) => ({ metrica: m.metrica, alvo: m.alvo })), principal?.metrica, defs, doMes, midia?.dias ?? [], mes, moeda) : []

  const resumo = !metas ? null : lista.length === 0 ? `Nenhuma meta em ${nomeDoMes(mes.mes)}` : `${noAlvo} de ${lista.length} no alvo`
  const avisoDeFalha = (onde: Falha["onde"]) =>
    falha?.onde === onde && (
      <p role="alert" className="text-sm text-destructive">
        {falha.texto}
      </p>
    )
  const editando = dialogo ? alvoDoDialogo(dialogo.mes, dialogo) : undefined
  const defDoDialogo = dialogo ? (dialogo.personalizada ? defDoRecorte(dialogo) : dialogo.metrica ? defs[dialogo.metrica] : undefined) : undefined
  const personalizadaDoDialogo = dialogo?.personalizada ? suasMetricas?.metricas.find((x) => x.id === dialogo.personalizada) : undefined

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDaPagina
        className="relative"
        titulo="Metas"
        resumo={`${resumo ?? (erroDasMetas ? "Metas do mês" : "Carregando")}${comDado ? ` · Meta Ads ${frescorDaFonte(conexao)}` : ""}`}
        acoes={
          <>
            {/* Sempre ativo (PD-206): com todas as métricas com meta, o diálogo abre na edição de uma delas. */}
            <Button size="sm" onClick={() => abrir({ metrica: semMeta[0] ?? "" })}>
              Nova meta
            </Button>
            {/* No celular, a nota entra no fluxo, abaixo do botão: não cobre o título da seção de baixo. */}
            <StatusNote
              className={cn("max-sm:static max-sm:mt-0 max-sm:w-full max-sm:justify-start", !nota && "max-sm:hidden")}
              message={nota?.texto}
              action={nota?.desfazer ? { label: salvando === "desfazer" ? "Salvando…" : "Desfazer", onClick: nota.desfazer } : null}
            />
          </>
        }
      />
      {comDado ? <FaixaDaFonte empresa={empresa} conexao={conexao} /> : <LacunaDaFonte empresa={empresa} conexao={conexao} />}
      {avisoDeFalha("topo")}

      {/* Criar e ajustar conversando, no topo (PD-150). A conversa não mora em cartão: a caixa é o objeto mais alto. */}
      <section aria-labelledby="metas-conversa" className="-mt-2 flex flex-col gap-3">
        <h2 id="metas-conversa" className={TIPO.secao}>
          Definir conversando
        </h2>
        {ia.dados && !ia.dados.ligada ? (
          <p className="max-w-[45rem] rounded-xl bg-card px-4 py-3 text-sm shadow-e1">
            <span className="font-medium">A IA ainda não está ligada no espaço.</span> Use as sugestões pelo histórico abaixo ou{" "}
            <Link to="/integrations?categoria=ia" className="rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              ligue a IA em Integrações
            </Link>
            .
          </p>
        ) : (
          <Suspense fallback={<Skeleton className="h-24 w-full max-w-[45rem] rounded-xl" />}>
            <MetasPorConversa
              empresa={empresa.id}
              defs={defs}
              moeda={moeda}
              disponiveis={disponiveis}
              onAceitar={(ms) => aceitar(ms)}
              onErro={(codigo) =>
                setAvisoDaIa(
                  !codigo
                    ? null
                    : codigo === "ia_sem_configuracao"
                      ? "A IA não está ligada neste espaço: ligue em Integrações › Inteligência artificial."
                      : codigo === "ia_limite_da_reserva"
                        ? "A reserva de IA da plataforma acabou no mês: conecte a chave do espaço em Integrações."
                        : "Não foi possível conversar agora. Tente de novo.",
                )
              }
            />
          </Suspense>
        )}
        {avisoDaIa && (
          <p role="alert" className="text-xs text-bad">
            {avisoDaIa}
          </p>
        )}
      </section>

      {!metas && erroDasMetas ? (
        <FalhaDeLeitura oque="as metas" erro={erroDasMetas} tentar={recarregar} />
      ) : comDado && !midia && erroDaMidia ? (
        <FalhaDeLeitura oque="os números da Meta Ads do mês" erro={erroDaMidia} tentar={lerMidia} />
      ) : !metas || (comDado && !midia) ? (
        <EsqueletoDasMetas />
      ) : (
        <>
          {/* Sem meta no mês: o vazio com o contorno dos cartões que vão aparecer; a ação é a conversa acima ou Nova meta. */}
          {lista.length === 0 && (
            <EstadoVazio forma="grade" titulo="Os cartões das metas aparecem aqui" className="min-h-60">
              Diga acima o que quer alcançar este mês, use as sugestões pelo histórico logo abaixo ou crie em Nova meta.
            </EstadoVazio>
          )}
          {/* Cada meta como cartão (PD-171): o valor em Poppins, a régua com o ritmo e o status em cor, forma e palavra. */}
          {lista.length > 0 && (
            <section aria-labelledby="metas-do-mes" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="metas-do-mes" className={TIPO.secao}>
                  {`Metas de ${nomeDoMes(mes.mes)}`}
                </h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  dia {mes.dia} de {mes.diasNoMes}
                </span>
              </div>
              <ul aria-label={`Metas de ${nomeDoMes(mes.mes)}`} className={GRADE_DAS_METAS}>
                {leituras.map(({ m, def, atual, leitura }, i) => (
                  <CartaoDaMeta
                    key={m.metrica}
                    i={i}
                    def={def}
                    alvo={m.alvo}
                    atual={atual}
                    leitura={leitura}
                    moeda={moeda}
                    onEditar={() => abrir({ metrica: m.metrica })}
                    onExcluir={() => void excluir(m.metrica, m.alvo)}
                    principal={m.metrica === principal?.metrica}
                    onTornarPrincipal={() => void tornarPrincipal(m.metrica)}
                    onVerNoDesempenho={() => navigate(`/performance?metrica=${m.metrica}`)}
                  />
                ))}
              </ul>
              {(lista.length > 1 || lista.some((m) => defs[m.metrica].cumulativa)) && (
              <p className="text-xs text-muted-foreground">
                {lista.length > 1 && "A estrela marca a meta principal: ela abre os gráficos abaixo. Troque no ⋯ do cartão. "}
                {lista.some((m) => defs[m.metrica].cumulativa) &&
                  "O traço é a meta; a barra pontilhada vai até a projeção, o que acumulou até agora esticado para o mês. É estimativa, não garantia."}
              </p>
              )}
            </section>
          )}

          {/* As metas por recorte (PD-213): um tipo de campanha ou uma métrica sua, com o valor do servidor até ontem. */}
          {(recortesDoMes.length > 0 || recortesDoProximo.length > 0) && (
            <section aria-labelledby="metas-por-recorte" className="flex flex-col gap-3">
              <h2 id="metas-por-recorte" className={TIPO.secao}>
                Por tipo de campanha e suas métricas
              </h2>
              {recortesDoMes.length > 0 && (
                <ul aria-label={`Metas por recorte de ${nomeDoMes(mes.mes)}`} className={GRADE_DAS_METAS}>
                  {recortesDoMes.map((m, i) => {
                    const def = defDeMeta(m)
                    return (
                      <CartaoDaMeta
                        key={m.id}
                        i={i}
                        def={def}
                        alvo={m.alvo}
                        atual={m.atual}
                        leitura={lerMeta(def, m.alvo, m.atual, m.fracao, moeda)}
                        moeda={moeda}
                        onEditar={() => abrir({ metrica: m.metrica ?? "", personalizada: m.personalizada?.id ?? null, recorte: m.recorteTipo ?? "conta" })}
                        onExcluir={() => void excluirPorRecorte(m, "corrente")}
                      />
                    )
                  })}
                </ul>
              )}
              {recortesDoProximo.length > 0 && (
                <ul aria-label={`Metas por recorte planejadas para ${nomeDoMes(proximo)}`} className="flex flex-col overflow-hidden rounded-xl bg-card text-sm shadow-e1">
                  {recortesDoProximo.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border/70 px-4 py-2.5 last:border-b-0">
                      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                        <span className="font-medium">{nomeDoRecorte(m)}</span>
                        <span className="text-[13px]/[18px] text-ink-2">
                          {nomeDoMes(proximo)}, meta <span className="font-medium text-foreground tabular-nums">{formatar(m.unidade, m.alvo, moeda)}</span>
                        </span>
                      </span>
                      <span className="flex gap-1.5">
                        <Button variant="ghost" size="xs" onClick={() => abrir({ metrica: m.metrica ?? "", personalizada: m.personalizada?.id ?? null, recorte: m.recorteTipo ?? "conta", mes: "proximo" })}>
                          Editar
                        </Button>
                        <Button variant="ghost" size="xs" disabled={salvando !== null} onClick={() => void excluirPorRecorte(m, "proximo")}>
                          Excluir
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted-foreground">
                Contam só as campanhas do recorte, até ontem.{porRecorte?.erroDoValor ? " O número não chegou desta vez." : ""} Fora da meta, vira achado como as outras.
              </p>
            </section>
          )}

          {/* As metas do próximo mês (PD-205): planejadas, sem régua nem detecção até o dia 1º. */}
          {listaProxima.length > 0 && (
            <section aria-labelledby="metas-planejadas" className="flex flex-col gap-3">
              <h2 id="metas-planejadas" className={TIPO.secao}>
                Planejadas para {nomeDoMes(proximo)}
              </h2>
              <ul aria-label={`Planejadas para ${nomeDoMes(proximo)}`} className="flex flex-col overflow-hidden rounded-xl bg-card text-sm shadow-e1">
                {listaProxima.map((m) => {
                  const def = defs[m.metrica]
                  const nome = def.meta ?? def.rotulo
                  return (
                    <li key={m.metrica} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border/70 px-4 py-2.5 transition-colors last:border-b-0 hover:bg-muted/40">
                      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                        <span className="font-medium">{nome}</span>
                        <span className="text-[13px]/[18px] text-ink-2">
                          meta <span className="font-medium text-foreground tabular-nums">{formatar(def.unidade, m.alvo, moeda)}</span>
                        </span>
                      </span>
                      <span className="flex gap-1.5">
                        <Button variant="ghost" size="xs" aria-label={`Editar a meta de ${nome} de ${nomeDoMes(proximo)}`} onClick={() => abrir({ metrica: m.metrica, mes: "proximo" })}>
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          aria-label={`Excluir a meta de ${nome} de ${nomeDoMes(proximo)}`}
                          aria-busy={salvando === `excluir:proximo:${m.metrica}` || undefined}
                          disabled={salvando !== null}
                          onClick={() => void excluir(m.metrica, m.alvo, "proximo")}
                        >
                          Excluir
                        </Button>
                      </span>
                    </li>
                  )
                })}
              </ul>
              {avisoDeFalha("planejadas")}
              <p className="text-xs text-muted-foreground">Entram na régua e na detecção no dia 1º de {nomeDoMes(proximo)}.</p>
            </section>
          )}

          {visuais.length > 0 && <GradeDeWidgets widgets={visuais} cx={{ moeda, somenteLeitura: false, compacto: false }} />}

          {semMeta.length > 0 && (
            <section aria-labelledby="sem-meta" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="sem-meta" className={TIPO.secao}>
                  Sem meta<span className="font-normal text-muted-foreground tabular-nums"> · {semMeta.length}</span>
                </h2>
                {sugestoes.length > 1 && (
                  <Button size="sm" variant="outline" aria-busy={salvando === "sugestoes" || undefined} disabled={salvando !== null} onClick={() => void aceitarNaTela(sugestoes, "sugestoes")}>
                    {salvando === "sugestoes" ? "Salvando…" : `Aceitar as ${sugestoes.length} sugestões`}
                  </Button>
                )}
              </div>
              {avisoDeFalha("sugestoes")}
              <ul className="flex flex-col overflow-hidden rounded-xl bg-card text-sm shadow-e1">
                {semMeta.map((id) => {
                  const def = defs[id]
                  const s = sugestoesPorMetrica.get(id) ?? null
                  const usando = salvando === `usar:${id}`
                  return (
                    <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/70 px-4 py-3 transition-colors last:border-b-0 hover:bg-muted/40">
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-medium">{def.meta ?? def.rotulo}</span>
                        <span className="text-[13px]/[18px] text-ink-2">
                          {comDado ? (
                            <>
                              <span className="tabular-nums">{formatar(def.unidade, valorDe(id, doMes), moeda)}</span> em {nomeDoMes(mes.mes)}
                              {s !== null && (
                                <>
                                  , sugestão <span className="font-medium text-foreground tabular-nums">{formatar(def.unidade, s.alvo, moeda)}</span>{" "}
                                  {s.pelo === "ritmo" ? `pelo ritmo de ${nomeDoMes(mes.mes)}` : `pelo seu histórico (${nomeDoMes(inicioDoPassado)})`}
                                </>
                              )}
                            </>
                          ) : (
                            "A sugestão pelo seu histórico aparece depois da primeira sincronização."
                          )}
                        </span>
                      </span>
                      <span className="flex gap-1.5">
                        {s !== null && (
                          <Button variant="outline" size="xs" aria-busy={usando || undefined} disabled={salvando !== null} onClick={() => void aceitarNaTela([{ metrica: id, alvo: s.alvo }], `usar:${id}`)}>
                            {usando ? "Salvando…" : "Usar"}
                          </Button>
                        )}
                        <Button variant="ghost" size="xs" onClick={() => abrir({ metrica: id, alvo: s !== null ? noCampo(s.alvo) : "" })}>
                          Definir
                        </Button>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {desligadas.size > 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              {desligadas.size === 1
                ? `A regra de detecção “${REGRAS.find((r) => desligadas.has(r.id))?.nome ?? "uma regra"}” foi desligada antes nesta empresa.`
                : `${desligadas.size} regras de detecção foram desligadas antes nesta empresa.`}
              <Button variant="link" size="xs" className="h-auto p-0" onClick={() => void voltarAoPadrao()}>
                Voltar ao padrão
              </Button>
            </p>
          )}
        </>
      )}

      <Dialog
        open={dialogo !== null}
        onOpenChange={(v) => {
          if (!v && salvando !== "dialogo") {
            setDialogo(null)
            setErro(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editando !== undefined ? "Editar meta" : "Nova meta"}</DialogTitle>
            <DialogDescription>
              Meta de {dialogo ? nomeDoMes(mesDe(dialogo.mes)) : nomeDoMes(mes.mes)}, sobre a Meta Ads. Aceitam meta: {juntar(disponiveis.map((id) => nomeNaFrase(defs[id])))}.
            </DialogDescription>
          </DialogHeader>
          {dialogo && (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                void enviar()
              }}
            >
              <div className="flex flex-col gap-2">
                <span id="meta-mes" className="text-sm leading-none font-medium">
                  Mês
                </span>
                <ControleSegmentado
                  className="self-start"
                  rotulo="Mês da meta"
                  valor={dialogo.mes}
                  opcoes={[
                    { id: "corrente", rotulo: maiuscula(nomeDoMes(mes.mes)) },
                    { id: "proximo", rotulo: maiuscula(nomeDoMes(proximo)) },
                  ]}
                  aoMudar={(q) => {
                    // A meta que já existe no mês escolhido entra no campo; o alvo digitado à mão fica.
                    const antes = alvoDe(dialogo.mes, dialogo.metrica)
                    const depois = alvoDe(q, dialogo.metrica)
                    const digitado = antes !== undefined && dialogo.alvo === noCampo(antes) ? "" : dialogo.alvo
                    setErro(null)
                    setDialogo({ ...dialogo, mes: q, alvo: depois !== undefined ? noCampo(depois) : digitado })
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="flex items-baseline justify-between gap-2">
                  <Label htmlFor="meta-metrica">Métrica</Label>
                  {/* De onde vêm as métricas e como cada uma se calcula (PD-212). */}
                  <Link to="/data?aba=metricas" className="text-xs font-medium text-link underline-offset-4 hover:underline">
                    Gerenciar métricas
                  </Link>
                </span>
                <Select
                  value={dialogo.personalizada ? `p:${dialogo.personalizada}` : dialogo.metrica}
                  onValueChange={(v) => {
                    const valor = String(v ?? "")
                    const d = valor.startsWith("p:") ? { ...dialogo, metrica: "" as const, personalizada: valor.slice(2), recorte: "conta" as const } : { ...dialogo, metrica: valor as IdDaMeta, personalizada: null }
                    const atual = alvoDoDialogo(dialogo.mes, d)
                    setErro(null)
                    setDialogo({ ...d, alvo: atual !== undefined ? noCampo(atual) : "" })
                  }}
                >
                  <SelectTrigger id="meta-metrica" className="w-full">
                    <SelectValue placeholder="Escolher métrica">{personalizadaDoDialogo ? personalizadaDoDialogo.nome : defDoDialogo ? (defDoDialogo.meta ?? defDoDialogo.rotulo) : undefined}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {disponiveis.map((id) => {
                      const atual = alvoDe(dialogo.mes, id)
                      return (
                        <SelectItem key={id} value={id}>
                          {defs[id].meta ?? defs[id].rotulo}
                          {atual !== undefined && dialogo.recorte === "conta" && <span className="text-muted-foreground tabular-nums">· meta {formatar(defs[id].unidade, atual, moeda)}</span>}
                        </SelectItem>
                      )
                    })}
                    {!!suasMetricas?.metricas.length && (
                      <SelectGroup>
                        <SelectLabel>Suas métricas</SelectLabel>
                        {suasMetricas.metricas.map((x) => (
                          <SelectItem key={x.id} value={`p:${x.id}`}>
                            {x.nome}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
                {defDoDialogo && (
                  <span className="text-xs text-muted-foreground">
                    {personalizadaDoDialogo ? `${formulaEmTexto(personalizadaDoDialogo, empresa.vocabulario)} ` : ""}
                    {defDoDialogo.maiorMelhor ? "Maior é melhor." : "Menor é melhor."}
                    {defDoDialogo.cumulativa ? " Lida pelo ritmo do mês." : ""}
                  </span>
                )}
              </div>
              {/* O recorte (PD-213): a conta toda (a meta de sempre, que vira achado) ou um tipo de campanha. A métrica sua
                  já traz o recorte dela. */}
              {!dialogo.personalizada && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="meta-recorte">Campanhas</Label>
                  <Select
                    value={dialogo.recorte}
                    onValueChange={(v) => {
                      const d = { ...dialogo, recorte: (v ?? "conta") as Dialogo["recorte"] }
                      const atual = alvoDoDialogo(dialogo.mes, d)
                      setErro(null)
                      setDialogo({ ...d, alvo: atual !== undefined ? noCampo(atual) : "" })
                    }}
                  >
                    <SelectTrigger id="meta-recorte" className="w-full">
                      <SelectValue>{(v: string) => (v === "conta" ? "A conta toda" : `Só ${(rotuloDoTipo(v) ?? v).toLowerCase()}`)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="conta">A conta toda</SelectItem>
                      {TIPOS_DE_CAMPANHA.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          Só {t.rotulo.toLowerCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {dialogo.recorte !== "conta" && (
                    <span className="text-xs text-muted-foreground">
                      Pelo tipo da campanha na{" "}
                      <Link to="/data?aba=taxonomia" className="font-medium text-link underline-offset-4 hover:underline">
                        taxonomia
                      </Link>
                      . Fora da meta, vira achado como as da conta toda.
                    </span>
                  )}
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Label htmlFor="meta-alvo">Alvo{defDoDialogo?.unidade === "pct" ? " (%)" : ""}</Label>
                <Input
                  id="meta-alvo"
                  inputMode="decimal"
                  value={dialogo.alvo}
                  onChange={(e) => setDialogo({ ...dialogo, alvo: e.target.value })}
                  placeholder={exemploDoAlvo(defDoDialogo)}
                  aria-invalid={Boolean(erro)}
                  aria-describedby={[editando !== undefined ? "meta-substitui" : null, erro ? "meta-erro" : null].filter(Boolean).join(" ") || undefined}
                />
                {editando !== undefined && defDoDialogo && (
                  <span id="meta-substitui" className="text-xs text-muted-foreground">
                    Substitui a meta de {nomeDoMes(mesDe(dialogo.mes))} ({formatar(defDoDialogo.unidade, editando, moeda)}).
                  </span>
                )}
              </div>
              {erro && (
                <p id="meta-erro" role="alert" className="text-sm text-destructive">
                  {erro}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={salvando === "dialogo"}
                  onClick={() => {
                    setDialogo(null)
                    setErro(null)
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" aria-busy={salvando === "dialogo" || undefined} disabled={salvando !== null}>
                  {salvando === "dialogo" ? "Salvando…" : editando !== undefined ? "Salvar" : "Criar meta"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
