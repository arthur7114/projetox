import { ChevronRight, LogOut, type LucideIcon } from "lucide-react"
import { useEffect } from "react"
import { NavLink, useLocation } from "react-router"

import { BrandSymbol, BrandWordmark } from "@/components/shell/brand-mark"
import { isNavActive, nav, type NavItem } from "@/components/shell/nav"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { useConta } from "@/app/use-conta"
import { PERFIL_LABEL } from "@/lib/conta/tipos"
import { usePersistentState } from "@/lib/persist"
import { activeCompany, empresaReal } from "@/mocks/companies"
import { currentUser } from "@/mocks/misc"

/** Área que ainda não existe (PD-044): o nome acessível do item também diz "em breve". */
function Soon() {
  return <span className="ml-auto shrink-0 text-[11px] font-normal text-sidebar-foreground/70">em breve</span>
}

/** Área em Beta com dados de exemplo (PD-087): o rótulo fica no lugar do "em breve". */
function Beta() {
  return <span className="ml-auto shrink-0 text-[11px] font-normal text-sidebar-foreground/70">beta</span>
}

function RootItem({ item, icon: Icon }: { item: NavItem; icon: LucideIcon }) {
  const { pathname } = useLocation()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={isNavActive(pathname, item)} tooltip={item.soon ? `${item.title} · em breve` : item.beta ? `${item.title} · beta` : item.title} render={<NavLink to={item.to} end={item.to === "/"} />}>
        <Icon />
        <span>{item.title}</span>
        {item.soon && <Soon />}
        {item.beta && <Beta />}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/**
 * Item com submenu (Inteligência · Processos · Administração), como no print: o pai no mesmo nível de
 * Início e os filhos recuados logo abaixo. O pai abre e fecha a lista; fechado, ele acende quando a pessoa
 * está num dos filhos. No rail de ícones a lista recuada não cabe: o pai abre um menu ao lado.
 */
function GroupItem({ title, icon: Icon, items, open, onOpenChange }: { title: string; icon: LucideIcon; items: NavItem[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { pathname } = useLocation()
  const { state, isMobile } = useSidebar()
  const ativo = items.some((c) => isNavActive(pathname, c))

  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton isActive={ativo} aria-label={title} />}>
            <Icon />
            <span>{title}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" sideOffset={8} className="w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{title}</DropdownMenuLabel>
              {items.map((c) => (
                <DropdownMenuItem key={c.to} render={<NavLink to={c.to} />}>
                  {c.title}
                  {c.soon && <span className="ml-auto text-xs text-muted-foreground">em breve</span>}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )
  }

  return (
    <Collapsible open={open} onOpenChange={onOpenChange} render={<SidebarMenuItem />}>
      <CollapsibleTrigger render={<SidebarMenuButton isActive={!open && ativo} className="[&[data-panel-open]>svg:last-child]:rotate-90" />}>
        <Icon />
        <span>{title}</span>
        <ChevronRight aria-hidden className="ml-auto transition-transform duration-200" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {items.map((c) => (
            <SidebarMenuSubItem key={c.to}>
              <SidebarMenuSubButton isActive={isNavActive(pathname, c)} render={<NavLink to={c.to} />}>
                <span>{c.title}</span>
                {c.soon && <Soon />}
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

// A mesma pessoa nas duas empresas, com o papel que tem na empresa ativa (PD-041).
const me = { ...currentUser, role: activeCompany.role }

/**
 * Cartão da pessoa no rodapé. Com login (PD-079), o nome e o perfil são os da conta e o cartão abre o menu com Sair;
 * numa empresa de exemplo o perfil é o do exemplo (PD-080). Sem banco, o cartão do protótipo, sem menu.
 */
function CartaoDaPessoa() {
  const conta = useConta()
  const dentro = conta.modo === "dentro" ? conta : null
  const nome = dentro?.eu?.pessoa?.nome || dentro?.usuario.email || me.name
  const perfil = empresaReal ? PERFIL_LABEL[empresaReal.perfil] : me.role
  const empresa = empresaReal?.nome ?? activeCompany.name
  const iniciais = nome.split(/[\s@.]+/).filter(Boolean).map((n) => n[0]?.toUpperCase()).slice(0, 2).join("")
  const conteudo = (
    <>
      <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-semibold text-sidebar-primary-foreground">
        {iniciais}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-sm font-medium">{nome}</span>
        <span className="truncate text-xs text-sidebar-foreground/70">{perfil} · {empresa}</span>
      </span>
    </>
  )
  if (!dentro) {
    return (
      <SidebarMenuButton size="lg" tooltip={`${nome} · ${perfil}`} className="group-data-[collapsible=icon]:p-0!" aria-label={`${nome}, ${perfil}`}>
        {conteudo}
      </SidebarMenuButton>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton size="lg" tooltip={`${nome} · ${perfil}`} className="group-data-[collapsible=icon]:p-0!" aria-label={`${nome}, ${perfil}. Menu da conta`} />}>{conteudo}</DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-[min(16rem,calc(100vw-1.5rem))]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-medium text-foreground">{nome}</span>
            <span className="truncate text-xs font-normal">{dentro.usuario.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void dentro.sair()}>
          <LogOut aria-hidden />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppSidebar() {
  const { pathname } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()
  // Submenus abertos, como no print; o que a pessoa fecha fica fechado (preferência dela, não da empresa).
  const [recolhidos, setRecolhidos] = usePersistentState<string[]>("menu:recolhidos", [], "pessoa")

  // No celular a sidebar é uma folha por cima da tela: escolher um destino fecha a folha.
  useEffect(() => {
    if (isMobile) setOpenMobile(false)
  }, [pathname, isMobile, setOpenMobile])

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        {/* Marca real (PD-045): aberta, o logotipo em negativo (ele já traz as barras); no rail, só o símbolo. */}
        <div className="flex h-8 items-center px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <BrandWordmark negative className="group-data-[collapsible=icon]:hidden" />
          <BrandSymbol tone="onNavy" className="hidden group-data-[collapsible=icon]:block" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {/* Menu consolidado do PRD (PD-044): um nível raiz e três submenus, na ordem do print. */}
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Navegação principal">
              <SidebarMenu>
                {nav.map((e) =>
                  e.children ? (
                    <GroupItem
                      key={e.id}
                      title={e.title}
                      icon={e.icon}
                      items={e.children}
                      open={!recolhidos.includes(e.id)}
                      onOpenChange={(v) => setRecolhidos((l) => (v ? l.filter((x) => x !== e.id) : [...l, e.id]))}
                    />
                  ) : (
                    <RootItem key={e.to} item={e} icon={e.icon} />
                  )
                )}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <CartaoDaPessoa />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
