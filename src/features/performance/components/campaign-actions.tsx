import { ChevronDown, FilePlus2, MoreHorizontal, Sparkles, Waypoints } from "lucide-react"
import { useNavigate } from "react-router"

import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { agentQuery, agents } from "@/mocks/agents"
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
          {agents
            .filter((a) => a.id === "creative" || a.id === "landing")
            .map((a) => (
              <DropdownMenuItem key={a.id} onClick={() => navigate(`/agents/${a.id}${agentQuery(a.id, { campaign }) ? `?${agentQuery(a.id, { campaign })}` : ""}`)}>
                {a.shortName}
              </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="sm" onClick={() => navigate("/reports")}>
        <FilePlus2 data-icon="inline-start" />
        Relatório
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Mais ações" />}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Ações assistidas</DropdownMenuLabel>
            <DropdownMenuItem disabled>Ajustar orçamento</DropdownMenuItem>
            <DropdownMenuItem disabled>{campaign.status === "Pausada" ? "Retomar campanha" : "Pausar campanha"}</DropdownMenuItem>
            <p className="max-w-56 px-2 py-1.5 text-xs text-muted-foreground">Disponível quando as ações conectadas forem habilitadas.</p>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
