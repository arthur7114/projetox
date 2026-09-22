import {
  BarChart3,
  CalendarClock,
  FileText,
  GraduationCap,
  Home,
  Plug,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  Waypoints,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { title: string; to: string; icon: LucideIcon }
export type NavGroup = { label?: string; items: NavItem[] }

// Ordem e nomes: information-architecture.md › Navegação (PD-026 · PD-028). Rótulos em pt-BR
// (PD-023); as rotas seguem em inglês por serem identificador técnico, não interface.
// "Inteligência" é um grupo, não um destino: Achados · Metas · Relatórios · Rotinas.
export const navGroups: NavGroup[] = [
  {
    items: [
      { title: "Início", to: "/", icon: Home },
      { title: "Desempenho", to: "/performance", icon: BarChart3 },
      { title: "E-commerce", to: "/commerce", icon: ShoppingBag },
    ],
  },
  {
    label: "Inteligência",
    items: [
      { title: "Achados", to: "/intelligence", icon: Sparkles },
      { title: "Metas", to: "/goals", icon: Target },
      { title: "Relatórios", to: "/reports", icon: FileText },
      { title: "Rotinas", to: "/routines", icon: CalendarClock },
    ],
  },
  {
    items: [
      { title: "Agentes", to: "/agents", icon: Waypoints },
      { title: "Aprender", to: "/learn", icon: GraduationCap },
      { title: "Integrações", to: "/integrations", icon: Plug },
    ],
  },
]

/** Lista plana na ordem da sidebar (paleta Ctrl/Cmd+K). */
export const primaryNav: NavItem[] = navGroups.flatMap((g) => g.items)

export const secondaryNav: NavItem[] = [
  { title: "Configurações", to: "/settings", icon: Settings },
]
