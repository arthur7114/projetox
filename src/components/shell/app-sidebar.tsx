import { NavLink, useLocation } from "react-router"

import { BrandMark, BrandWordmark } from "@/components/shell/brand-mark"
import { primaryNav, secondaryNav, type NavItem } from "@/components/shell/nav"
import { users } from "@/mocks/misc"
import { company } from "@/mocks/seed"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

function isActivePath(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname.startsWith(to)
}

function NavMenu({ items, label }: { items: NavItem[]; label: string }) {
  const { pathname } = useLocation()
  return (
    // A lista de destinos precisa ser anunciada como navegação: não havia nenhum <nav> na página.
    <nav aria-label={label}>
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={item.to}>
          <SidebarMenuButton
            isActive={isActivePath(pathname, item.to)}
            tooltip={item.title}
            render={<NavLink to={item.to} end={item.to === "/"} />}
          >
            <item.icon />
            <span>{item.title}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
    </nav>
  )
}

const me = users[0]

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex h-8 items-center gap-2.5 px-1 text-sidebar-primary-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <BrandMark />
          <BrandWordmark className="truncate group-data-[collapsible=icon]:hidden" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <NavMenu items={primaryNav} label="Navegação principal" />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavMenu items={secondaryNav} label="Configurações" />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip={`${me.name} · ${me.role}`} className="group-data-[collapsible=icon]:p-0!" aria-label={`${me.name}, ${me.role}`}>
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-semibold text-sidebar-primary-foreground">
                {me.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-sm font-medium">{me.name}</span>
                <span className="truncate text-xs text-sidebar-foreground/70">{me.role} · {company.name}</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
