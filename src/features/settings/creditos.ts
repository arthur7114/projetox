import { useApi } from "@/lib/conta/dados"

// Preço e custo dos créditos de IA, fora dos dados de exemplo. O débito é sempre no servidor (`cobrar_resposta`,
// `cobrar`, `cobrar_entrega` e, no resumo da IA, a reserva de `relatorio_iniciar` que `relatorio_concluir` confirma);
// aqui só o que a tela de Créditos de IA mostra antes de alguém gastar.

/** "1 crédito" · "5 créditos". */
export const creditos = (n: number) => `${new Intl.NumberFormat("pt-BR").format(n)} ${Math.abs(n) === 1 ? "crédito" : "créditos"}`

/** Saldo baixo (PD-057): o mesmo limite do aviso que o banco manda ao sino (`interno.avisar_saldo`). */
export const SALDO_BAIXO = 60

/**
 * Pacotes de crédito (PD-059): R$ 0,50 no pacote de 100, com 10% e 20% de desconto nos maiores. O banco guarda o mesmo
 * preço no pedido (`interno.preco_do_pacote`).
 */
export type Pacote = { creditos: 100 | 300 | 500; preco: number }
export const PACOTES: Pacote[] = [
  { creditos: 100, preco: 50 },
  { creditos: 300, preco: 135 },
  { creditos: 500, preco: 200 },
]
export const precoPorCredito = (p: Pacote) => p.preco / p.creditos

/** Quanto custa cada coisa que a IA escreve (PD-057 · PD-058 · PD-064 · PD-090 · PD-091 · PD-092). */
export const CUSTOS = {
  /** Resposta com dado do Perguntar à IA e do agente depois da entrega. */
  resposta: 1,
  /** Dashboard criado por prompt, cobrado quando a prévia chega. */
  dashboard: 5,
  /** Cada execução de um resumo da IA agendado, de quem criou. */
  resumo: 1,
} as const

/** O nome de cada funcionalidade no consumo (o código do banco, `creditos.funcionalidade`). */
export const FUNCIONALIDADE: Record<string, string> = {
  perguntar: "Perguntar à IA",
  "marketing-os": "Marketing OS",
  dashboards: "Dashboards",
  resumos: "Resumos da IA",
}

/**
 * O custo de entrega dos agentes do Marketing OS, lido do catálogo do servidor (`GET /api/agentes` · PD-090): do mais
 * barato ao mais caro e a resposta com dado depois da entrega. `null` enquanto lê ou se o catálogo não respondeu; a tela
 * diz então que o catálogo mostra o custo, sem número.
 */
export function useCustoDosAgentes(): { de: number; ate: number; resposta: number } | null {
  const { dados } = useApi<{ agentes?: { custo: number }[]; custoResposta?: number }>("/api/agentes")
  const custos = (dados?.agentes ?? []).map((a) => a.custo).filter((n) => Number.isFinite(n) && n > 0)
  if (custos.length === 0) return null
  return { de: Math.min(...custos), ate: Math.max(...custos), resposta: dados?.custoResposta ?? CUSTOS.resposta }
}
