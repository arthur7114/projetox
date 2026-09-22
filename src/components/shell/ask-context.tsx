/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { company, period } from "@/mocks/seed"

// Contexto que a tela atual entrega ao Ask AI (PD-012): escopo + detalhes.
// Company e período vêm do header; a tela só descreve a própria visão.
export type AskScreenContext = { scope: string; details?: string[] }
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
  const [header, setHeaderState] = useState<HeaderSelection>({ company: company.name, period: period.label, comparison: period.comparison })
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
export function useAskScreenContext(scope: string, details?: string[]) {
  const { setScreen } = useAskContext()
  const key = details?.join("\u0000") ?? ""
  useEffect(() => {
    setScreen({ scope, details: key ? key.split("\u0000") : undefined })
  }, [scope, key, setScreen])
}

export const sameContext = (a: AskScreenContext | null, b: AskScreenContext) => !!a && a.scope === b.scope && (a.details ?? []).join("|") === (b.details ?? []).join("|")
