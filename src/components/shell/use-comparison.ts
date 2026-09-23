import { useAskContext } from "@/components/shell/ask-context"

/** Opção do header que o seed não responde: não há série do mesmo período do ano anterior. */
export const COMPARACAO_SEM_DADO = "vs mesmo período do ano anterior"

/**
 * Comparação escolhida no header (PD-033). "sem comparação" esconde todo Δ e a série anterior —
 * a primeira versão só chegou ao Início e as duas telas que de fato comparam seguiam comparando
 * (critique geral 2ª rodada · 2026-09-22). "vs mesmo período do ano anterior" trocava só o rótulo e
 * mantinha o Δ do período anterior, um número que não existe (auditoria PRD · 2026-09-23): agora
 * também esconde o Δ, e a `PeriodGap` com `comparison` diz por quê.
 */
export function useComparison() {
  const { header } = useAskContext()
  const semDado = header.comparison === COMPARACAO_SEM_DADO
  const comparando = header.comparison !== "sem comparação" && !semDado
  return { comparando, semDado, label: header.comparison }
}
