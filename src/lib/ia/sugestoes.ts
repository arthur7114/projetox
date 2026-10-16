import type { AskScreenContext } from "@/components/shell/ask-context"
import type { ResultVocab } from "@/lib/conta/empresa-aberta"

// Sugestões iniciais do Perguntar à IA (contrato 05): três perguntas por tela que o Copiloto responde com o que lê
// (Meta Ads, metas e achados), no vocabulário da empresa (PD-048). Nenhuma traz número: o número vem da resposta.

export function sugestoesIniciais(ctx: AskScreenContext, v: ResultVocab): string[] {
  const { custo, resultados } = v
  const tela = ctx.scope

  if (ctx.entity?.kind === "campaign" || tela === "Campanha") return [`Por que o ${custo} mudou nesta campanha?`, "Qual conjunto de anúncios está pior?", "Como foi a última semana desta campanha?"]
  if (ctx.entity?.kind === "insight" || tela === "Achado") return ["Explique este achado", "Qual conjunto puxa este número?", "O que acontece se eu não agir?"]
  if (tela === "Achados") return ["Qual achado resolvo primeiro?", "O que estes achados têm em comum?", `Qual campanha mais pesa no ${custo}?`]
  if (tela === "Desempenho") return [`Qual campanha tem o melhor ${custo}?`, "O que mudou nos últimos 7 dias?", "Onde o investimento rende menos?"]
  if (tela === "Metas") return ["Vou bater as metas do mês?", "Qual meta está mais longe?", `O que mais puxa o ${custo} para cima?`]
  if (tela.startsWith("Dashboard") || tela === "Criar dashboard")
    return [`Como o ${custo} andou dia a dia no período?`, `Quais campanhas trazem mais ${resultados}?`, "Que números vale acompanhar toda semana?"]
  if (tela === "Relatórios") return ["Resuma o período em três pontos", "O que mudou em relação ao período anterior?", "O que merece atenção na próxima semana?"]
  if (tela === "Marketing OS") return ["Onde estou desperdiçando orçamento?", `Qual anúncio tem o menor ${custo}?`, "Que campanha merece mais verba?"]
  return ["Como está o mês até agora?", `Qual campanha tem o melhor ${custo}?`, "O que mudou nos últimos 7 dias?"]
}
