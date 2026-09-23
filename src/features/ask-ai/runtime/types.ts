import type { UIMessage } from "ai"

import type { AskScreenContext } from "@/components/shell/ask-context"
import type { Answer, AskLive, Feedback } from "@/mocks/ask"

/** Partes de dado do Copiloto: a resposta no padrão de evidência e as próximas perguntas. */
export type CopilotDataParts = {
  answer: Answer
  suggestions: { items: string[] }
}

/** `feedback`: Útil / Não útil da resposta (Q44 A · PD-056), guardado na própria mensagem. */
export type CopilotMeta = { at?: string; feedback?: Feedback }
export type CopilotUIMessage = UIMessage<CopilotMeta, CopilotDataParts>

/** O que a resposta lê: o contexto fixado da conversa, o período do header e o estado vivo da sessão. */
export type CopilotEnv = { ctx: AskScreenContext; period: string; live: AskLive }

/** Conversa salva por empresa (contrato 05 · PD-036 · PD-042). */
export type CopilotThread = {
  id: string
  title: string
  when: string
  /** Contexto fixado na abertura: retomar a conversa fixa este, não o da tela atual. */
  context: AskScreenContext
  company: string
  period: string
  messages: CopilotUIMessage[]
}
