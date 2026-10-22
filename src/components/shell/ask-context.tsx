/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { FileUIPart } from "ai"
import { useLocation, useNavigate } from "react-router"

import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { idDaComparacaoNaUrl, idDoPeriodoNaUrl, periodoPadrao, rotuloDaComparacaoNaUrl, rotuloDoPeriodoNaUrl } from "@/lib/conta/periodo"
import type { MensagemDaIa } from "@/lib/ia/mensagem"

// Contexto que a tela atual entrega ao Ask AI (PD-012): escopo + detalhes.
// Company e período vêm do header; a tela só descreve a própria visão.
// `entity` diz de quem a tela fala (campanha · produto · achado): o servidor lê o dado dessa entidade.
export type AskEntity = { kind: "campaign" | "product" | "insight"; id: string }
export type AskScreenContext = { scope: string; details?: string[]; entity?: AskEntity }
/** Seleções globais do header (Company · Período · Comparação). Período e comparação vão na URL (L-009). */
export type HeaderSelection = { company: string; period: string; comparison: string }
/** Uma conversa começada fora do painel (a caixa do Início · PD-135), que o painel abre expandido para continuar. */
export type ConversaPedida = { id: string; mensagens: MensagemDaIa[]; contexto: AskScreenContext }

type Ctx = {
  /** Contexto vivo da tela atual. */
  screen: AskScreenContext
  setScreen: (c: AskScreenContext) => void
  /** Contexto fixado na abertura da conversa (Decision log 05). */
  pinned: AskScreenContext | null
  repin: () => void
  /** Fixa um contexto explícito (retomar conversa salva): tela e pin no mesmo passo. */
  pinContext: (c: AskScreenContext) => void
  open: boolean
  setOpen: (v: boolean) => void
  expanded: boolean
  setExpanded: (v: boolean) => void
  header: HeaderSelection
  setHeader: (patch: Partial<HeaderSelection>) => void
  /**
   * Abre o painel e faz a pergunta numa conversa nova (a primeira tela de Agentes manda ao copiloto a pergunta de número ·
   * PD-141). O painel lê `pergunta` quando fica pronto e chama `perguntar` com nulo depois de enviar. `arquivos`: as
   * imagens já enviadas (`anexo:<id>` · PD-089 · PD-209), que vão junto com a pergunta.
   */
  pergunta: string | null
  arquivosDaPergunta: FileUIPart[]
  perguntar: (texto: string | null, arquivos?: FileUIPart[]) => void
  /** A tela tem a própria caixa de conversa (o Início · PD-135): o botão Perguntar à IA do topo sai, por redundante. */
  conversaNaTela: boolean
  setConversaNaTela: (v: boolean) => void
  /** A conversa que o painel deve abrir (expandido), com as mensagens que a tela já tem. */
  conversaPedida: ConversaPedida | null
  continuarConversa: (c: ConversaPedida) => void
  /** O painel abriu a conversa pedida. */
  atenderConversa: () => void
}

const AskContext = createContext<Ctx | undefined>(undefined)

