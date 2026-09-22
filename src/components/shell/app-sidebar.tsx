import { NavLink, useLocation } from "react-router"

import { BrandMark, BrandWordmark } from "@/components/shell/brand-mark"
import { navGroups, secondaryNav, type NavItem } from "@/components/shell/nav"
import { activeCompany } from "@/mocks/companies"
import { currentUser } from "@/mocks/misc"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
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

// A mesma pessoa nas duas empresas, com o papel que tem na empresa ativa (PD-041).
const me = { ...currentUser, role: activeCompany.role }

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
        {/* Grupos da IA (PD-026): "Inteligência" é rótulo de grupo, não destino. Sem rótulo = nível raiz. */}
        {navGroups.map((g, i) => (
          <SidebarGroup key={g.label ?? i} className={i > 0 ? "pt-0" : undefined}>
            {/* Rótulo de camada (11px, caixa alta), não item: com o mesmo tamanho e recuo dos itens parecia clicável. */}
            {g.label && <SidebarGroupLabel className="text-[11px] tracking-wide text-sidebar-foreground/60 uppercase">{g.label}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <NavMenu items={g.items} label={g.label ?? (i === 0 ? "Navegação principal" : "Mais áreas")} />
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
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
                <span className="truncate text-xs text-sidebar-foreground/70">{me.role} · {activeCompany.name}</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
