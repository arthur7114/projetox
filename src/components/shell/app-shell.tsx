import { Outlet } from "react-router"

import { AppHeader } from "@/components/shell/app-header"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { AskContextProvider, useAskContext } from "@/components/shell/ask-context"
import { AskPanel } from "@/components/shell/ask-panel"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { company, period } from "@/mocks/seed"

function Frame() {
  const { open, expanded } = useAskContext()
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className={cn("min-w-0 transition-[padding] duration-200", open && !expanded && "xl:pr-[360px]")}>
        <AppHeader />
        <main className="flex min-w-0 flex-1 flex-col p-6">
          <Outlet />
        </main>
      </SidebarInset>
      <AskPanel company={company.name} period={period.label} />
    </SidebarProvider>
  )
}

export function AppShell() {
  return (
    <AskContextProvider>
      <Frame />
    </AskContextProvider>
  )
}
