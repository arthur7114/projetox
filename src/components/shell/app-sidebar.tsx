import { ChevronRight, LogOut, Settings2, type LucideIcon } from "lucide-react"
import { m } from "motion/react"
import { useEffect } from "react"
import { Link, NavLink, useLocation } from "react-router"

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
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { MOLA } from "@/components/movimento/tokens"
import { cn } from "@/lib/utils"

/**
 * Item da barra lateral (direção visual › 3.7 · PD-162): 32px, 14/400 em névoa, ícone a 70%; o hover clareia o oceano
 * sem competir com o ativo. O ativo (branco 500 sobre ocean-800) é desenhado pelo `IndicadorAtivo`, que desliza de um
 * item para o outro, e não pelo fundo do próprio botão.
 */
const ITEM = cn(
  "relative isolate hover:bg-white/[0.06] active:bg-white/[0.06] data-open:hover:bg-white/[0.06] data-active:bg-transparent data-active:hover:bg-transparent",
  "[&>svg]:opacity-70 hover:[&>svg]:opacity-100 data-active:[&>svg]:opacity-100",
)

/**
 * O fundo do item ativo (PD-163): um só para o menu inteiro (`layoutId`), que desliza do item de onde a pessoa saiu para
 * o de destino na mola de 0,25 s sem quique. Com movimento reduzido, troca no lugar.
 */
function IndicadorAtivo() {
  return <m.span aria-hidden layoutId="nav-ativo" transition={MOLA} className="absolute inset-0 -z-10 rounded-md bg-sidebar-accent" />
}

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
  const ativo = isNavActive(pathname, item)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={ativo} className={ITEM} tooltip={item.soon ? `${item.title} · em breve` : item.beta ? `${item.title} · beta` : item.title} render={<NavLink to={item.to} end={item.to === "/"} />}>
        {ativo && <IndicadorAtivo />}
        <Icon />
        <span>{item.title}</span>
        {item.soon && <Soon />}
        {item.beta && <Beta />}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/**
 * Item com submenu (Inteligência · Mercado · Administração), como no print: o pai no mesmo nível de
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
          <DropdownMenuTrigger render={<SidebarMenuButton isActive={ativo} className={ITEM} aria-label={title} />}>
            {ativo && <IndicadorAtivo />}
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
                  {c.beta && <span className="ml-auto text-xs text-muted-foreground">beta</span>}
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
      <CollapsibleTrigger render={<SidebarMenuButton isActive={!open && ativo} className={cn(ITEM, "[&[data-panel-open]>svg:last-child]:rotate-90")} />}>
        {!open && ativo && <IndicadorAtivo />}
        <Icon />
        <span>{title}</span>
        <ChevronRight aria-hidden className="ml-auto transition-transform duration-(--dur-3)" />
      </CollapsibleTrigger>
      {/* Abrir e recolher (PD-163): a altura acompanha o conteúdo em 240 ms; sem movimento pedido, troca no lugar. */}
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-(--dur-3) ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none">
        <SidebarMenuSub className="mr-0 gap-0.5 pr-0">
          {items.map((c) => {
            const sub = isNavActive(pathname, c)
            return (
              <SidebarMenuSubItem key={c.to}>
                <SidebarMenuSubButton isActive={sub} className={cn(ITEM, "h-8 data-active:font-medium")} render={<NavLink to={c.to} />}>
                  {sub && <IndicadorAtivo />}
                  <span>{c.title}</span>
                  {c.soon && <Soon />}
                  {c.beta && <Beta />}
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            )
          })}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

/**
 * Cartão da pessoa no rodapé (PD-079 · PD-087): o nome e o perfil na empresa aberta, e o menu com o espaço de trabalho
 * (o nome da conta lida por último, que muda na hora quando quem gerencia renomeia · PD-207) e Sair.
 */
function CartaoDaPessoa() {
  const conta = useConta()
  const dentro = conta.modo === "dentro" ? conta : null
  const espaco = dentro?.eu?.espacos.find((e) => e.id === empresaAberta?.espaco.id)?.nome ?? empresaAberta?.espaco.nome
  const nome = dentro?.eu?.pessoa?.nome || dentro?.usuario.email || ""
  const perfil = empresaAberta ? PERFIL_LABEL[empresaAberta.perfil] : "Sem empresa"
  const empresa = empresaAberta?.nome ?? "Configuração inicial"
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
        {espaco && (
          <>
            <DropdownMenuItem render={<Link to="/settings?secao=workspace" />}>
              <Settings2 aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{espaco}</span>
                <span className="text-xs text-muted-foreground">Espaço de trabalho</span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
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
