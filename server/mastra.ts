import { MastraAuthSupabase } from "@mastra/auth-supabase"
import { Mastra } from "@mastra/core"

import type { Ambiente } from "./ambiente.js"

// Servidor do Mastra (ADR-001 · ADR-002). Agentes e Copiloto entram na fase 4; por enquanto ele só autentica:
// quem tem sessão do Supabase Auth passa, e o que cada pessoa lê é decidido no banco, pela RLS de cada empresa.
// Sem `storage` o Mastra avisa que usa memória: a memória das conversas no Postgres entra com os agentes.
export function criarMastra(ambiente: Ambiente): Mastra {
  return new Mastra({
    server: {
      auth: new MastraAuthSupabase({
        url: ambiente.supabaseUrl,
        anonKey: ambiente.supabaseChave,
        // O padrão do pacote confere users.isAdmin, tabela que não existe aqui: o perfil é por empresa (PD-053).
        authorizeUser: () => true,
        // Conversa e memória são de quem está logado, nunca do id que o navegador mandar.
        mapUserToResourceId: (user) => user.id,
      }),
    },
  })
}
