import { createContext } from "react"

import type { Funcionalidade, Lancamento, Pacote, Saldo } from "@/mocks/credits"

// Créditos de IA (PD-057 · PRD § 22): um saldo da conta, o mesmo nas duas empresas, lido do histórico de lançamentos
// (franquia, consumo, recargas). Persistido neste navegador com escopo "pessoa" (PD-036), sem backend.

export type CreditAlert = { kind: "baixo" | "esgotado"; lancamento: Lancamento }

export type CreditsValue = {
  /** Histórico do mês, mais recente primeiro. */
  lancamentos: Lancamento[]
  saldo: Saldo
  /** Saldo baixo (até 60) ou esgotado, com o lançamento que cruzou o limite: vira notificação (PRD § 31). */
  alerta: CreditAlert | null
  podeGastar: (custo: number) => boolean
  /** Registra o consumo e devolve `true`; com saldo menor que o custo não registra nada e devolve `false`. */
  gastar: (g: { feature: Funcionalidade; amount: number; title: string }) => boolean
  /** Compra um pacote: entra na hora, registrado como recarga com o valor pago (PD-059). */
  comprar: (pacote: Pacote) => void
  /** Dados de exemplo: leva o saldo a 40 (baixo) ou a 0 (esgotado) com um ajuste; `false` se ele já estava lá ou abaixo. */
  simular: (kind: CreditAlert["kind"]) => boolean
}

export const CreditsContext = createContext<CreditsValue | null>(null)
