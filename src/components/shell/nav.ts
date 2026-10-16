import {
  BarChart3,
  FolderOpen,
  GraduationCap,
  Handshake,
  Home,
  Radar,
  ScanSearch,
  Settings,
  Waypoints,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  title: string
  to: string
  /** Área que ainda não existe no produto: a página diz o que vem e o que usar hoje (PD-044). */
  soon?: boolean
  /** Área em Beta com dados de exemplo (PD-087, exceção): o menu e a paleta dizem "beta". */
  beta?: boolean
  /** Rotas fora do menu que pertencem a este item (acendem ele na sidebar). */
  also?: string[]
}
/** Item raiz com ícone; `children` = submenu do print (abre e fecha). */
export type NavEntry = NavItem & { icon: LucideIcon; children?: undefined } | { id: string; title: string; icon: LucideIcon; children: NavItem[] }

// Menu da revisão de 24/09 (PD-065 · information-architecture.md › Navegação), que substitui o print da PD-044:
// item, submenu, ordem e nome só mudam com decisão. Rótulos em pt-BR (PD-023) — "Dashboards" e "Marketing OS"
// ficam como no print; as rotas seguem em inglês por serem identificador técnico.
// Fora do menu: Desempenho e E-commerce (dashboards), o Dashboard montado (/dashboards/:id) e Achados (Início).
export const nav: NavEntry[] = [
  { title: "Início", to: "/", icon: Home, also: ["/intelligence"] },
  {
    id: "inteligencia",
    title: "Inteligência",
    icon: BarChart3,
    children: [
      { title: "Dashboards", to: "/dashboards", also: ["/performance", "/commerce"] },
      { title: "Relatórios", to: "/reports" },
      { title: "Metas", to: "/goals" },
    ],
  },
  { title: "Análise competitiva", to: "/competitors", icon: ScanSearch, beta: true },
  { title: "Monitor de GEO", to: "/geo", icon: Radar, beta: true },
  { title: "Marketing OS", to: "/agents", icon: Waypoints },
  { title: "Formações", to: "/learn", icon: GraduationCap },
  { title: "Processos", to: "/processes", icon: FolderOpen },
  { title: "Serviços", to: "/services", icon: Handshake },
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
  e.children ? e.children.map((c) => ({ ...c, icon: e.icon, group: e.title })) : [{ title: e.title, to: e.to, soon: e.soon, beta: e.beta, also: e.also, icon: e.icon }]
)
