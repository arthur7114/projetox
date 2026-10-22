import { BarChart3, BookOpen, Bot, Home, Radar, ScanSearch, Settings, type LucideIcon } from "lucide-react"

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

// Menu do The Growth OS (PD-103 · information-architecture.md › Navegação), que substitui o da PD-065: Agentes (era
// Marketing OS) logo abaixo do Início, o grupo Mercado (Concorrentes e Tendências, era Análise competitiva) e
// Conhecimento (era Processos). Formações e Serviços saem do menu, da paleta e dos links, e as rotas levam ao Início.
// Item, submenu, ordem e nome só mudam com decisão; as rotas seguem em inglês por serem identificador técnico.
// Fora do menu: Desempenho e E-commerce (dashboards), o Dashboard montado (/dashboards/:id) e Achados (Início).
export const nav: NavEntry[] = [
  { title: "Início", to: "/", icon: Home, also: ["/intelligence"] },
  { title: "Agentes", to: "/agents", icon: Bot },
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
  {
    id: "mercado",
    title: "Mercado",
    icon: ScanSearch,
    children: [
      { title: "Concorrentes", to: "/competitors" },
      { title: "Tendências", to: "/trends" },
    ],
  },
  { title: "Monitor de GEO/AEO", to: "/geo", icon: Radar },
  { title: "Conhecimento", to: "/processes", icon: BookOpen },
  {
    id: "administracao",
    title: "Administração",
    icon: Settings,
    children: [
      { title: "Integrações", to: "/integrations" },
      // O que conta como resultado, as métricas e a taxonomia (PD-212).
      { title: "Dados da empresa", to: "/data" },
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
