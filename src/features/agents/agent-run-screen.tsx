import { ChevronRight, CornerUpLeft, Download, FilePlus2, Save } from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"

import { useCredits } from "@/app/use-credits"
import { useRuns } from "@/app/use-runs"
import { useTriage } from "@/app/use-triage"
import { CreditsNote } from "@/components/domain/credits-note"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { AnswerFeedback } from "@/features/ask-ai"
import { RUN_STEPS, findAgent, runAgent, type RunOutput } from "@/mocks/agents"
import type { Feedback } from "@/mocks/ask"
import { products } from "@/mocks/commerce"
import { CUSTO_AGENTE, creditos } from "@/mocks/credits"
import { findItem } from "@/mocks/intelligence"
import { assets, companyContext } from "@/mocks/misc"
import { campaigns } from "@/mocks/performance"
import { reportLink } from "@/lib/report-link"

/** Lista em prosa: "Meta Ads, Google Ads e WhatsApp". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
/** Seção do agente dentro da frase: "Pontos fortes" → "pontos fortes"; sigla ("CTA", "UTMs geradas") fica. */
const emFrase = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

// O contexto da company é o mesmo registro que Settings › Company Context mostra e edita: antes
// estes chips eram literais escritos à mão e contradiziam o registro (critique 06.1 · 2026-09-21).
const COMPANY_CHIPS = [companyContext.name, companyContext.segment, `Objetivo: ${companyContext.objectives[0]}`, `Canais: ${lista.format(companyContext.channels)}`]

// 06.1 Agent Run (screen-contracts.md › 06.1 · PD-016 · PD-018). Mock: output roteirizado após status operacional.
export function AgentRunScreen() {
  const { agentId } = useParams()
  const [params] = useSearchParams()
  // Remonta ao trocar de agente/entidade para reiniciar inputs e output.
  return <AgentRunInner key={`${agentId}-${params.toString()}`} />
}

