// Transporte da conversa com os agentes (ADR-001): o roteiro do mock (`respond`) tocado pelo transporte
// comum do protótipo. Com o backend, esta classe vira
//   new DefaultChatTransport({ api: `${MASTRA_URL}/chat/${agentId}` })   // chatRoute() do @mastra/ai-sdk
// e a tela não muda.

import { respond, type RespondEnv } from "@/features/agents/runtime/respond"
import type { AgentUIMessage } from "@/features/agents/runtime/types"
import { ScriptedTransport } from "@/lib/scripted-stream"

export class MockAgentTransport extends ScriptedTransport<AgentUIMessage, RespondEnv> {
  constructor(env: RespondEnv) {
    super(respond, env)
  }
}
