import {
  BarChart3,
  FileText,
  GraduationCap,
  Home,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  Waypoints,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { title: string; to: string; icon: LucideIcon }

// Ordem e nomes: information-architecture.md › Navegação. Rótulos em pt-BR (PD-023);
// as rotas seguem em inglês por serem identificador técnico, não interface.
export const primaryNav: NavItem[] = [
  { title: "Início", to: "/", icon: Home },
  { title: "Desempenho", to: "/performance", icon: BarChart3 },
  { title: "E-commerce", to: "/commerce", icon: ShoppingBag },
  { title: "Inteligência", to: "/intelligence", icon: Sparkles },
  { title: "Agentes", to: "/agents", icon: Waypoints },
  { title: "Metas", to: "/goals", icon: Target },
  { title: "Relatórios", to: "/reports", icon: FileText },
  { title: "Aprender", to: "/learn", icon: GraduationCap },
]

export const secondaryNav: NavItem[] = [
  { title: "Configurações", to: "/settings", icon: Settings },
]
