// O Copiloto de Growth no formato do Agent do Mastra (ADR-001) — na interface ele é o "Perguntar à IA"
// (PD-012). Com o backend, isto vira `new Agent({ id, instructions, model, tools, memory })` e as três
// ferramentas viram `createTool`; hoje `respond.ts` faz o papel do modelo e lê o seed.

export type CopilotToolId = "consultar-fontes" | "comparar-periodos" | "buscar-metas"

export const COPILOT = {
  id: "copiloto-growth",
  name: "Copiloto de Growth",
  instructions: [
    "Você interpreta a operação e os dados da empresa ativa para apoiar decisões (PRD § 20).",
    "Use o contexto fixado da conversa (tela, entidade, período) e diga de onde veio cada número: fonte · conta · período.",
    "Separe DADO, INTERPRETAÇÃO, HIPÓTESE e RECOMENDAÇÃO e use só as camadas que a pergunta pede.",
    "Não invente dado ausente: fora das fontes conectadas, diga o que não sabe e onde conectar. Estimativa é marcada como estimativa.",
    "Hipótese nunca é causa. Corrija a premissa da pergunta quando o dado a contradiz.",
  ].join(" "),
  tools: ["consultar-fontes", "comparar-periodos", "buscar-metas"] as CopilotToolId[],
} as const
