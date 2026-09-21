import { ArrowRight, ChevronRight, Download, FilePlus2, Save, Waypoints } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { RUN_STEPS, findAgent, runAgent, type RunOutput } from "@/mocks/agents"
import { products } from "@/mocks/commerce"
import { campaigns } from "@/mocks/performance"

const COMPANY_CHIPS = ["Acme", "Vestuário · D2C", "Objetivo: crescer receita com ROAS ≥ 4,0x", "Canais: Meta · Google · Shopify"]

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
  const entityInput = agent?.inputs.find((i) => i.kind === "entity")
  const entityKey = entityInput?.key ?? ""
  const initialEntity = useMemo(() => {
    const c = params.get("campaign"), p = params.get("product")
    if (c) return campaigns.find((x) => x.id === c)?.name ?? ""
    if (p) return products.find((x) => x.id === p)?.name ?? ""
    return ""
  }, [params])
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...(entityKey && initialEntity ? { [entityKey]: initialEntity } : {}), goal: agent?.inputs.find((i) => i.kind === "select")?.options?.[0] ?? "", channel: agent?.inputs.find((i) => i.key === "channel")?.options?.[0] ?? "", convention: agent?.inputs.find((i) => i.key === "convention")?.options?.[0] ?? "" }))
  const [status, setStatus] = useState<string | null>(null)
  const [output, setOutput] = useState<RunOutput | null>(null)
  const [saved, setSaved] = useState(false)
  const [refine, setRefine] = useState("")
  useAskScreenContext("Agents", agent ? [`Agent: ${agent.name}`, ...(values[entityKey] ? [`Entity: ${values[entityKey]}`] : [])] : ["Agent: não encontrado"])

  if (!agent) return <div className="mx-auto flex w-full max-w-6xl flex-col gap-2"><h1 className="text-2xl font-semibold tracking-tight">Agente não encontrado</h1><Link to="/agents" className="text-sm font-medium underline">Voltar ao Hub</Link></div>

  const run = () => {
    if (status) return
    setSaved(false); setOutput(null); let i = 0; setStatus(RUN_STEPS[0])
    const t = setInterval(() => { i += 1; if (i < RUN_STEPS.length) setStatus(RUN_STEPS[i]); else { clearInterval(t); setStatus(null); setOutput(runAgent(agent, values)) } }, 350)
  }
  const entityOptions = entityInput?.entity === "campaign" ? campaigns.map((c) => c.name) : products.map((p) => p.name)
  const entityTo = entityInput?.entity === "campaign" ? `/performance/campaigns/${campaigns.find((c) => c.name === values[entityKey])?.id ?? ""}` : `/commerce/products/${products.find((p) => p.name === values[entityKey])?.id ?? ""}`

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground"><Link to="/agents" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">Agents</Link><ChevronRight aria-hidden className="size-3" /><span aria-current="page" className="text-foreground">{agent.name}</span></nav>
        <div className="flex items-center gap-3"><Waypoints aria-hidden className="size-5 text-muted-foreground" /><h1 className="text-2xl font-semibold tracking-tight">{agent.name}</h1></div>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{agent.description}</p>
      </header>
      <Separator />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <section aria-labelledby="inputs" className="flex min-w-0 flex-col gap-4 lg:col-span-4">
          <h2 id="inputs" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Inputs</h2>
          <div className="flex flex-col gap-1.5"><span className="text-xs text-muted-foreground">Contexto da company</span><ul className="flex flex-wrap gap-1">{COMPANY_CHIPS.map((c) => <li key={c} className="rounded-md border px-1.5 py-0.5 text-[11px] text-muted-foreground">{c}</li>)}</ul></div>
          {agent.inputs.map((inp) => (
            <label key={inp.key} className="flex flex-col gap-1.5 text-sm">
              <span className="text-xs text-muted-foreground">{inp.label}</span>
              {inp.kind === "entity" && (
                <Select value={values[inp.key] ?? ""} onValueChange={(v) => setValues((x) => ({ ...x, [inp.key]: String(v ?? "") }))}>
                  <SelectTrigger aria-label={inp.label} className="w-full"><SelectValue placeholder={`Selecionar ${inp.label.toLowerCase()}`} /></SelectTrigger>
                  <SelectContent>{entityOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              )}
              {inp.kind === "select" && (
                <Select value={values[inp.key] ?? ""} onValueChange={(v) => setValues((x) => ({ ...x, [inp.key]: String(v ?? "") }))}>
                  <SelectTrigger aria-label={inp.label} className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{inp.options?.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              )}
              {inp.kind === "text" && <Textarea value={values[inp.key] ?? ""} onChange={(e) => setValues((x) => ({ ...x, [inp.key]: e.target.value }))} placeholder={inp.placeholder} rows={3} aria-label={inp.label} />}
            </label>
          ))}
          <Button onClick={run} disabled={!!status || (!!entityInput && !values[entityKey])}>{output ? "Gerar de novo" : "Gerar"}</Button>
          {entityInput && !values[entityKey] && <p className="text-xs text-muted-foreground">Selecione {entityInput.label.toLowerCase()} para gerar.</p>}
        </section>
        <section aria-labelledby="output" className="flex min-h-64 min-w-0 flex-col gap-4 lg:col-span-8">
          <div className="flex items-baseline justify-between"><h2 id="output" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Output</h2>{output && <span className="text-xs text-muted-foreground">fontes: {output.sources}</span>}</div>
          {!output && !status && <p className="rounded-xl bg-muted/40 px-5 py-8 text-center text-sm text-muted-foreground">O output aparece aqui: evidência primeiro, depois {agent.outputSections.join(" · ").toLowerCase()}.</p>}
          {status && <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status" data-slot="status"><span aria-hidden className="inline-block size-1.5 animate-pulse rounded-full bg-foreground" />{status}</p>}
          {output && (
            <div className="flex flex-col gap-5" data-slot="agent-output">
              <div className="flex flex-col gap-1.5 rounded-xl bg-muted/40 px-5 py-4">
                <EvidenceLine layer="dado" strong>{output.evidence.dado}</EvidenceLine>
                {output.evidence.interpretacao && <EvidenceLine layer="interpretacao">{output.evidence.interpretacao}</EvidenceLine>}
                {output.evidence.hipotese && <EvidenceLine layer="hipotese">{output.evidence.hipotese}</EvidenceLine>}
              </div>
              <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                {output.sections.map((s) => (
                  <div key={s.title} className="flex flex-col gap-1.5"><h3 className="text-sm font-semibold tracking-tight">{s.title}</h3><ul className="flex flex-col gap-1 text-sm text-foreground/85">{s.items.map((it) => <li key={it} className="flex gap-2"><span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />{it}</li>)}</ul></div>
                ))}
              </div>
              <Separator />
              <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (refine.trim()) { setValues((v) => ({ ...v, notes: `${v.notes ?? ""}\n${refine}`.trim() })); setRefine(""); run() } }}>
                <Input value={refine} onChange={(e) => setRefine(e.target.value)} placeholder="Refinar: ex. 'foque em vídeo' ou 'tom mais formal'" aria-label="Refinar" disabled={!!status} />
                <Button type="submit" variant="outline" size="sm" disabled={!refine.trim() || !!status}>Refinar</Button>
              </form>
              <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações do output">
                <Button size="sm" variant={saved ? "secondary" : "default"} onClick={() => setSaved(true)} disabled={saved}><Save data-icon="inline-start" />{saved ? "Salvo" : "Salvar"}</Button>
                <Button size="sm" variant="outline" onClick={() => setSaved(true)}><Download data-icon="inline-start" />Exportar</Button>
                <Button size="sm" variant="ghost" onClick={() => navigate("/reports")}><FilePlus2 data-icon="inline-start" />Report</Button>
                {values[entityKey] && <Link to={entityTo} className="ml-auto inline-flex items-center gap-1 text-xs font-medium hover:underline">Abrir {values[entityKey]}<ArrowRight aria-hidden className="size-3" /></Link>}
              </div>
              {saved && <p className="text-xs text-muted-foreground">Salvo nas execuções recentes (mock).</p>}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
