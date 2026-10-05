import { Check, ChevronDown, ChevronRight, FilePlus2, MoreHorizontal, NotebookPen, Search, SlidersHorizontal, Target, Waypoints } from "lucide-react"
import { useRef, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router"

import { FOLLOW_UP_DATE } from "@/app/triage-context"
import { useTriage } from "@/app/use-triage"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { Panel } from "@/components/domain/panel"
import { SourceGap } from "@/components/domain/source-gap"
import { StatusNote } from "@/components/domain/status-note"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ActionPreview, AgentProposalPreview, type AgentProposal } from "@/features/intelligence/components/action-preview"
import { DecisionDialog } from "@/features/intelligence/components/decision-dialog"
import { DetectionBlock } from "@/features/intelligence/components/detection-block"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { parseDaily } from "@/lib/adjust-impact"
import { agentQuery, type AgentId } from "@/mocks/agents"
import { campaigns } from "@/mocks/performance"
import { TYPE_LABEL, findItem, platformOf, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
import { reportLink } from "@/lib/report-link"
import { sourcesFromItem } from "@/lib/sources"
import { empresaReal } from "@/mocks/companies"
import { AchadoDaEmpresaReal } from "@/features/intelligence/achado-empresa-real"

const STATUS_LABEL: Record<ItemStatus, string> = { open: "Aberto", decided: "Decidido", seen: "Ignorado", snoozed: "Adiado", resolved: "Resolvido" }
/** Confirmação da triagem, em frase (a decisão ganha a data de verificação). */
const NOTE: Record<ItemStatus, string> = { open: "Achado reaberto.", decided: "Decisão registrada.", seen: "Achado ignorado.", snoozed: "Achado adiado por 7 dias.", resolved: "Achado resolvido." }
const NAVY_BTN = "border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"

/** Texto da decisão vinda da prévia: o que muda e onde a mudança é feita (o produto não executa · PD-031). */
function decisaoDoAjuste(adjust: NonNullable<IntelligenceItem["actions"]["adjust"]>, proposta: string, plataforma: string): string {
  if (adjust.kind === "pause") return `${adjust.label} em ${plataforma}`
  if (adjust.kind === "budget") {
    const de = parseDaily(adjust.current)
    const para = parseDaily(proposta)
    if (para !== null) {
      // O campo aceita "420" ou "R$ 420/dia": o registro sai sempre com a unidade.
      const valor = `R$\u00a0${para.toLocaleString("pt-BR")}/dia`
      if (de === null) return `Definir o orçamento de ${valor} em ${plataforma}`
      if (de === para) return `Manter o orçamento de ${adjust.current} em ${plataforma}`
      return `${para < de ? "Reduzir" : "Aumentar"} o orçamento de ${adjust.current} para ${valor} em ${plataforma}`
    }
  }
  return `${adjust.label} de ${adjust.current} para ${proposta} em ${plataforma}`
}

// 04.1 Insight Detail (screen-contracts.md › 04.1 · PD-004 · PD-008 · PD-016).
// Camadas separadas: DETECÇÃO (regra) → EVIDÊNCIA (DADO · INTERPRETAÇÃO · HIPÓTESE) → RECOMENDAÇÃO (IA) → ações → histórico.
function AchadoDeExemplo() {
  const { insightId } = useParams()
  const item = findItem(insightId)
  const navigate = useNavigate()
  const { setOpen: openAsk } = useAskContext()
  // A triagem é a mesma do Feed (contrato 04 · saída "fila triada"): mudar aqui muda lá e na Home.
  const { statusOf, setStatus: setTriage, recordsOf, addRecord, lastChange, undoLast, followUpOf, decide, decisionOf, recordProposal, undoProposal, proposalOf } = useTriage()
  const status: ItemStatus = item ? statusOf(item.id) : "open"
  const followUp = item ? followUpOf(item.id) : null
  const decision = item ? decisionOf(item.id) : null
  const mudou = !!lastChange && !!item && lastChange.id === item.id
  const navState = useLocation().state as { anexado?: string; previa?: boolean | AgentProposal } | null
  // Vindo da ação proposta por um agente (PD-058): a prévia já abre e mostra a proposta dele (quanto mover, de onde,
  // para onde); registrar continua sendo aqui. "Ajustar orçamento" do próprio achado abre a prévia do ajuste.
  const proposta = typeof navState?.previa === "object" ? navState.previa : null
  // Proposta já registrada (PD-062) não abre a prévia de novo nem volta à faixa "sem decisão": registrar é uma vez.
  const registrada = !!proposta?.id && !!proposalOf(proposta.id)
  const [preview, setPreview] = useState<"ajuste" | "agente" | null>(() => (proposta ? (registrada ? null : "agente") : navState?.previa && item?.actions.adjust ? "ajuste" : null))
  const [notaProposta, setNotaProposta] = useState(false)
  const [decidir, setDecidir] = useState(false)
  const revisarRef = useRef<HTMLButtonElement>(null)
  const primariaRef = useRef<HTMLButtonElement>(null)
  // Voltando de um agente chamado daqui: o resultado já está no histórico; o próximo passo é decidir.
  const anexado = navState?.anexado

  useAskScreenContext("Achados", item ? [`Achado: ${item.title}`, `Entidade: ${item.entity.name} · ${item.source}`, `Detecção: ${item.detection.metric} ${item.detection.current} vs ${item.detection.reference}`, `Evidência: ${item.evidence.dado}`] : ["Achado: não encontrado"], item ? { kind: "insight", id: item.id } : undefined)

  if (!item) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">Achado não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Este achado não existe mais. <Link to="/intelligence" className="font-medium underline">Voltar aos Achados</Link>
        </p>
      </div>
    )
  }

  const history = [...recordsOf(item.id), ...item.history]
  // Linha de meta sob o título: tipo e entidade, fonte e data. A fonte some quando é a própria entidade (conta Google Ads).
  const fonte = item.source.replace(" · ", " e ")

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
  const ajustar: Acao | null = item.actions.adjust ? { label: item.actions.adjust.label, Icon: SlidersHorizontal, onClick: () => setPreview("ajuste") } : null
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
      <header className="relative flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/intelligence" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">Achados</Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">{item.title}</span>
        </nav>
        <div className="flex items-start gap-3">
          <SeverityMark severity={item.severity} className="mt-1.5" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {/* Sem selos ao lado do título: o status está no "Status ▾" da recomendação e o tipo vai para a linha abaixo. */}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl font-semibold">{item.title}</h1>
              {item.occurrences30d > 1 && <span className="text-xs text-muted-foreground">{item.occurrences30d}ª vez em 30 dias</span>}
            </div>
            <p className="text-sm text-muted-foreground">
              {TYPE_LABEL[item.type]} em {item.entity.to ?<Link to={item.entity.to} className="rounded-sm text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{item.entity.name}</Link> : <span className="text-foreground">{item.entity.name}</span>}
              <span aria-hidden> · </span>
              {fonte === item.entity.name ? `desde ${item.detectedAt}` : `${fonte}, desde ${item.detectedAt}`}
            </p>
          </div>
        </div>
        {/* Mesma confirmação de Metas · Relatórios · Rotinas · Integrações (DESIGN.md › Status Note). A proposta do agente
            registrada não muda o status (PD-062), então a nota dela diz que o achado segue aberto. */}
        <StatusNote
          message={notaProposta ? "Decisão registrada no histórico. O achado segue aberto." : mudou ? (lastChange.to === "decided" && followUp ? `Decisão registrada. Verificar em ${followUp}.` : NOTE[lastChange.to]) : null}
          action={notaProposta && proposta?.id ? { label: "Desfazer", onClick: () => (undoProposal(proposta.id!), setNotaProposta(false)) } : mudou ? { label: "Desfazer", onClick: undoLast } : null}
          // Desfeito o registro, a faixa "sem decisão" volta e o foco vai para "Revisar a proposta".
          focusAfterAction={notaProposta ? revisarRef : undefined}
        />
      </header>

      {anexado && status === "open" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-2.5 text-sm shadow-sm ring-1 ring-foreground/5">
          <span className="font-medium">Resultado de {anexado} anexado ao histórico.</span>
          {item.recommendation && (
            <Button size="xs" variant="outline" onClick={() => setDecidir(true)}>
              Registrar decisão…
            </Button>
          )}
        </div>
      )}

      {/* Proposta de um agente ainda sem decisão (PD-058): fechar a prévia não a perde. Revisar reabre a prévia com os
          números do agente, e a conversa de onde ela veio fica a um clique. */}
      {proposta && preview !== "agente" && !registrada && status !== "decided" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-2.5 text-sm shadow-sm ring-1 ring-foreground/5" data-slot="agent-proposal-note">
          <span>
            <span className="font-medium">Proposta do {proposta.agente} sem decisão:</span> mover R$&nbsp;{Math.round(proposta.valor).toLocaleString("pt-BR")} de {proposta.de.plataforma} para {proposta.para.plataforma}.
          </span>
          <span className="flex flex-wrap items-center gap-2">
            <Button ref={revisarRef} size="xs" onClick={() => setPreview("agente")}>
              Revisar a proposta
            </Button>
            {proposta.conversa && proposta.agentId && (
              <Link to={`/agents/${proposta.agentId}?conversa=${proposta.conversa}`} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
                Voltar à conversa
              </Link>
            )}
          </span>
        </div>
      )}

      {/* Fonte fora do ar (PD-030): a detecção parou no último dado recebido. */}
      <SourceGap sources={sourcesFromItem(item.source)} />

      <DetectionBlock item={item} />

      {/* Uma atribuição de IA por bloco (PD-008 · PD-016): o DADO é medido, o resto é leitura da IA. */}
      <Panel title="Evidência" titleId="evidence" meta="interpretação e hipótese por IA">
        <div className="flex max-w-[75ch] flex-col gap-2">
          <EvidenceLine layer="dado" strong>{item.evidence.dado}</EvidenceLine>
          {item.evidence.interpretacao ? <EvidenceLine layer="interpretacao">{item.evidence.interpretacao}</EvidenceLine> : <div className="grid gap-x-3 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <span aria-hidden />
            <p className="text-sm text-muted-foreground">Sem dados para interpretar. Vale só a detecção.</p>
          </div>}
          {item.evidence.hipotese && <EvidenceLine layer="hipotese">{item.evidence.hipotese}</EvidenceLine>}
        </div>
      </Panel>

      <Card role="region" aria-labelledby="recommendation" className="gap-3 bg-brand-ocean text-white ring-0">
        <CardContent className="flex flex-col gap-3">
        <h2 id="recommendation" className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-white/70">
          Recomendação <span className="text-white/50">· IA, apoiada na evidência acima</span>
        </h2>
        {item.recommendation ? (
          <p className="max-w-[70ch] font-heading text-lg font-semibold tracking-tight">{item.recommendation.text}</p>
        ) : (
          <p className="text-sm text-white/70">Sem recomendação para este achado.</p>
        )}
        {/* Uma primária por achado (Decision log 04.1 · 2026-09-22): regra de custo → o ajuste; hipótese
            de saturação/página → o agente; sem nenhum dos dois → Investigar. O resto vai para "Mais". */}
        <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Ações sobre o achado">
          <Button ref={primariaRef} size="sm" className="bg-white text-brand-ocean hover:bg-white/90" onClick={primaria.onClick}>
            {primaria.label}
          </Button>
          <Button variant="outline" size="sm" className={NAVY_BTN} onClick={() => openAsk(true)}>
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
                <DropdownMenuItem onClick={() => navigate(reportLink({ name: `${item.title} em ${item.entity.name}`, scope: item.domain === "E-commerce" ? "E-commerce · semanal" : "Mídia · mensal", sections: ["Resumo executivo", "Precisa de ação", "Recomendações", "Próximas ações"], entity: item.entity.kind === "campaign" || item.entity.kind === "product" ? { kind: item.entity.kind, id: item.entity.to?.split("/").pop() ?? "" } : undefined }))}>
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
          "verificar em 26 set" não dizia o que contaria como sucesso. */}
      {status === "decided" && (
        <Panel title="Acompanhamento" titleId="follow-up" meta={`verificar em ${decision?.followUp ?? followUp ?? FOLLOW_UP_DATE}`} contentClassName="flex flex-col gap-3">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase sm:pt-0.5">Decisão</dt>
            <dd>{decision?.text ?? "Registrada no histórico abaixo."}</dd>
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase sm:pt-0.5">Critério</dt>
            <dd className="font-medium tabular-nums">{decision?.criterion}</dd>
          </dl>
          <p className="max-w-[75ch] text-xs text-muted-foreground">
            Em {decision?.followUp ?? FOLLOW_UP_DATE} a métrica é conferida de novo. Dentro do limite, o achado se resolve. Fora dele, volta para Precisa de ação.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => record("Resolvido manualmente", "resolved")}>
              <Check data-icon="inline-start" />
              Resolver agora
            </Button>
            <Button size="sm" variant="ghost" onClick={() => record("Reaberto: decisão revista", "open")}>
              Reabrir
            </Button>
          </div>
        </Panel>
      )}

      {/* O caminho de volta é o breadcrumb do topo: o "Voltar aos Achados" do fim repetia o mesmo link. */}
      <Panel flat title="Histórico" titleId="history">
        <ol className="flex flex-col gap-1 text-sm" data-slot="history">
          {history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="flex gap-3">
              <span className="w-14 shrink-0 text-muted-foreground tabular-nums">{h.at}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
      </Panel>

      {item.actions.adjust && (
        <ActionPreview
          adjust={item.actions.adjust}
          source={platformOf(item.source)}
          open={preview === "ajuste"}
          onOpenChange={(v) => setPreview(v ? "ajuste" : null)}
          // Decisão registrada não é "ignorado": vira `decided` e continua acompanhada até a verificação (PD-031).
          onConfirm={(p) => decide(item, decisaoDoAjuste(item.actions.adjust!, p, platformOf(item.source)))}
          // Aberta pela alternativa da conversa, sem gatilho na página, o foco caía no body: registrar o leva ao "Desfazer" da
          // nota; fechar, a "Ajustar orçamento" (a primária) ou, quando o ajuste está em "Mais", a esse menu (crítica 25/40 · P2).
          finalFocus={() => {
            requestAnimationFrame(() =>
              (document.querySelector<HTMLElement>('[data-slot="status-note"] button') ?? (primaria === ajustar ? primariaRef.current : document.querySelector<HTMLElement>('[aria-label="Mais ações"]')))?.focus()
            )
            return false
          }}
        />
      )}
      {proposta && (
        <AgentProposalPreview
          proposta={proposta}
          fechamento={item.actions.adjust?.model.month ? item.actions.adjust.model : undefined}
          open={preview === "agente"}
          onOpenChange={(v) => setPreview(v ? "agente" : null)}
          // Fechar sem registrar devolve o foco a "Revisar a proposta"; registrar, ao "Desfazer" da nota. Nunca ao body.
          finalFocus={() => {
            requestAnimationFrame(() => (revisarRef.current ?? document.querySelector<HTMLElement>('[data-slot="status-note"] button'))?.focus())
            return false
          }}
          // Registrar não encerra o achado (PD-062): mover verba não muda o total do mês, então a decisão entra no
          // histórico e o achado segue aberto. Uma vez por proposta, pelo id dela.
          onConfirm={(valor) => {
            const texto = `Decisão registrada: mover R$\u00a0${Math.round(valor).toLocaleString("pt-BR")} no mês de ${proposta.de.plataforma} para ${proposta.para.plataforma}, proposta do ${proposta.agente}. O total do mês não muda, e o achado segue aberto.`
            if (proposta.id) {
              recordProposal(item, proposta.id, texto)
              setNotaProposta(true)
            } else addRecord(item.id, texto)
          }}
        />
      )}
      {item.recommendation && <DecisionDialog item={item} followUp={FOLLOW_UP_DATE} open={decidir} onOpenChange={setDecidir} onConfirm={(t) => decide(item, t)} />}
    </div>
  )
}

/** Na empresa real (fase 3 · PD-083), a versão que lê a Meta Ads de verdade; nos exemplos, a de sempre. */
export function InsightDetailScreen() {
  return empresaReal ? <AchadoDaEmpresaReal empresa={empresaReal} /> : <AchadoDeExemplo />
}
