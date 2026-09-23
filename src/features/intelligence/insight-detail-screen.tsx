import { Check, ChevronDown, ChevronRight, FilePlus2, MoreHorizontal, NotebookPen, RotateCcw, Search, SlidersHorizontal, Sparkles, Target, Waypoints } from "lucide-react"
import { useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router"

import { FOLLOW_UP_DATE } from "@/app/triage-context"
import { useTriage } from "@/app/use-triage"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { Panel } from "@/components/domain/panel"
import { SourceGap } from "@/components/domain/source-gap"
import { StatusNote } from "@/components/domain/status-note"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ActionPreview } from "@/features/intelligence/components/action-preview"
import { DecisionDialog } from "@/features/intelligence/components/decision-dialog"
import { DetectionBlock } from "@/features/intelligence/components/detection-block"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { agentQuery, type AgentId } from "@/mocks/agents"
import { campaigns } from "@/mocks/performance"
import { TYPE_LABEL, findItem, platformOf, type ItemStatus } from "@/mocks/intelligence"
import { reportLink } from "@/lib/report-link"
import { sourcesFromItem } from "@/lib/sources"

const STATUS_LABEL: Record<ItemStatus, string> = { open: "Aberto", decided: "Decidido", seen: "Ignorado", snoozed: "Adiado 7d", resolved: "Resolvido" }
const NAVY_BTN = "border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"

