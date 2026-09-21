import { ArrowRight, Bot, ChevronRight, FilePlus2, Search, Sparkles } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { useTriage } from "@/app/use-triage"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ActionPreview } from "@/features/intelligence/components/action-preview"
import { DetectionBlock } from "@/features/intelligence/components/detection-block"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { TYPE_LABEL, findItem, type ItemStatus } from "@/mocks/intelligence"

const STATUS_LABEL: Record<ItemStatus, string> = { open: "Aberto", seen: "Visto", snoozed: "Snoozed 7d", resolved: "Resolvido" }

// 04.1 Insight Detail (screen-contracts.md › 04.1 · PD-004 · PD-008 · PD-016).
// Camadas separadas: DETECÇÃO (regra) → EVIDÊNCIA (DADO · INTERPRETAÇÃO · HIPÓTESE) → RECOMENDAÇÃO (IA) → ações → histórico.
export function InsightDetailScreen() {
  const { insightId } = useParams()
  const item = findItem(insightId)
  const navigate = useNavigate()
  const { setOpen: openAsk } = useAskContext()
  // A triagem é a mesma do Feed (contrato 04 · saída "fila triada"): mudar aqui muda lá e na Home.
  const { statusOf, setStatus: setTriage } = useTriage()
  const status: ItemStatus = item ? statusOf(item.id) : "open"
  const [history, setHistory] = useState(item?.history ?? [])
  const [preview, setPreview] = useState(false)

  useAskScreenContext("Intelligence", item ? [`Insight: ${item.title}`, `Entity: ${item.entity.name} · ${item.source}`, `Detecção: ${item.detection.metric} ${item.detection.current} vs ${item.detection.reference}`, `Evidência: ${item.evidence.dado}`] : ["Insight: não encontrado"])

  if (!item) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Insight não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Nenhum item com id <span className="font-mono">{insightId}</span>. <Link to="/intelligence" className="font-medium underline">Voltar ao Feed</Link>
        </p>
      </div>
    )
  }

  const record = (text: string, next?: ItemStatus) => {
    setHistory((h) => [{ at: "hoje", text }, ...h])
    if (next) setTriage(item, next)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/intelligence" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">Intelligence</Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">{item.title}</span>
        </nav>
        <div className="flex items-start gap-3">
          <SeverityMark severity={item.severity} className="mt-1.5" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
              <Badge variant="outline" className="font-normal">{TYPE_LABEL[item.type]}</Badge>
              <Badge variant={status === "open" ? "secondary" : "outline"} className="font-normal" data-slot="status">{STATUS_LABEL[status]}</Badge>
              {item.occurrences30d > 1 && <span className="text-xs text-muted-foreground">{item.occurrences30d}ª vez em 30d</span>}
            </div>
            <p className="text-sm text-muted-foreground">
              {item.entity.to ? <Link to={item.entity.to} className="text-foreground hover:underline">{item.entity.name}</Link> : <span className="text-foreground">{item.entity.name}</span>}
              <span aria-hidden> · </span>{item.source}<span aria-hidden> · </span>desde {item.detectedAt} ({item.since})
            </p>
          </div>
        </div>
      </header>

      <Separator />

      <DetectionBlock item={item} />

      <Separator />

      <section aria-labelledby="evidence" className="flex flex-col gap-2">
        <h2 id="evidence" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Evidência</h2>
        <div className="flex flex-col gap-2 max-w-[75ch]">
          <EvidenceLine layer="dado" strong>{item.evidence.dado}</EvidenceLine>
          {item.evidence.interpretacao ? <EvidenceLine layer="interpretacao">{item.evidence.interpretacao}</EvidenceLine> : <div className="grid gap-x-3 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <span aria-hidden />
            <p className="text-sm text-muted-foreground">Dados insuficientes para interpretação — só a detecção é confiável por enquanto.</p>
          </div>}
          {item.evidence.hipotese && <EvidenceLine layer="hipotese">{item.evidence.hipotese}</EvidenceLine>}
        </div>
      </section>

      <Separator />

      <section aria-labelledby="recommendation" className="flex flex-col gap-3 rounded-xl bg-muted/40 px-5 py-4">
        <h2 id="recommendation" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Recomendação · IA com evidência</h2>
        {item.recommendation ? (
          <>
            <p className="max-w-[70ch] text-sm font-medium">{item.recommendation.text}</p>
            <p className="text-xs text-muted-foreground">evidência: {item.recommendation.basis}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Sem recomendação: item informativo.</p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1" role="toolbar" aria-label="Ações do insight">
          <Button size="sm" onClick={() => navigate(item.actions.investigateTo)}>
            <Search data-icon="inline-start" />
            Investigar
          </Button>
          <Button variant="outline" size="sm" onClick={() => openAsk(true)}>
            <Sparkles data-icon="inline-start" />
            Ask AI
          </Button>
          {item.actions.agent && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/agents/${item.actions.agent!.capability}?${item.entity.kind === "product" ? "product" : "campaign"}=${item.entity.to?.split("/").pop() ?? ""}`)}>
              <Bot data-icon="inline-start" />
              {item.actions.agent.label}
            </Button>
          )}
          {item.actions.adjust && (
            <Button variant="outline" size="sm" onClick={() => setPreview(true)}>
              {item.actions.adjust.label} (preview)
            </Button>
          )}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
          <Button variant="ghost" size="sm" onClick={() => record("Ignorado", "seen")} disabled={status === "resolved"}>Ignorar</Button>
          <Button variant="ghost" size="sm" onClick={() => record("Snooze por 7 dias", "snoozed")} disabled={status === "snoozed" || status === "resolved"}>Snooze 7d</Button>
          <Button variant="ghost" size="sm" onClick={() => record("Resolvido manualmente", "resolved")} disabled={status === "resolved"}>Resolver</Button>
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={() => navigate("/reports")}>
            <FilePlus2 data-icon="inline-start" />
            Report
          </Button>
        </div>
      </section>

      <section aria-labelledby="history" className="flex flex-col gap-2">
        <h2 id="history" className="text-sm font-medium text-muted-foreground">Histórico</h2>
        <ol className="flex flex-col gap-1 text-sm" data-slot="history">
          {history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="flex gap-3">
              <span className="w-14 shrink-0 text-muted-foreground tabular-nums">{h.at}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
        <Link to="/intelligence" className="inline-flex items-center gap-1 text-xs font-medium hover:underline">
          Voltar ao Feed
          <ArrowRight aria-hidden className="size-3" />
        </Link>
      </section>

      {item.actions.adjust && (
        <ActionPreview adjust={item.actions.adjust} open={preview} onOpenChange={setPreview} onConfirm={(p) => record(`${item.actions.adjust!.label}: ${item.actions.adjust!.current} → ${p} (registrado, sem execução na plataforma)`)} />
      )}
    </div>
  )
}
