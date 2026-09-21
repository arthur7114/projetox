import { Boxes, Coins, MousePointerClick, Package, Percent, Receipt, ShoppingBag, Target, Users, Wallet, type LucideIcon } from "lucide-react"
import { createElement } from "react"

// Um ícone por métrica, o mesmo no Início, nas faixas de KPI e nos detalhes. Lucide, traço único.
const ICON: Record<string, LucideIcon> = {
  revenue: ShoppingBag,
  orders: Package,
  units: Boxes,
  aov: Receipt,
  cvr: Percent,
  sessions: Users,
  spend: Wallet,
  conversions: MousePointerClick,
  cpl: Coins,
  roas: Target,
}

/** Ícone decorativo da métrica (`aria-hidden`): o rótulo ao lado é quem nomeia. */
export function MetricIcon({ id, className }: { id: string; className?: string }) {
  return createElement(ICON[id] ?? Target, { "aria-hidden": true, className })
}
