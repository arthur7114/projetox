import { useAskContext } from "@/components/shell/ask-context"

/**
 * Comparação escolhida no header (PD-033). "sem comparação" esconde todo Δ e a série anterior —
 * a primeira versão só chegou ao Início e as duas telas que de fato comparam seguiam comparando
 * (critique geral 2ª rodada · 2026-09-22).
 */
export function useComparison() {
  const { header } = useAskContext()
  const comparando = header.comparison !== "sem comparação"
  return { comparando, label: header.comparison }
}
