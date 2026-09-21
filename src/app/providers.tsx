import type { ReactNode } from "react"

import { GoalsProvider } from "@/app/goals"
import { RunsProvider } from "@/app/runs"
import { TriageProvider } from "@/app/triage"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <GoalsProvider>
          <RunsProvider>
            <TriageProvider>{children}</TriageProvider>
          </RunsProvider>
        </GoalsProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
