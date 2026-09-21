import type { ReactNode } from "react"

import { GoalsProvider } from "@/app/goals"
import { TriageProvider } from "@/app/triage"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <GoalsProvider>
          <TriageProvider>{children}</TriageProvider>
        </GoalsProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
