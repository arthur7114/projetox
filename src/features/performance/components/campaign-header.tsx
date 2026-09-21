import { ChevronRight } from "lucide-react"
import { Link } from "react-router"

import { Badge } from "@/components/ui/badge"
import { fmt } from "@/lib/format"
import type { Campaign } from "@/mocks/performance"
import { period } from "@/mocks/performance"

// Cabeçalho da campanha: breadcrumb → nome → plataforma · status → objetivo · budget · landing. Só status vira badge.
export function CampaignHeader({ campaign }: { campaign: Campaign }) {
  const paused = campaign.status !== "Ativa"
  return (
    <header className="flex flex-col gap-2">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link to="/performance" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">Desempenho</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span aria-current="page" className="text-foreground">{campaign.name}</span>
      </nav>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{campaign.name}</h1>
          <Badge variant={campaign.status === "Ativa" ? "outline" : "secondary"} className="font-normal">
            {campaign.status}
            {campaign.statusSince && <span className="text-muted-foreground"> · desde {campaign.statusSince}</span>}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground">{campaign.platform}</span>
          <span aria-hidden> · </span>
          {campaign.objective}
          <span aria-hidden> · </span>
          Orçamento {fmt.brl(campaign.dailyBudget)}/dia
          {campaign.landing && (
            <>
              <span aria-hidden> · </span>
              <span className="font-mono text-[13px]">{campaign.landing}</span>
            </>
          )}
          <span aria-hidden> · </span>
          dados até {period.dataUntil}
          {paused && campaign.statusSince && (
            <>
              <span aria-hidden> · </span>
              <span>série inclui o período antes da pausa</span>
            </>
          )}
        </p>
      </div>
    </header>
  )
}
