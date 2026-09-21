import { Outlet, useLocation } from "react-router"

import { AppHeader } from "@/components/shell/app-header"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { AskContextProvider, useAskContext } from "@/components/shell/ask-context"
import { AskPanel } from "@/components/shell/ask-panel"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

function Frame() {
  const { open, expanded, header } = useAskContext()
  // O Início é um painel de cartões e ganha canvas Cloud para os cartões terem onde se apoiar.
  // As demais telas são superfície de trabalho contínua (tabela, explorer) e seguem em papel.
  const painel = useLocation().pathname === "/"
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className={cn("min-w-0 transition-[padding] duration-200", open && !expanded && "lg:pr-[360px]")}>
        <AppHeader />
        {/* SidebarInset já é o <main> da página: um segundo landmark quebra a navegação por
            marcos, que aceita um só (critique 11/12 · 2026-09-21). */}
        <div className={cn("flex min-w-0 flex-1 flex-col p-6", painel && "bg-muted/70 pb-8")}>
          <Outlet />
        </div>
      </SidebarInset>
      <AskPanel company={header.company} period={header.period} />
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
