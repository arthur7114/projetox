import { createContext } from "react"

import type { Eu } from "@/lib/conta/tipos"

// Conta e sessão (PD-079 · PD-087). `sem_configuracao`: o deploy não tem as variáveis do banco (não há protótipo sem
// login). `carregando` até o Supabase dizer se há sessão; `fora` leva a /entrar; `dentro` traz a pessoa, os espaços e
// as empresas dela (`/api/eu`).
export type ContaValue =
  | { modo: "sem_configuracao" }
  | { modo: "carregando" }
  | { modo: "fora" }
  | {
      modo: "dentro"
      usuario: { id: string; email: string }
      /** Última `/api/eu`; `null` enquanto a primeira não volta. */
      eu: Eu | null
      /** Código do erro da última `/api/eu` que falhou (`sem_conexao`, `erro_interno`…); `null` quando leu ou está lendo. */
      falhou: string | null
      recarregar: () => Promise<Eu | null>
      sair: () => Promise<void>
    }

export const ContaContext = createContext<ContaValue | null>(null)
