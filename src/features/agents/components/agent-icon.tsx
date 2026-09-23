import {
  BarChart3,
  CalendarDays,
  FileText,
  Filter,
  Handshake,
  ImageIcon,
  Layers,
  ListChecks,
  PenLine,
  Presentation,
  Route,
  ShoppingCart,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
  ClipboardList,
  FileBarChart,
  type LucideIcon,
} from "lucide-react"

import type { AgentIconKey } from "@/mocks/agent-catalog"
import { cn } from "@/lib/utils"

const ICONS: Record<AgentIconKey, LucideIcon> = {
  plan: ListChecks,
  chart: BarChart3,
  trend: TrendingUp,
  doc: FileText,
  tag: Tag,
  report: FileBarChart,
  deck: Presentation,
  image: ImageIcon,
  sparkles: Sparkles,
  route: Route,
  funnel: Filter,
  pen: PenLine,
  users: Users,
  cart: ShoppingCart,
  calendar: CalendarDays,
  brief: ClipboardList,
  layers: Layers,
  handshake: Handshake,
}

/** Ladrilho do agente (o mock do site): ícone de linha em quadrado cloud; selecionado vira navy. */
export function AgentIcon({ icon, active = false, className }: { icon: AgentIconKey; active?: boolean; className?: string }) {
  const Icon = ICONS[icon]
  return (
    <span aria-hidden className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-brand-navy text-white" : "bg-brand-cloud text-brand-navy", className)}>
      <Icon className="size-[18px]" strokeWidth={1.75} />
    </span>
  )
}
