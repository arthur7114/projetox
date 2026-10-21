import type { ReactNode } from "react"

import { ContaProvider } from "@/app/conta"
import { LearnProvider } from "@/app/learn"
import { NotificationsProvider } from "@/app/notifications"
import { AgentsProvider } from "@/app/agents"
import { ProvedorDeMovimento } from "@/components/movimento/provedor"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

// Dado de negócio vem da API pelos hooks de `src/lib/conta/*` (PD-087). Aqui fica só a sessão e o que é da interface:
// o aviso das Formações, os agentes favoritos, o sino e o movimento (PD-163: movimento reduzido do sistema e a curva).
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light">
      <ProvedorDeMovimento>
        {/* Sessão e conta (PD-079): por fora de tudo, porque a shell decide pela sessão se abre ou leva a /entrar. */}
        <ContaProvider>
          <TooltipProvider>
            <LearnProvider>
              <AgentsProvider>
                <NotificationsProvider>{children}</NotificationsProvider>
              </AgentsProvider>
            </LearnProvider>
          </TooltipProvider>
        </ContaProvider>
      </ProvedorDeMovimento>
    </ThemeProvider>
  )
}
