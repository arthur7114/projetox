/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

// Contexto que a tela atual entrega ao Ask AI (PD-012): escopo + detalhes.
// Company e período vêm do header; a tela só descreve a própria visão.
export type AskScreenContext = { scope: string; details?: string[] }

type Ctx = { screen: AskScreenContext; setScreen: (c: AskScreenContext) => void; open: boolean; setOpen: (v: boolean) => void }

const AskContext = createContext<Ctx | undefined>(undefined)

export function AskContextProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<AskScreenContext>({ scope: "Visão geral" })
  const [open, setOpen] = useState(false)
  const value = useMemo(() => ({ screen, setScreen, open, setOpen }), [screen, open])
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
