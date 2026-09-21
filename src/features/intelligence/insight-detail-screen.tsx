import { ArrowRight, ChevronRight, FilePlus2, Search, Sparkles, Undo2, Waypoints } from "lucide-react"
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
import { agentQuery, type AgentId } from "@/mocks/agents"
import { campaigns } from "@/mocks/performance"
import { TYPE_LABEL, findItem, type ItemStatus } from "@/mocks/intelligence"

const STATUS_LABEL: Record<ItemStatus, string> = { open: "Aberto", seen: "Visto", snoozed: "Adiado 7d", resolved: "Resolvido" }

// 04.1 Insight Detail (screen-contracts.md › 04.1 · PD-004 · PD-008 · PD-016).
// Camadas separadas: DETECÇÃO (regra) → EVIDÊNCIA (DADO · INTERPRETAÇÃO · HIPÓTESE) → RECOMENDAÇÃO (IA) → ações → histórico.
export function InsightDetailScreen() {
  const { insightId } = useParams()
  const item = findItem(insightId)
  const navigate = useNavigate()
  const { setOpen: openAsk } = useAskContext()
  // A triagem é a mesma do Feed (contrato 04 · saída "fila triada"): mudar aqui muda lá e na Home.
  const { statusOf, setStatus: setTriage, recordsOf, addRecord, lastChange, undoLast, clearLastChange } = useTriage()
  const status: ItemStatus = item ? statusOf(item.id) : "open"
  const [preview, setPreview] = useState(false)

  useAskScreenContext("Inteligência", item ? [`Achado: ${item.title}`, `Entidade: ${item.entity.name} · ${item.source}`, `Detecção: ${item.detection.metric} ${item.detection.current} vs ${item.detection.reference}`, `Evidência: ${item.evidence.dado}`] : ["Achado: não encontrado"])

  if (!item) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Achado não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Nenhum item com id <span className="font-mono">{insightId}</span>. <Link to="/intelligence" className="font-medium underline">Voltar ao Feed</Link>
        </p>
      </div>
    )
  }

  const history = [...recordsOf(item.id), ...item.history]
  const record = (text: string, next?: ItemStatus) => {
    addRecord(item.id, text)
    if (next) setTriage(item, next)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/intelligence" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">Inteligência</Link>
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
              {item.entity.to ? <Link to={item.entity.to} className="rounded-sm text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{item.entity.name}</Link> : <span className="text-foreground">{item.entity.name}</span>}
              <span aria-hidden> · </span>{item.source}<span aria-hidden> · </span>desde {item.detectedAt} ({item.since})
            </p>
          </div>
        </div>
      </header>

      {/* Mudar status ou registrar decisão é reversível e anunciado — mesma regra do Feed. */}
      <p aria-live="polite" className="sr-only">
        {lastChange && lastChange.id === item.id ? `${lastChange.title}: ${STATUS_LABEL[lastChange.to].toLowerCase()}.` : ""}
      </p>
      {lastChange && lastChange.id === item.id && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 px-4 py-2 text-sm">
          <span className="min-w-0 text-muted-foreground">
            Status agora: <span className="font-medium text-foreground">{STATUS_LABEL[lastChange.to]}</span>
          </span>
          <span className="flex items-center gap-1">
            <Button variant="ghost" size="xs" onClick={undoLast}>
              <Undo2 data-icon="inline-start" />
              desfazer
            </Button>
            <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={clearLastChange} aria-label="Dispensar aviso">
              ok
            </Button>
          </span>
        </div>
      )}

      <Separator />

      <DetectionBlock item={item} />

      <Separator />

      <section aria-labelledby="evidence" className="flex flex-col gap-2">
        <h2 id="evidence" className="font-sans text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          Evidência <span className="normal-case tracking-normal">· dado medido · interpretação e hipótese por IA</span>
        </h2>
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
        <h2 id="recommendation" className="font-sans text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          Recomendação <span className="normal-case tracking-normal">· IA, apoiada na evidência acima</span>
        </h2>
        {item.recommendation ? (
          <>
            <p className="max-w-[70ch] text-sm font-medium">{item.recommendation.text}</p>
            <p className="text-xs text-muted-foreground">evidência: {item.recommendation.basis}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Sem recomendação: item informativo.</p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Ações sobre o insight">
          <Button size="sm" onClick={() => navigate(item.actions.investigateTo)}>
            <Search data-icon="inline-start" />
            Investigar
          </Button>
          <Button variant="outline" size="sm" onClick={() => openAsk(true)}>
            <Sparkles data-icon="inline-start" />
            Perguntar à IA
          </Button>
          {item.actions.agent && (
            <Button variant="outline" size="sm" onClick={() => { const id = item.entity.to?.split("/").pop() ?? ""; const q = agentQuery(item.actions.agent!.capability as AgentId, item.entity.kind === "product" ? { product: { id } } : { campaign: campaigns.find((c) => c.id === id) }); navigate(`/agents/${item.actions.agent!.capability}${q ? `?${q}` : ""}`) }}>
              <Waypoints data-icon="inline-start" />
              {item.actions.agent.label}
            </Button>
          )}
          {item.actions.adjust && (
            <Button variant="outline" size="sm" onClick={() => setPreview(true)}>
              {item.actions.adjust.label} (preview)
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-3" aria-label="Triagem do item">
          <span className="text-xs text-muted-foreground">Triagem</span>
          <Button variant="ghost" size="sm" onClick={() => record("Ignorado", "seen")} disabled={status === "resolved"}>Ignorar</Button>
          <Button variant="ghost" size="sm" onClick={() => record("Snooze por 7 dias", "snoozed")} disabled={status === "snoozed" || status === "resolved"}>Snooze 7d</Button>
          <Button variant="ghost" size="sm" onClick={() => record("Resolvido manualmente", "resolved")} disabled={status === "resolved"}>Resolver</Button>
          <Button variant="ghost" size="sm" onClick={() => navigate("/goals")}>Ajustar meta ou regra</Button>
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={() => navigate("/reports")}>
            <FilePlus2 data-icon="inline-start" />
            + Relatório
          </Button>
        </div>
      </section>

      <section aria-labelledby="history" className="flex flex-col gap-2">
        <h2 id="history" className="font-sans text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Histórico</h2>
        <ol className="flex flex-col gap-1 text-sm" data-slot="history">
          {history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="flex gap-3">
              <span className="w-14 shrink-0 text-muted-foreground tabular-nums">{h.at}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
        <Link to="/intelligence" className="-mx-2 inline-flex min-h-8 items-center gap-1 self-start rounded-md px-2 text-xs font-medium outline-none hover:bg-muted hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Voltar ao Feed
          <ArrowRight aria-hidden className="size-3" />
        </Link>
      </section>

      {item.actions.adjust && (
        <ActionPreview
          adjust={item.actions.adjust}
          source={item.source}
          open={preview}
          onOpenChange={setPreview}
          onConfirm={(p) => record(`${item.actions.adjust!.label}: ${item.actions.adjust!.current} → ${p} · decisão registrada, sem execução no ${item.source}`, "seen")}
        />
      )}
    </div>
  )
}
