import { ChevronDown, FilePlus2, Sparkles, Waypoints } from "lucide-react"
import { useNavigate } from "react-router"

import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { reportLink } from "@/lib/report-link"
import { period } from "@/mocks/seed"
import { agentQuery, agents } from "@/mocks/agents"
import { activeCompany } from "@/mocks/companies"
import type { Campaign } from "@/mocks/performance"

// Ações contextuais da campanha: Ask AI · Agent (Creative · Landing) · Report · More (ações assistidas, ainda indisponíveis).
export function CampaignActions({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate()
  const { setOpen } = useAskContext()
  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações da campanha">
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Sparkles data-icon="inline-start" />
        Perguntar à IA sobre esta campanha
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
          <Waypoints data-icon="inline-start" />
          Agente
          <ChevronDown data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {/* Um vocabulário só: o nome curto vem do mesmo seed que o Hub lista. */}
          {/* Sem loja, Texto também parte da campanha (a oferta dela): PD-040. */}
          {agents
            .filter((a) => a.id === "creative" || a.id === "landing" || (!activeCompany.hasStore && a.id === "content"))
            .map((a) => (
              <DropdownMenuItem key={a.id} onClick={() => navigate(`/agents/${a.id}${agentQuery(a.id, { campaign }) ? `?${agentQuery(a.id, { campaign })}` : ""}`)}>
                {a.shortName}
              </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="sm" onClick={() => navigate(reportLink({ name: `${campaign.name} · ${period.label}`, scope: "Mídia · mensal", sections: ["Resumo executivo", "KPIs vs meta", "Campanhas", "Precisa de ação", "Próximas ações"], entity: { kind: "campaign", id: campaign.id } }))}>
        <FilePlus2 data-icon="inline-start" />
        Relatório
      </Button>
      {/* O "⋯" só tinha dois itens desabilitados: um menu morto (critique geral · 2026-09-22).
          Enquanto as ações conectadas não existem, a informação vira uma linha de texto. */}
      <span className="text-xs text-muted-foreground">Ajustar orçamento e pausar chegam com as ações conectadas.</span>
    </div>
  )
}
