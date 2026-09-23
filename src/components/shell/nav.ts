import {
  BarChart3,
  Contact,
  GraduationCap,
  Handshake,
  Home,
  Settings,
  ShoppingBag,
  Waypoints,
  Workflow,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  title: string
  to: string
  /** Área que ainda não existe no produto: a página diz o que vem e o que usar hoje (PD-044). */
  soon?: boolean
  /** Rotas fora do menu que pertencem a este item (acendem ele na sidebar). */
  also?: string[]
}
/** Item raiz com ícone; `children` = submenu do print (abre e fecha). */
export type NavEntry = NavItem & { icon: LucideIcon; children?: undefined } | { id: string; title: string; icon: LucideIcon; children: NavItem[] }

// Menu consolidado do PRD, igual ao print do usuário (PD-044 · information-architecture.md › Navegação):
// menu e submenu como lá, na mesma ordem e com os mesmos nomes. Rótulos em pt-BR (PD-023) — "Dashboards"
// e "Marketing OS" ficam como no print; as rotas seguem em inglês por serem identificador técnico.
// Fora do menu: Desempenho (um dos Dashboards) e Achados (o "alertas e oportunidades" do Início).
export const nav: NavEntry[] = [
  { title: "Início", to: "/", icon: Home, also: ["/intelligence"] },
  {
    id: "inteligencia",
    title: "Inteligência",
    icon: BarChart3,
    children: [
      { title: "Dashboards", to: "/dashboards", also: ["/performance"] },
      { title: "Relatórios", to: "/reports" },
      { title: "Programação", to: "/routines" },
      { title: "Metas", to: "/goals" },
    ],
  },
  { title: "E-commerce", to: "/commerce", icon: ShoppingBag },
  { title: "CRM", to: "/crm", icon: Contact, soon: true },
  { title: "Marketing OS", to: "/agents", icon: Waypoints },
  { title: "Formações", to: "/learn", icon: GraduationCap },
  {
    id: "processos",
    title: "Processos",
    icon: Workflow,
    children: [
      { title: "Ferramentas", to: "/tools", soon: true },
      { title: "Playbooks", to: "/playbooks" },
    ],
  },
  { title: "Serviços", to: "/services", icon: Handshake, soon: true },
  {
    id: "administracao",
    title: "Administração",
    icon: Settings,
    children: [
      { title: "Integrações", to: "/integrations" },
      { title: "Configurações", to: "/settings", also: ["/onboarding"] },
    ],
  },
]

/** O item (ou subitem) é o lugar onde a pessoa está: a rota dele ou uma das que pertencem a ele. */
export function isNavActive(pathname: string, item: NavItem): boolean {
  const match = (to: string) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`))
  return match(item.to) || (item.also ?? []).some(match)
}

/** Destinos do menu em ordem, com o grupo de cada subitem (paleta Ctrl/Cmd+K). */
export type NavDestination = NavItem & { icon: LucideIcon; group?: string }
export const navDestinations: NavDestination[] = nav.flatMap((e): NavDestination[] =>
  e.children ? e.children.map((c) => ({ ...c, icon: e.icon, group: e.title })) : [{ title: e.title, to: e.to, soon: e.soon, also: e.also, icon: e.icon }]
)
