import { Megaphone, Search, ShoppingBag, TrendingUp, Users, type LucideIcon } from "lucide-react"

import type { Category } from "@/mocks/learn"

const ICON: Record<Category, LucideIcon> = {
  "Tráfego Pago": Megaphone,
  "Tráfego Orgânico": Search,
  Growth: TrendingUp,
  "E-commerce": ShoppingBag,
  "Gestão de CRM": Users,
}

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = ICON[category]
  return <Icon aria-hidden className={className} />
}
