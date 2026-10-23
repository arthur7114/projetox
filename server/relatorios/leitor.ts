import type { SupabaseClient } from "@supabase/supabase-js"

// Quem lê o dado de um relatório. No "Gerar agora", a sessão de quem clicou (o cliente do banco da pessoa). Na agenda
// não há sessão: o job lê pelas funções `ia_*` em nome de quem criou o relatório, que o banco confere como faria pela
// sessão (supabase/migrations/*_relatorios.sql). O Copiloto (server/ia/copiloto.ts) recebe o leitor no lugar do cliente.

/** As leituras que o corpo e o Copiloto fazem, com a função da agenda que responde por cada uma. */
const LEITURAS: Record<string, string> = {
  midia_dias_da_empresa: "ia_midia_dias_da_empresa",
  midia_por_entidade: "ia_midia_por_entidade",
  metas_da_empresa: "ia_metas_da_empresa",
  achados_da_empresa: "ia_achados_da_empresa",
  // As peças do relatório em blocos (PD-211), pela leitura dos dashboards.
  midia_do_dashboard_com_acoes: "ia_midia_do_dashboard_com_acoes",
}

/** Um cliente que só lê, como `pessoa`, com a chave secreta. Leitura fora da lista volta com erro (nada de escrita). */
export function leitorComo(job: SupabaseClient, pessoa: string): SupabaseClient {
  const rpc = (funcao: string, args?: Record<string, unknown>) => {
    const daAgenda = LEITURAS[funcao]
    if (!daAgenda) return Promise.resolve({ data: null, error: { message: "sem_permissao", code: "42501", details: "", hint: "" } })
    return job.rpc(daAgenda, { ...(args ?? {}), p_pessoa: pessoa })
  }
  return { rpc } as unknown as SupabaseClient
}