function AgentRunInner() {
  const { agentId } = useParams()
  const [params] = useSearchParams()
  const agent = findAgent(agentId)
  const navigate = useNavigate()
  const { addRun, setRunFeedback, lastSaved, clearLastSaved } = useRuns()
  const { header } = useAskContext()
  const entityInput = agent?.inputs.find((i) => i.kind === "entity")
  const entityKey = entityInput?.key ?? ""
  const material = assets.find((a) => a.id === params.get("material"))
  // Chamado de um achado (PD-018): o agente sabe de onde veio e devolve o resultado ao histórico dele.
  // Antes o caminho achado → agente terminava no resultado, sem volta para decidir.
  const origem = findItem(params.get("achado") ?? undefined)
  const { addRecord } = useTriage()
  // Custo estimado antes de executar e saldo insuficiente (PRD § 22 · PD-057): gerar, gerar de novo e refinar custam o mesmo.
  const { saldo, podeGastar, gastar } = useCredits()
  const outputRef = useRef<HTMLHeadingElement>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  // O param só vale se for do tipo que esta capacidade pede. Antes, `?campaign=` num agente de
  // produto preenchia o Select com um valor fora da lista e gerava link para uma rota inexistente.
  const initialEntity = useMemo(() => {
    if (!entityInput) return ""
    if (entityInput.entity === "campaign") return campaigns.find((x) => x.id === params.get("campaign"))?.name ?? ""
    return products.find((x) => x.id === params.get("product"))?.name ?? ""
  }, [params, entityInput])
  const paramIgnored = useMemo(() => {
    if (!entityInput) return false
    const other = entityInput.entity === "campaign" ? params.get("product") : params.get("campaign")
    return !!other && !initialEntity
  }, [params, entityInput, initialEntity])

  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...(entityKey && initialEntity ? { [entityKey]: initialEntity } : {}),
    goal: (origem?.actions.agent?.goal && agent?.inputs.find((i) => i.key === "goal")?.options?.includes(origem.actions.agent.goal) ? origem.actions.agent.goal : undefined) ?? agent?.inputs.find((i) => i.kind === "select")?.options?.[0] ?? "",
    channel: agent?.inputs.find((i) => i.key === "channel")?.options?.[0] ?? "",
    convention: agent?.inputs.find((i) => i.key === "convention")?.options?.[0] ?? "",
  }))
  const [status, setStatus] = useState<string | null>(null)
  const [output, setOutput] = useState<RunOutput | null>(null)
  // Id da execução salva: a avaliação dada depois de salvar vai para ela (Q44 A).
  const [savedId, setSavedId] = useState<string | null>(null)
  const saved = savedId !== null
  const [feedback, setFeedback] = useState<Feedback | undefined>()
  const [refine, setRefine] = useState("")
  useAskScreenContext(
    "Marketing OS",
    agent
      ? [`Agente: ${agent.name}`, ...(values[entityKey] ? [`${entityInput?.entity === "campaign" ? "Campanha" : "Produto"}: ${values[entityKey]}`] : []), ...(values.goal ? [`Objetivo: ${values.goal}`] : []), ...(origem ? [`Origem: ${origem.title}`] : [])]
      : ["Agente: não encontrado"]
  )

  if (!agent)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Agente não encontrado</h1>
        <Link to="/agents" className="text-sm font-medium underline">
          Voltar ao Marketing OS
        </Link>
      </div>
    )

  const missingEntity = !!entityInput && !entityInput.optional && !values[entityKey]
  const custo = CUSTO_AGENTE[agent.id]
  const semSaldo = !podeGastar(custo)

  const run = (extra?: string) => {
    if (status) return
    // Sem saldo a execução não começa: o aviso ao lado do botão diz quanto custa e leva à compra.
    if (!gastar({ feature: "agentes", amount: custo, title: `${agent.name}${values[entityKey] ? ` · ${values[entityKey]}` : ""}` })) return
    const next = { ...values, refino: extra ?? "" }
    // Resultado novo é outra execução: começa sem gravação e sem avaliação.
    setSavedId(null)
    setFeedback(undefined)
    setOutput(null)
    let i = 0
    setStatus(RUN_STEPS[0])
    if (timer.current) clearInterval(timer.current)
    timer.current = setInterval(() => {
      i += 1
      if (i < RUN_STEPS.length) return setStatus(RUN_STEPS[i])
      if (timer.current) clearInterval(timer.current)
      setStatus(null)
      // `next` explícito: chamar run() logo depois de setValues lia o estado anterior e o refino
      // nem chegava ao gerador (critique 06.1 · 2026-09-21).
      setOutput(runAgent(agent, next, header.period))
      // O resultado nasce fora da tela no layout empilhado; mover o foco também o anuncia.
      requestAnimationFrame(() => outputRef.current?.focus())
    }, 350)
  }

  const entityOptions = entityInput?.entity === "campaign" ? campaigns.map((c) => c.name) : products.map((p) => p.name)
  const selected = values[entityKey]
  const entityTo =
    entityInput?.entity === "campaign"
      ? campaigns.find((c) => c.name === selected)?.id && `/performance/campaigns/${campaigns.find((c) => c.name === selected)!.id}`
      : products.find((p) => p.name === selected)?.id && `/commerce/products/${products.find((p) => p.name === selected)!.id}`

  const exportMd = () => {
    if (!output) return
    const md = [
      `# ${agent.name}${output.entity ? ` · ${output.entity}` : ""}`,
      `Fontes: ${output.sources}`,
      "",
      `**Dado.** ${output.evidence.dado}`,
      output.evidence.interpretacao && `**Interpretação.** ${output.evidence.interpretacao}`,
      output.evidence.hipotese && `**Hipótese.** ${output.evidence.hipotese}`,
      "",
      ...output.sections.map((s) => `## ${s.title}\n${s.items.map((i) => `- ${i}`).join("\n")}`),
    ]
      .filter(Boolean)
      .join("\n")
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `${agent.id}${output.entity ? `-${output.entity.toLowerCase().replace(/\s+/g, "-")}` : ""}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const anexarAoAchado = () => {
    if (!output || !origem) return
    const proposta = output.sections[output.sections.length - 1]?.items[0]
    addRecord(origem.id, `Agente ${agent.shortName}${output.entity ? ` (${output.entity})` : ""}: ${output.evidence.interpretacao ?? output.evidence.dado}${proposta ? ` Proposta: ${proposta}` : ""}`)
    navigate(`/intelligence/${origem.id}`, { state: { anexado: agent.name } })
  }

  const save = () => {
    if (!output) return
    const id = addRun({ agent: agent.id, entity: output.entity ?? agent.shortName, query: selected && entityInput ? `${entityInput.entity}=${entityInput.entity === "campaign" ? campaigns.find((c) => c.name === selected)?.id : products.find((p) => p.name === selected)?.id}` : "", summary: output.sections[0]?.items[0] ?? output.evidence.dado, feedback })
    setSavedId(id)
    setTimeout(clearLastSaved, 4000)
  }

  // Útil / Não útil (Q44 A): antes de salvar fica neste resultado e vai junto com Salvar; depois, muda a execução salva.
  const avaliar = (f: Feedback | undefined) => {
    setFeedback(f)
    if (savedId) setRunFeedback(savedId, f)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/agents" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Marketing OS
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">
            {agent.name}
          </span>
        </nav>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{agent.name}</h1>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{agent.description}</p>
      </header>

      {/* Status da execução e confirmação de gravação: sem isto o resultado chegava em silêncio. */}
      <p aria-live="polite" className="sr-only">
        {status ?? (lastSaved && saved ? lastSaved : output ? `Resultado pronto · ${output.sections.length} seções` : "")}
      </p>

      {/* O split acompanha a largura útil, que muda com a sidebar e com o painel do Ask AI. */}
      <div className="@container">
        <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-12">
          <Card role="region" aria-labelledby="inputs" className="min-w-0 self-start @4xl:col-span-4">
            <CardContent className="flex flex-col gap-4">
            <h2 id="inputs" className="text-sm font-medium text-muted-foreground">
              Dados de entrada
            </h2>
            <div className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                Contexto da empresa
                <Link to="/settings?secao=context" className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" aria-label="Editar o contexto da empresa">
                  Editar
                </Link>
              </span>
              <ul className="flex flex-wrap gap-1">
                {COMPANY_CHIPS.map((c) => (
                  <li key={c} className="rounded-md border px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            {origem && (
              <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                Aberto a partir do achado{" "}
                <Link to={`/intelligence/${origem.id}`} className="rounded-sm font-medium text-foreground underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {origem.title}
                </Link>
                .
              </p>
            )}
            {material && (
              <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                {/* O material agora pertence a uma etapa de playbook (Q37 A): a nota diz o que veio, não de onde. */}
                Material: <span className="font-medium text-foreground">{material.title}</span>
              </p>
            )}
            {paramIgnored && (
              <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                {entityInput?.entity === "campaign" ? "Este agente analisa campanhas. Escolha uma abaixo." : "Este agente analisa produtos. Escolha um abaixo."}
              </p>
            )}
            {agent.inputs.map((inp) => (
              <label key={inp.key} className="flex flex-col gap-1.5 text-sm">
                <span className="text-xs text-muted-foreground">
                  {inp.label}
                  {inp.optional && " (opcional)"}
                </span>
                {inp.kind === "entity" && (
                  <Select value={values[inp.key] ?? ""} onValueChange={(v) => setValues((x) => ({ ...x, [inp.key]: String(v ?? "") }))}>
                    <SelectTrigger aria-label={inp.label} className="w-full">
                      <SelectValue placeholder={inp.entity === "campaign" ? "Selecionar campanha" : "Selecionar produto"} />
                    </SelectTrigger>
                    <SelectContent>
                      {entityOptions.map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {inp.kind === "select" && (
                  <Select value={values[inp.key] ?? ""} onValueChange={(v) => setValues((x) => ({ ...x, [inp.key]: String(v ?? "") }))}>
                    <SelectTrigger aria-label={inp.label} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {inp.options?.map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {inp.kind === "text" && (
                  <Textarea value={values[inp.key] ?? ""} onChange={(e) => setValues((x) => ({ ...x, [inp.key]: e.target.value }))} placeholder={inp.placeholder} rows={3} aria-label={inp.label} />
                )}
              </label>
            ))}
            {/* Mantido habilitado durante a execução: desabilitar o botão sob o foco jogava o foco no body. */}
            <Button onClick={() => !status && !missingEntity && !semSaldo && run()} aria-disabled={missingEntity || semSaldo} aria-busy={!!status} aria-describedby="custo-agente">
              {status && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {status ? "Gerando…" : output ? "Gerar de novo" : "Gerar"}
            </Button>
            {missingEntity && <p className="text-xs text-muted-foreground">{entityInput?.entity === "campaign" ? "Selecione uma campanha para gerar." : "Selecione um produto para gerar."}</p>}
            {/* O custo vem antes da execução (PRD § 22); com saldo curto, o aviso toma o lugar da linha. */}
            {semSaldo ? (
              <CreditsNote id="custo-agente" compact falta={{ custo, oque: "Cada geração" }} />
            ) : (
              <p id="custo-agente" className="text-xs text-muted-foreground tabular-nums">
                Custa {creditos(custo)}. Saldo: {saldo.total}.
              </p>
            )}
            </CardContent>
          </Card>

          {/* Antes de gerar, o cartão diz o que o resultado traz em uma frase, sem a moldura tracejada de ~420px
              (tracejado é só lacuna de dado): `self-start` para ele não esticar até a altura dos dados de entrada. */}
          <Card role="region" aria-labelledby="output" className="min-w-0 self-start @4xl:col-span-8">
            <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="output" ref={outputRef} tabIndex={-1} className="text-sm font-medium text-muted-foreground outline-none">
                Resultado
              </h2>
              {output && <span className="text-xs text-muted-foreground">fontes: {output.sources}</span>}
            </div>
            {!output && !status && (
              <p className="max-w-[70ch] text-sm text-muted-foreground">
                Traz {lista.format(["a evidência das fontes", ...agent.outputSections.map(emFrase)])}.
              </p>
            )}
            {status && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" data-slot="status">
                <span aria-hidden className="inline-block size-1.5 animate-pulse rounded-full bg-foreground" />
                {status}
              </p>
            )}
            {output && (
              <div className="flex flex-col gap-5" data-slot="agent-output">
                <div className="flex flex-col gap-1.5 rounded-xl bg-muted/40 px-5 py-4">
                  <EvidenceLine layer="dado" strong>
                    {output.evidence.dado}
                  </EvidenceLine>
                  {output.evidence.interpretacao && <EvidenceLine layer="interpretacao">{output.evidence.interpretacao}</EvidenceLine>}
                  {output.evidence.hipotese && <EvidenceLine layer="hipotese">{output.evidence.hipotese}</EvidenceLine>}
                  {/* Dado é medido; interpretação e hipótese são do modelo (04.1 · PD-016): uma atribuição só. */}
                  <p className="pt-1 text-[11px] text-muted-foreground">interpretação e hipótese por IA</p>
                </div>
                {output.ajuste && <p className="text-xs text-muted-foreground">Ajuste pedido: {output.ajuste}</p>}
                <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                  {output.sections.map((s) => (
                    <div key={s.title} className="flex flex-col gap-1.5">
                      <h3 className="text-sm font-semibold tracking-tight">{s.title}</h3>
                      <ul className="flex flex-col gap-1 text-sm text-foreground/85">
                        {s.items.map((it) => (
                          <li key={it} className="flex gap-2">
                            <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
                            {it}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                {/* O resultado termina com a avaliação, à direita e sem frase própria, como a resposta do Perguntar à IA. */}
                <div className="flex justify-end">
                  <AnswerFeedback value={feedback} onChange={avaliar} label="Avaliar este resultado" />
                </div>
                <Separator />
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const t = refine.trim()
                    if (!t || semSaldo) return
                    setRefine("")
                    run(t)
                  }}
                >
                  <Input value={refine} onChange={(e) => setRefine(e.target.value)} placeholder="Ex.: foque em vídeo, tom mais formal" aria-label="Instrução de refino" aria-describedby="custo-agente" disabled={!!status} />
                  <Button type="submit" variant="outline" size="sm" disabled={!refine.trim() || !!status || semSaldo}>
                    Refinar
                  </Button>
                </form>
                {semSaldo && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Refinar custa {creditos(custo)} e restam {saldo.total}.
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {origem && (
                    <Button size="sm" onClick={anexarAoAchado}>
                      <CornerUpLeft data-icon="inline-start" />
                      Anexar ao achado
                    </Button>
                  )}
                  <Button size="sm" variant={saved ? "secondary" : origem ? "outline" : "default"} onClick={save} disabled={saved}>
                    <Save data-icon="inline-start" />
                    {saved ? "Salvo" : "Salvar"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={exportMd}>
                    <Download data-icon="inline-start" />
                    Exportar texto
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => navigate(reportLink({ name: `${agent.name}${selected ? ` · ${selected}` : ""}`, scope: "Empresa · 1–30 set vs anterior", sections: ["Resumo executivo", "Recomendações", "Próximas ações"] }))}>
                    <FilePlus2 data-icon="inline-start" />
                    Relatório
                  </Button>
                  {entityTo && (
                    <Link to={entityTo} className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs font-medium outline-none hover:bg-muted hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                      Abrir {selected}
                    </Link>
                  )}
                </div>
                {saved && (
                  <p className="text-xs text-muted-foreground">
                    Salvo em{" "}
                    <Link to="/agents" className="rounded-sm underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      execuções recentes
                    </Link>
                    .
                  </p>
                )}
              </div>
            )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
