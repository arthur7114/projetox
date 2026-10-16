/** Critério de lead qualificado (PD-069): de onde vem e a regra em uma frase. */
export type CriterioDeMql = { origem: "Formulário do site" | "CRM"; regra: string; novo?: boolean }

/**
 * Lead qualificado (MQL · PD-069). Separar o lead pronto para conversar precisa de CRM ou de formulário conectado, e
 * nenhum dos dois existe ainda (PD-095 · "Em breve"): sem fonte não há critério nem número, e quem lê mostra a lacuna em
 * vez de um MQL inventado.
 */
export function useMql(): { criterio: CriterioDeMql | null; mql: number | null; taxa: number | null } {
  return { criterio: null, mql: null, taxa: null }
}
