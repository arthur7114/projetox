import type { ReactNode } from "react"

import { ConnectionsProvider } from "@/app/connections"
import { GoalsProvider } from "@/app/goals"
import { LearnProvider } from "@/app/learn"
import { NotificationsProvider } from "@/app/notifications"
import { ReportsProvider } from "@/app/reports"
import { RoutinesProvider } from "@/app/routines"
import { RunsProvider } from "@/app/runs"
import { TriageProvider } from "@/app/triage"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <ConnectionsProvider>
          <LearnProvider>
            <GoalsProvider>
          <ReportsProvider>
            <RoutinesProvider>
              <RunsProvider>
                <TriageProvider>
                  <NotificationsProvider>{children}</NotificationsProvider>
                </TriageProvider>
              </RunsProvider>
            </RoutinesProvider>
          </ReportsProvider>
            </GoalsProvider>
          </LearnProvider>
        </ConnectionsProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
