import type { ReactNode } from "react"

import { TriageProvider } from "@/app/triage"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <TriageProvider>{children}</TriageProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
