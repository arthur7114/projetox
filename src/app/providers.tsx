import type { ReactNode } from "react"

import { ConnectionsProvider } from "@/app/connections"
import { CreditsProvider } from "@/app/credits"
import { GoalsProvider } from "@/app/goals"
import { LearnProvider } from "@/app/learn"
import { NotificationsProvider } from "@/app/notifications"
import { ReportsProvider } from "@/app/reports"
import { RoutinesProvider } from "@/app/routines"
import { AgentsProvider } from "@/app/agents"
import { TriageProvider } from "@/app/triage"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        {/* Créditos de IA (PD-057): por fora de tudo, porque o saldo é da conta e o sino (Notificações) o lê. */}
        <CreditsProvider>
        <ConnectionsProvider>
          <LearnProvider>
            <GoalsProvider>
          <ReportsProvider>
            <RoutinesProvider>
              <AgentsProvider>
                <TriageProvider>
                  <NotificationsProvider>{children}</NotificationsProvider>
                </TriageProvider>
              </AgentsProvider>
            </RoutinesProvider>
          </ReportsProvider>
            </GoalsProvider>
          </LearnProvider>
        </ConnectionsProvider>
        </CreditsProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
