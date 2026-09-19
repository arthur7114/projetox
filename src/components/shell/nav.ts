import {
  BarChart3,
  Bot,
  FileText,
  GraduationCap,
  Home,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { title: string; to: string; icon: LucideIcon }

// Ordem e nomes: information-architecture.md › Navegação (nomes não finais).
export const primaryNav: NavItem[] = [
  { title: "Home", to: "/", icon: Home },
  { title: "Performance", to: "/performance", icon: BarChart3 },
  { title: "Commerce", to: "/commerce", icon: ShoppingBag },
  { title: "Intelligence", to: "/intelligence", icon: Sparkles },
  { title: "Agents", to: "/agents", icon: Bot },
  { title: "Goals", to: "/goals", icon: Target },
  { title: "Reports", to: "/reports", icon: FileText },
  { title: "Learn", to: "/learn", icon: GraduationCap },
]

export const secondaryNav: NavItem[] = [
  { title: "Settings", to: "/settings", icon: Settings },
]
