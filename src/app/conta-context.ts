import { createContext } from "react"

import type { Eu } from "@/lib/conta/tipos"

// Conta e sessão (PD-079 · PD-080). `exemplo`: o deploy não tem banco e o app é o protótipo de sempre, sem login.
// Com banco: `carregando` até o Supabase dizer se há sessão; `fora` leva a /entrar; `dentro` traz a pessoa, os
// espaços e as empresas dela (`/api/eu`).
export type ContaValue =
  | { modo: "exemplo" }
  | { modo: "carregando" }
  | { modo: "fora" }
  | {
      modo: "dentro"
      usuario: { id: string; email: string }
      /** Última `/api/eu`; `null` enquanto a primeira não volta. */
      eu: Eu | null
      recarregar: () => Promise<Eu | null>
      sair: () => Promise<void>
    }

export const ContaContext = createContext<ContaValue | null>(null)