// 04.1 Insight Detail (screen-contracts.md › 04.1 · PD-004 · PD-008 · PD-016).
// Camadas separadas: DETECÇÃO (regra) → EVIDÊNCIA (DADO · INTERPRETAÇÃO · HIPÓTESE) → RECOMENDAÇÃO (IA) → ações → histórico.
export function InsightDetailScreen() {
  const { insightId } = useParams()
  const item = findItem(insightId)
  const navigate = useNavigate()
  const { setOpen: openAsk } = useAskContext()
  // A triagem é a mesma do Feed (contrato 04 · saída "fila triada"): mudar aqui muda lá e na Home.
  const { statusOf, setStatus: setTriage, recordsOf, addRecord, lastChange, undoLast, followUpOf, decide, decisionOf } = useTriage()
  const status: ItemStatus = item ? statusOf(item.id) : "open"
  const followUp = item ? followUpOf(item.id) : null
  const decision = item ? decisionOf(item.id) : null
  const mudou = !!lastChange && !!item && lastChange.id === item.id
  const navState = useLocation().state as { anexado?: string; previa?: boolean } | null
  // Vindo da ação proposta por um agente (PD-046): a prévia já abre; aplicar continua sendo aqui.
  const [preview, setPreview] = useState(() => !!navState?.previa && !!item?.actions.adjust)
  const [decidir, setDecidir] = useState(false)
  // Voltando de um agente chamado daqui: o resultado já está no histórico; o próximo passo é decidir.
  const anexado = navState?.anexado

  useAskScreenContext("Achados", item ? [`Achado: ${item.title}`, `Entidade: ${item.entity.name} · ${item.source}`, `Detecção: ${item.detection.metric} ${item.detection.current} vs ${item.detection.reference}`, `Evidência: ${item.evidence.dado}`] : ["Achado: não encontrado"], item ? { kind: "insight", id: item.id } : undefined)

  if (!item) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Achado não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Nenhum item com id <span className="font-mono">{insightId}</span>. <Link to="/intelligence" className="font-medium underline">Voltar aos Achados</Link>
        </p>
      </div>
    )
  }

  const history = [...recordsOf(item.id), ...item.history]

  // Ações possíveis deste achado, na ordem em que a evidência as sustenta.
  const abrirAgente = () => {
    const id = item.entity.to?.split("/").pop() ?? ""
    const q = agentQuery(item.actions.agent!.capability as AgentId, item.entity.kind === "product" ? { product: { id } } : { campaign: campaigns.find((c) => c.id === id) })
    // O agente leva a origem: sabe de qual achado veio e devolve o resultado ao histórico dele.
    const query = [q, `achado=${item.id}`].filter(Boolean).join("&")
    navigate(`/agents/${item.actions.agent!.capability}?${query}`)
  }
  type Acao = { label: string; Icon: typeof Search; onClick: () => void }
  const investigar: Acao = { label: "Investigar", Icon: Search, onClick: () => navigate(item.actions.investigateTo) }
  const ajustar: Acao | null = item.actions.adjust ? { label: item.actions.adjust.label, Icon: SlidersHorizontal, onClick: () => setPreview(true) } : null
  const agente: Acao | null = item.actions.agent ? { label: item.actions.agent.label, Icon: Waypoints, onClick: abrirAgente } : null
  const regraDeCusto = ["G2", "D2", "B1"].includes(item.detection.ruleId)
  const primaria: Acao = (regraDeCusto && ajustar) || agente || ajustar || investigar
  const outras: Acao[] = [investigar, ajustar, agente].filter((a): a is Acao => !!a && a !== primaria)
  const record = (text: string, next?: ItemStatus) => {
    addRecord(item.id, text)
    if (next) setTriage(item, next)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/intelligence" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">Achados</Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">{item.title}</span>
        </nav>
        <div className="flex items-start gap-3">
          <SeverityMark severity={item.severity} className="mt-1.5" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-heading text-3xl font-semibold tracking-tight">{item.title}</h1>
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

      {/* Mesma confirmação de Metas · Relatórios · Rotinas · Integrações (DESIGN.md › Status Note). */}
      <StatusNote inline message={mudou ? `${STATUS_LABEL[lastChange.to]}${lastChange.to === "decided" && followUp ? ` · acompanhar até ${followUp}` : ""}` : null} action={mudou ? { label: "Desfazer", onClick: undoLast } : null} />

      {anexado && status === "open" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-2.5 text-sm shadow-sm ring-1 ring-foreground/5">
          <span>
            <span className="font-medium">Resultado de {anexado} anexado ao histórico.</span>{" "}
            <span className="text-muted-foreground">Quando souber o que vai fazer, registre a decisão.</span>
          </span>
          {item.recommendation && (
            <Button size="xs" variant="outline" onClick={() => setDecidir(true)}>
              <NotebookPen data-icon="inline-start" />
              Registrar decisão…
            </Button>
          )}
        </div>
      )}

      {/* Fonte fora do ar (PD-030): a detecção parou no último dado recebido. */}
      <SourceGap sources={sourcesFromItem(item.source)} />

      <DetectionBlock item={item} />

      <Panel title="Evidência" titleId="evidence" meta="dado medido · interpretação e hipótese por IA">
        <div className="flex max-w-[75ch] flex-col gap-2">
          <EvidenceLine layer="dado" strong>{item.evidence.dado}</EvidenceLine>
          {item.evidence.interpretacao ? <EvidenceLine layer="interpretacao">{item.evidence.interpretacao}</EvidenceLine> : <div className="grid gap-x-3 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <span aria-hidden />
            <p className="text-sm text-muted-foreground">Dados insuficientes para interpretação — só a detecção é confiável por enquanto.</p>
          </div>}
          {item.evidence.hipotese && <EvidenceLine layer="hipotese">{item.evidence.hipotese}</EvidenceLine>}
        </div>
      </Panel>

      <Card role="region" aria-labelledby="recommendation" className="gap-3 bg-brand-navy text-white ring-0">
        <CardContent className="flex flex-col gap-3">
        <h2 id="recommendation" className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-white/70">
          <Sparkles aria-hidden className="size-4 text-brand-aqua" />
          Recomendação <span className="text-white/50">· IA, apoiada na evidência acima</span>
        </h2>
        {item.recommendation ? (
          <>
            <p className="max-w-[70ch] font-heading text-lg font-semibold tracking-tight">{item.recommendation.text}</p>
            <p className="text-xs text-white/60">evidência: {item.recommendation.basis}</p>
          </>
        ) : (
          <p className="text-sm text-white/70">Sem recomendação: item informativo.</p>
        )}
        {/* Uma primária por achado (Decision log 04.1 · 2026-09-22): regra de custo → o ajuste; hipótese
            de saturação/página → o agente; sem nenhum dos dois → Investigar. O resto vai para "Mais". */}
        <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Ações sobre o achado">
          <Button size="sm" className="bg-white text-brand-navy hover:bg-white/90" onClick={primaria.onClick}>
            <primaria.Icon data-icon="inline-start" />
            {primaria.label}
          </Button>
          <Button variant="outline" size="sm" className={NAVY_BTN} onClick={() => openAsk(true)}>
            <Sparkles data-icon="inline-start" />
            Perguntar à IA
          </Button>
          {outras.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="sm" className={NAVY_BTN} aria-label="Mais ações" />}>
                <MoreHorizontal data-icon="inline-start" />
                Mais
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {outras.map((a) => (
                  <DropdownMenuItem key={a.label} onClick={a.onClick}>
                    <a.Icon />
                    {a.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/goals")}>
                  <Target />
                  Ajustar meta ou regra
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(reportLink({ name: `${item.title} · ${item.entity.name}`, scope: item.domain === "E-commerce" ? "E-commerce · semanal" : "Mídia · mensal", sections: ["Resumo executivo", "Precisa de ação", "Recomendações", "Próximas ações"], entity: item.entity.kind === "campaign" || item.entity.kind === "product" ? { kind: item.entity.kind, id: item.entity.to?.split("/").pop() ?? "" } : undefined }))}>
                  <FilePlus2 />
                  Incluir em relatório
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="ml-auto text-white/80 hover:bg-white/10 hover:text-white" />}>
              Status: {STATUS_LABEL[status]}
              <ChevronDown data-icon="inline-end" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {item.recommendation && status !== "decided" && status !== "resolved" && (
                <>
                  <DropdownMenuItem onClick={() => setDecidir(true)}>
                    <NotebookPen />
                    Registrar decisão…
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => record("Ignorado", "seen")} disabled={status === "resolved"}>Ignorar</DropdownMenuItem>
              <DropdownMenuItem onClick={() => record("Adiado por 7 dias", "snoozed")} disabled={status === "snoozed" || status === "resolved"}>Adiar 7 dias</DropdownMenuItem>
              <DropdownMenuItem onClick={() => record("Resolvido manualmente", "resolved")} disabled={status === "resolved"}>Resolver</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        </CardContent>
      </Card>

      {/* Em acompanhamento (PD-031): a decisão, o critério e o que acontece na data. Sem isto,
          "verificar em 26 Set" não dizia o que contaria como sucesso. */}
      {status === "decided" && (
        <Panel title="Acompanhamento" titleId="follow-up" meta={`verificar em ${decision?.followUp ?? followUp ?? FOLLOW_UP_DATE}`} contentClassName="flex flex-col gap-3">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase sm:pt-0.5">Decisão</dt>
            <dd>{decision?.text ?? "Registrada no histórico abaixo."}</dd>
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase sm:pt-0.5">Critério</dt>
            <dd className="font-medium tabular-nums">{decision?.criterion}</dd>
          </dl>
          <p className="max-w-[75ch] text-xs text-muted-foreground">
            Em {decision?.followUp ?? FOLLOW_UP_DATE} a regra {item.detection.ruleId} relê a janela: dentro do limite, o achado se resolve sozinho; fora, volta para Precisa de ação. Nada foi alterado no {platformOf(item.source)}: a mudança, se houver, é feita lá.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => record("Resolvido manualmente", "resolved")}>
              <Check data-icon="inline-start" />
              Resolver agora
            </Button>
            <Button size="sm" variant="ghost" onClick={() => record("Reaberto: decisão revista", "open")}>
              <RotateCcw data-icon="inline-start" />
              Reabrir
            </Button>
          </div>
        </Panel>
      )}

      <Panel flat title="Histórico" titleId="history" contentClassName="flex flex-col gap-2">
        <ol className="flex flex-col gap-1 text-sm" data-slot="history">
          {history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="flex gap-3">
              <span className="w-14 shrink-0 text-muted-foreground tabular-nums">{h.at}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
        <Link to="/intelligence" className="-mx-2 inline-flex min-h-8 items-center gap-1 self-start rounded-md px-2 text-xs font-medium outline-none hover:bg-muted hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Voltar aos Achados
        </Link>
      </Panel>

      {item.actions.adjust && (
        <ActionPreview
          adjust={item.actions.adjust}
          source={platformOf(item.source)}
          open={preview}
          onOpenChange={setPreview}
          // Decisão registrada não é "ignorado": vira `decided` e continua acompanhada até a verificação (PD-031).
          onConfirm={(p) => decide(item, `${item.actions.adjust!.label}: ${item.actions.adjust!.current} → ${p}, sem execução no ${platformOf(item.source)}`)}
        />
      )}
      {item.recommendation && <DecisionDialog item={item} followUp={FOLLOW_UP_DATE} open={decidir} onOpenChange={setDecidir} onConfirm={(t) => decide(item, t)} />}
    </div>
  )
}
