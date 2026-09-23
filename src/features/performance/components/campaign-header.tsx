import { ChevronRight } from "lucide-react"
import { Link } from "react-router"

import { PeriodGap } from "@/components/domain/period-gap"
import { StatusBadge } from "@/components/domain/status-badge"
import { fmt } from "@/lib/format"
import type { Campaign } from "@/mocks/performance"

// Cabeçalho da campanha: breadcrumb → nome (+ estado, só na exceção) → plataforma · orçamento. O endereço da
// página de destino fica no painel de página de destino ou de produtos relacionados, e "dados até" no Desempenho.
export function CampaignHeader({ campaign }: { campaign: Campaign }) {
  // "Ativa" é o normal e não ganha selo (PD-046); pausada e em aprendizado dizem desde quando.
  const excecao = campaign.status !== "Ativa"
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
          {excecao && (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <StatusBadge status={campaign.status} />
              {campaign.statusSince && (
                <span>
                  desde {campaign.statusSince}
                  {campaign.status === "Pausada" && ". A série inclui o período antes da pausa."}
                </span>
              )}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground">{campaign.platform}</span> · Orçamento {fmt.brl(campaign.dailyBudget)}/dia
        </p>
      </div>
      {/* A tela mostra variação: período ou comparação sem dado avisam aqui (PD-033). */}
      <PeriodGap comparison />
    </header>
  )
}
