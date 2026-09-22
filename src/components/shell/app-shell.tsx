import { Outlet } from "react-router"

import { AppHeader } from "@/components/shell/app-header"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { AskContextProvider, useAskContext } from "@/components/shell/ask-context"
import { AskPanel } from "@/components/shell/ask-panel"
import { CommandMenu } from "@/components/shell/command-menu"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

function Frame() {
  const { open, expanded, header } = useAskContext()
  return (
    <SidebarProvider>
      {/* Primeiro focável da página (PD-025): antes dele o teclado passava por 15 paradas de
          sidebar e header até chegar ao conteúdo. */}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring focus:outline-none"
      >
        Pular para o conteúdo
      </a>
      <AppSidebar />
      <div className={cn("flex min-h-svh min-w-0 flex-1 flex-col transition-[padding] duration-200", open && !expanded && "lg:pr-[360px]")}>
        {/* O header fica fora do <main> para ser o landmark banner; SidebarInset é o único <main>. */}
        <AppHeader />
        <SidebarInset id="conteudo" tabIndex={-1} className="min-w-0 bg-muted/70 p-6 pb-8 outline-none">
          <Outlet />
        </SidebarInset>
      </div>
      <AskPanel company={header.company} period={header.period} />
      <CommandMenu />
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
