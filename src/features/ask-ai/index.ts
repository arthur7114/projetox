// Perguntar à IA (o Copiloto de Growth do PRD) não é rota (PD-012). Painel contextual + expandido:
// src/components/shell/ask-panel.tsx · conversa sobre AI Elements: ask-conversation.tsx · blocos da resposta:
// ask-answer.tsx · runtime (formato Mastra · ADR-001): ./runtime · motor das respostas: src/mocks/ask.ts.
// Aqui mora também o que a conversa e o Marketing OS compartilham: a avaliação Útil / Não útil (Q44 A).
export { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
export { COPILOT } from "@/features/ask-ai/runtime/copilot"
