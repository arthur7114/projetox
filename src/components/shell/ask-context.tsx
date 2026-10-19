/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { useLocation, useNavigate } from "react-router"

import { idDaComparacaoNaUrl, idDoPeriodoNaUrl, periodoPadrao, rotuloDaComparacaoNaUrl, rotuloDoPeriodoNaUrl } from "@/lib/conta/periodo"

// Contexto que a tela atual entrega ao Ask AI (PD-012): escopo + detalhes.
// Company e período vêm do header; a tela só descreve a própria visão.
// `entity` diz de quem a tela fala (campanha · produto · achado): o servidor lê o dado dessa entidade.
export type AskEntity = { kind: "campaign" | "product" | "insight"; id: string }
export type AskScreenContext = { scope: string; details?: string[]; entity?: AskEntity }
/** Seleções globais do header (Company · Período · Comparação). Período e comparação vão na URL (L-009). */
export type HeaderSelection = { company: string; period: string; comparison: string }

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
}

const AskContext = createContext<Ctx | undefined>(undefined)

export function AskContextProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<AskScreenContext>({ scope: "Visão geral" })
  const [pinned, setPinned] = useState<AskScreenContext | null>(null)
  const [open, setOpenState] = useState(false)
  const [expanded, setExpanded] = useState(false)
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
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const q = new URLSearchParams(search)
    const periodo = idDoPeriodoNaUrl(header.period)
    const comparar = idDaComparacaoNaUrl(header.comparison)
    if (q.get("periodo") === periodo && q.get("comparar") === comparar) return
    q.set("periodo", periodo)
    q.set("comparar", comparar)
    navigate({ pathname, search: `?${q.toString()}` }, { replace: true })
  }, [header.period, header.comparison, pathname, search, navigate])
  const setHeader = useCallback((patch: Partial<HeaderSelection>) => setHeaderState((h) => ({ ...h, ...patch })), [])
  const setOpen = useCallback((v: boolean) => {
    setOpenState(v)
    if (v) setPinned((p) => p ?? screen)
    if (!v) setExpanded(false)
  }, [screen])
  const repin = useCallback(() => setPinned(screen), [screen])
  const pinContext = useCallback((c: AskScreenContext) => {
    setScreen(c)
    setPinned(c)
  }, [])
  const value = useMemo(() => ({ screen, setScreen, pinned, repin, pinContext, open, setOpen, expanded, setExpanded, header, setHeader }), [screen, pinned, repin, pinContext, open, setOpen, expanded, header, setHeader])
  return <AskContext.Provider value={value}>{children}</AskContext.Provider>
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