export function AskContextProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<AskScreenContext>({ scope: "Visão geral" })
  const [pinned, setPinned] = useState<AskScreenContext | null>(null)
  const [open, setOpenState] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [pergunta, setPergunta] = useState<string | null>(null)
  const [arquivosDaPergunta, setArquivosDaPergunta] = useState<FileUIPart[]>([])
  // O período começa no de verdade ("Este mês", até hoje; no dia 1, os últimos 7 dias).
  // Se o endereço já traz `?periodo=` e `?comparar=` (link mandado, recarga), valem eles.
  const [header, setHeaderState] = useState<HeaderSelection>(() => {
    const q = new URLSearchParams(window.location.search)
    return {
      company: empresaAberta?.nome ?? "",
      period: rotuloDoPeriodoNaUrl(q.get("periodo")) ?? periodoPadrao().rotulo,
      comparison: rotuloDaComparacaoNaUrl(q.get("comparar")) ?? "vs período anterior",
    }
  })
  // O endereço acompanha a escolha em toda tela: ao trocar de página ou de período, grava os dois (sem empilhar histórico).
  // No padrão (o período de hoje, contra o anterior), o endereço fica limpo: só a escolha diferente vai para a URL.
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const q = new URLSearchParams(search)
    const padrao = header.period === periodoPadrao().rotulo && header.comparison === "vs período anterior"
    const periodo = padrao ? null : idDoPeriodoNaUrl(header.period)
    const comparar = padrao ? null : idDaComparacaoNaUrl(header.comparison)
    if (q.get("periodo") === periodo && q.get("comparar") === comparar) return
    if (periodo && comparar) {
      q.set("periodo", periodo)
      q.set("comparar", comparar)
    } else {
      q.delete("periodo")
      q.delete("comparar")
    }
    const resto = q.toString()
    navigate({ pathname, search: resto ? `?${resto}` : "" }, { replace: true })
  }, [header.period, header.comparison, pathname, search, navigate])
  const setHeader = useCallback((patch: Partial<HeaderSelection>) => setHeaderState((h) => ({ ...h, ...patch })), [])
  const setOpen = useCallback((v: boolean) => {
    setOpenState(v)
    if (v) setPinned((p) => p ?? screen)
    if (!v) setExpanded(false)
  }, [screen])
  const [conversaNaTela, setConversaNaTela] = useState(false)
  const [conversaPedida, setConversaPedida] = useState<ConversaPedida | null>(null)
  const continuarConversa = useCallback((c: ConversaPedida) => {
    setConversaPedida(c)
    setPinned(c.contexto)
    setOpenState(true)
    setExpanded(true)
  }, [])
  const atenderConversa = useCallback(() => setConversaPedida(null), [])
  const repin = useCallback(() => setPinned(screen), [screen])
  const pinContext = useCallback((c: AskScreenContext) => {
    setScreen(c)
    setPinned(c)
  }, [])
  const perguntar = useCallback(
    (texto: string | null, arquivos: FileUIPart[] = []) => {
      setPergunta(texto)
      setArquivosDaPergunta(texto ? arquivos : [])
      if (texto) setOpen(true)
    },
    [setOpen],
  )
  const value = useMemo(
    () => ({ screen, setScreen, pinned, repin, pinContext, open, setOpen, expanded, setExpanded, header, setHeader, conversaNaTela, setConversaNaTela, conversaPedida, continuarConversa, atenderConversa, pergunta, arquivosDaPergunta, perguntar }),
    [screen, pinned, repin, pinContext, open, setOpen, expanded, header, setHeader, conversaNaTela, conversaPedida, continuarConversa, atenderConversa, pergunta, arquivosDaPergunta, perguntar],
  )
  return <AskContext.Provider value={value}>{children}</AskContext.Provider>
}

/** O contexto da shell, ou nulo fora dela (o link público usa a caixa sem a shell). */
export function useAskContextOpcional() {
  return useContext(AskContext) ?? null
}

export function useAskContext() {
  const ctx = useContext(AskContext)
  if (!ctx) throw new Error("useAskContext must be used within AskContextProvider")
  return ctx
}

/** Os limites do contexto na API (`ContextoDaTela` em server/rotas/ia.ts): passar deles recusava a pergunta inteira. */
const MAXIMO = { escopo: 60, detalhes: 12, detalhe: 200 }
const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/**
 * A tela declara o que o Ask AI deve saber sobre ela. `details` é comparado por valor. O contexto é cortado nos limites
 * da API (escopo de 60 caracteres, 12 detalhes de 200), para um título longo ou uma lista grande não derrubarem a
 * pergunta nem a gravação da conversa.
 */
export function useAskScreenContext(scope: string, details?: string[], entity?: AskEntity) {
  const { setScreen } = useAskContext()
  const escopo = cortar(scope, MAXIMO.escopo)
  const key = details?.slice(0, MAXIMO.detalhes).map((d) => cortar(d, MAXIMO.detalhe)).join("\u0000") ?? ""
  const kind = entity?.kind
  const id = entity?.id
  useEffect(() => {
    setScreen({ scope: escopo, details: key ? key.split("\u0000") : undefined, entity: kind && id ? { kind, id } : undefined })
  }, [escopo, key, kind, id, setScreen])
}

export const sameContext = (a: AskScreenContext | null, b: AskScreenContext) =>
  !!a && a.scope === b.scope && (a.details ?? []).join("|") === (b.details ?? []).join("|") && a.entity?.id === b.entity?.id
