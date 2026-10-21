// A escala de tipografia da direção visual (PD-162 · direcao-visual.md › 2.5) como classes prontas. Pesos só 400, 500 e
// 600 (nunca 700); Poppins só no h1 e no número (Two Voices Rule); Geist em todo o resto, nunca abaixo de 11px. Valores
// arbitrários de propósito: o `cn` (tailwind-merge) reconhece `text-[13px]/[18px]` como tamanho e não o confunde com cor.
// Todo número em coluna, faixa ou cartão leva `tabular-nums` e `whitespace-nowrap` (já embutidos nos papéis de número).

const NUMERO = "font-display font-semibold tabular-nums whitespace-nowrap"

export const TIPO = {
  /** Número do destaque no oceano (Início): Poppins 40/44. */
  numeroDestaque: `${NUMERO} text-[40px]/[44px]`,
  /** h1 da tela, um por tela: Poppins 24/32. */
  titulo: "font-display text-2xl/8 font-semibold",
  /** Pedido dos Agentes: Poppins 28/36, 36/44 a partir de `sm`. */
  pedido: "font-display text-[28px]/9 font-semibold sm:text-4xl/11",
  /** KPI no cartão: Poppins 28/32. */
  kpi: `${NUMERO} text-[28px]/8`,
  /** KPI na faixa: Poppins 24/28. */
  kpiFaixa: `${NUMERO} text-2xl/7`,
  /** KPI compacto (chat, container estreito): Poppins 20/24. */
  kpiCompacto: `${NUMERO} text-xl/6`,
  /** Título de seção (Panel, h2): Geist 16/24. */
  secao: "text-base/6 font-semibold tracking-[-0.01em]",
  /** Título de cartão e cabeçalho de widget: Geist 14/20. */
  tituloDoCartao: "text-sm/5 font-semibold",
  /** Texto da conversa (resposta da IA, caixa grande): Geist 15/24. */
  conversa: "text-[15px]/6",
  /** Corpo, tabela, sugestão: Geist 14/20. */
  corpo: "text-sm/5",
  /** Segunda linha, evidência compacta: Geist 13/18. Rótulo de KPI com `font-medium`. */
  secundario: "text-[13px]/[18px]",
  /** Meta (data, fonte, eixo): Geist 12/16; cabeçalho de tabela com `font-medium`. */
  meta: "text-xs/4",
  /** Rótulo (contagem, tecla, tag pequena): Geist 11/14, +0.02em. */
  rotulo: "text-[11px]/[14px] font-medium tracking-[0.02em]",
} as const
