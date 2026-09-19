import { ChevronRight } from "lucide-react"
import { Link } from "react-router"

import { Badge } from "@/components/ui/badge"
import { fmt } from "@/lib/format"
import type { Campaign } from "@/mocks/performance"

// Cabeçalho da campanha: breadcrumb → nome → plataforma · status → objetivo · budget · landing. Só status vira badge.
export function CampaignHeader({ campaign }: { campaign: Campaign }) {
  return (
    <header className="flex flex-col gap-2">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link to="/performance" className="hover:text-foreground hover:underline">Performance</Link>
        <ChevronRight aria-hidden className="size-3" />
        <Link to="/performance" className="hover:text-foreground hover:underline">Campaigns</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span className="text-foreground">{campaign.name}</span>
      </nav>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{campaign.name}</h1>
          <Badge variant={campaign.status === "Active" ? "outline" : "secondary"} className="font-normal">
            {campaign.status}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground">{campaign.platform}</span>
          <span aria-hidden> · </span>
          {campaign.objective}
          <span aria-hidden> · </span>
          Budget {fmt.brl(campaign.dailyBudget)}/dia
          {campaign.landing && (
            <>
              <span aria-hidden> · </span>
              <span className="font-mono text-[13px]">{campaign.landing}</span>
            </>
          )}
        </p>
      </div>
    </header>
  )
}
