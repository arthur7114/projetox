/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { periodoPadrao } from "@/lib/conta/periodo"
import { empresaReal } from "@/mocks/companies"
import { company, period } from "@/mocks/seed"

// Contexto que a tela atual entrega ao Ask AI (PD-012): escopo + detalhes.
// Company e período vêm do header; a tela só descreve a própria visão.
// `entity` diz de quem a tela fala (campanha · produto · achado): a resposta é montada a partir do
// seed dessa entidade. Antes o Ask lia só o texto dos chips e respondia sobre a Prospecção | Coleção
// Primavera em qualquer campanha (análise de usabilidade · 2026-09-22).
export type AskEntity = { kind: "campaign" | "product" | "insight"; id: string }
export type AskScreenContext = { scope: string; details?: string[]; entity?: AskEntity }
/** Seleções globais do header (Company · Período · Comparação). Visuais, sem persistência. */
export type HeaderSelection = { company: string; period: string; comparison: string }

/** Períodos que o seed consegue responder (PD-033): fora deles, a tela diz que não há dado. */
export const PERIODS_WITH_DATA = [period.label]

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
  // Empresa real (fase 3): o período começa no de verdade ("Este mês", até hoje; no dia 1, os últimos 7 dias).
  const [header, setHeaderState] = useState<HeaderSelection>(() => ({ company: company.name, period: empresaReal ? periodoPadrao().rotulo : period.label, comparison: period.comparison }))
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

/** A tela declara o que o Ask AI deve saber sobre ela. `details` é comparado por valor. */
export function useAskScreenContext(scope: string, details?: string[], entity?: AskEntity) {
  const { setScreen } = useAskContext()
  const key = details?.join("\u0000") ?? ""
  const kind = entity?.kind
  const id = entity?.id
  useEffect(() => {
    setScreen({ scope, details: key ? key.split("\u0000") : undefined, entity: kind && id ? { kind, id } : undefined })
  }, [scope, key, kind, id, setScreen])
}

export const sameContext = (a: AskScreenContext | null, b: AskScreenContext) =>
  !!a && a.scope === b.scope && (a.details ?? []).join("|") === (b.details ?? []).join("|") && a.entity?.id === b.entity?.id
