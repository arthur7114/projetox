import { Check } from "lucide-react"
import { useRef, useState } from "react"
import { useNavigate } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConnectDialog } from "@/features/integrations/components/connect-dialog"
import { cn } from "@/lib/utils"
import { activeCompany } from "@/mocks/companies"
import { companyContext, type GoalUnit } from "@/mocks/misc"

const STEPS = ["Empresa", "Contexto", "Conectar", "Metas"]

type Campo = { id: string; label: string; valor: string }
type MetaSugerida = { id: string; label: string; valor: string; unidade: GoalUnit; maior: boolean; cumulativa: boolean }

// 11 Onboarding (screen-contracts.md › 11 · PD-019 · PD-023): 4 passos progressivos e puláveis.
export function OnboardingScreen() {
  const [step, setStep] = useState(0)
  const [pulados, setPulados] = useState<number[]>([])
  const navigate = useNavigate()
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const { connections } = useConnections()
  // O mesmo conectar de Integrações (PD-043): autorizar · escolher conta · sincronizar.
  const [connecting, setConnecting] = useState<{ id: string; n: number } | null>(null)
  const { goals, upsertGoal } = useGoals()

  // Campos controlados: antes eram `defaultValue` dentro de um passo que desmonta, então um Voltar
  // apagava tudo que a pessoa tinha digitado (critique 11 · 2026-09-21).
  const [empresa, setEmpresa] = useState<Campo[]>([
    { id: "nome", label: "Nome", valor: companyContext.name },
    { id: "segmento", label: "Segmento", valor: companyContext.segment },
    { id: "modelo", label: "Modelo", valor: companyContext.model },
  ])
  const [contexto, setContexto] = useState<Campo[]>([
    { id: "objetivo", label: "Objetivo principal", valor: companyContext.objectives[0] },
    { id: "canais", label: "Canais", valor: companyContext.channels.join(" · ") },
    { id: "publico", label: "Público", valor: companyContext.audience },
  ])
  // Chegar aqui por "Refazer configuração inicial" com metas já definidas: o passo mostra que vai
  // ajustar o alvo, em vez de criar uma segunda linha da mesma métrica (critique geral · 2026-09-22).
  const metricaDe = (label: string) => label.replace(" / mês", "")
  const metaExistente = (label: string) => goals.find((g) => g.metric === metricaDe(label) && g.scope.label.startsWith("Empresa"))
  // Metas sugeridas pela empresa (PD-040): a clínica não tem receita nem ROAS; começa por lead, CPL e orçamento.
  const [metas, setMetas] = useState<MetaSugerida[]>(
    activeCompany.hasStore
      ? [
          { id: "roas", label: "ROAS", valor: "4,0", unidade: "x", maior: true, cumulativa: false },
          { id: "cpl", label: "CPL", valor: "45", unidade: "brl", maior: false, cumulativa: false },
          { id: "receita", label: "Receita / mês", valor: "200000", unidade: "brl", maior: true, cumulativa: true },
        ]
      : [
          { id: "leads", label: "Leads / mês", valor: "720", unidade: "int", maior: true, cumulativa: true },
          { id: "cpl", label: "CPL", valor: "42", unidade: "brl", maior: false, cumulativa: false },
          { id: "orcamento", label: "Orçamento / mês", valor: "30000", unidade: "brl", maior: false, cumulativa: true },
        ]
  )
  const [concluido, setConcluido] = useState(false)

  useAskScreenContext("Configuração inicial", [`Passo ${step + 1} de ${STEPS.length}: ${STEPS[step]}`])
  // Em primeira sincronização a fonte já está conectada (Q33 A): conta aqui, mesmo sem dado ainda.
  const conectadas = connections.filter((c) => c.status === "Ativa" || c.status === "Sincronizando").length

  const ir = (proximo: number, pulando = false) => {
    if (pulando) setPulados((p) => (p.includes(step) ? p : [...p, step]))
    else setPulados((p) => p.filter((i) => i !== step))
    setStep(proximo)
    // O passo trocava em silêncio: mover o foco para o título também anuncia a mudança.
    requestAnimationFrame(() => tituloRef.current?.focus())
  }

  const concluir = () => {
    // As metas do passo 4 viram metas de verdade: a função já existia e nunca era chamada.
    if (!pulados.includes(3)) {
      for (const m of metas) {
        const alvo = Number(m.valor.replace(/\./g, "").replace(",", "."))
        if (!Number.isFinite(alvo) || alvo <= 0) continue
        // Upsert por métrica + escopo: refazer a configuração ajusta o alvo em vez de criar uma segunda linha.
        upsertGoal({ metric: metricaDe(m.label), scope: { label: "Empresa" }, higherIsBetter: m.maior, cumulative: m.cumulativa, unit: m.unidade, target: alvo, current: null, period: "Set 2026", source: "Metas" })
      }
    }
    setConcluido(true)
  }

  const campos = (lista: Campo[], set: (f: (c: Campo[]) => Campo[]) => void) => (
    <div className="grid grid-cols-1 items-center gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
      {lista.map((c) => (
        <div key={c.id} className="contents">
          {/* Rótulo de verdade: antes eram <span> e clicar no texto não focava o campo. */}
          <Label htmlFor={`ob-${c.id}`} className="text-muted-foreground">
            {c.label}
          </Label>
          <Input id={`ob-${c.id}`} value={c.valor} onChange={(e) => set((cs) => cs.map((x) => (x.id === c.id ? { ...x, valor: e.target.value } : x)))} />
        </div>
      ))}
    </div>
  )

  if (concluido) {
    const pendentes = STEPS.filter((_, i) => pulados.includes(i))
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Pronto para começar</h1>
        <Card>
        <CardContent>
        <ul className="flex flex-col gap-2 divide-y divide-border/70 text-sm">
          <li className="flex items-baseline justify-between gap-4 pt-2">
            <span>Contexto da empresa</span>
            <span className="text-xs text-muted-foreground">{pulados.includes(0) || pulados.includes(1) ? "parcial" : "preenchido"}</span>
          </li>
          <li className="flex items-baseline justify-between gap-4 pt-2">
            <span>Fontes conectadas</span>
            <span className="text-xs text-muted-foreground">
              {conectadas} de {connections.length}
            </span>
          </li>
          <li className="flex items-baseline justify-between gap-4 pt-2 pb-2">
            <span>Metas</span>
            <span className="text-xs text-muted-foreground">{pulados.includes(3) ? "nenhuma criada" : `${metas.filter((m) => !metaExistente(m.label)).length} criadas · ${metas.filter((m) => metaExistente(m.label)).length} ajustadas`}</span>
          </li>
        </ul>
        </CardContent>
        </Card>
        {pendentes.length > 0 && <p className="text-sm text-muted-foreground">Ficou pendente: {pendentes.join(" · ")}. Dá para retomar em Configurações.</p>}
        <div className="flex gap-2">
          <Button onClick={() => navigate("/")}>Ir para o Início</Button>
          <Button variant="ghost" onClick={() => { setConcluido(false); ir(0) }}>
            Revisar os passos
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-2">
        <h1 ref={tituloRef} tabIndex={-1} className="font-heading text-3xl font-semibold tracking-tight outline-none">
          Vamos deixar o Início útil em 4 passos
        </h1>
        <p className="text-sm text-muted-foreground">
          Passo {step + 1} de {STEPS.length}: {STEPS[step]}. Todos são puláveis; quanto mais contexto, melhores as leituras da IA.
        </p>
      </header>

      <Card className="[--card-spacing:--spacing(6)]">
      <CardContent className="flex flex-col gap-8">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Passos">
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={i === step ? "step" : undefined}
            className={cn("flex items-center gap-2 border-t-2 pt-2 text-sm", i < step ? "border-foreground text-muted-foreground" : i === step ? "border-foreground font-medium" : "border-border text-muted-foreground")}
          >
            {i < step ? (
              <>
                <Check aria-hidden className="size-3.5" />
                <span className="sr-only">Concluído:</span>
              </>
            ) : (
              <span className="text-xs tabular-nums">{i + 1}</span>
            )}
            {s}
            {pulados.includes(i) && <span className="text-xs">(pulado)</span>}
          </li>
        ))}
      </ol>

      <section className="flex min-h-56 flex-col gap-4" data-slot="step" aria-label={`Passo ${step + 1}: ${STEPS[step]}`}>
        {step === 0 && campos(empresa, setEmpresa)}
        {step === 1 && campos(contexto, setContexto)}
        {step === 2 && (
          <ul className="divide-y divide-border/70 text-sm">
            {connections.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 py-2.5">
                <span>
                  <span className="font-medium">{c.name}</span> <span className="text-xs text-muted-foreground">· {c.domain}</span>
                </span>
                {c.status === "Ativa" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700">
                    <Check aria-hidden className="size-3.5" />
                    conectada
                  </span>
                ) : c.status === "Sincronizando" ? (
                  <span className="text-xs text-muted-foreground">conectada · primeira sincronização</span>
                ) : (
                  <Button id={`onb-conn-${c.id}`} variant="outline" size="xs" onClick={() => setConnecting((cur) => ({ id: c.id, n: (cur?.n ?? 0) + 1 }))} aria-label={`${c.status === "Desconectada" ? "Conectar" : "Reconectar"} ${c.name}`}>
                    {c.status === "Desconectada" ? "Conectar" : "Reconectar"}
                  </Button>
                )}
              </li>
            ))}
            <li className="py-2 text-xs text-muted-foreground">
              {conectadas} de {connections.length} conectadas · Mídia e E-commerce podem ser conectados em qualquer ordem.
            </li>
          </ul>
        )}
        {step === 3 && (
          <div className="grid grid-cols-1 items-center gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
            {metas.map((m) => (
              <div key={m.id} className="contents">
                <Label htmlFor={`meta-${m.id}`} className="text-muted-foreground">
                  {m.label}
                </Label>
                <span className="flex items-center gap-2">
                  <Input id={`meta-${m.id}`} value={m.valor} inputMode="decimal" onChange={(e) => setMetas((ms) => ms.map((x) => (x.id === m.id ? { ...x, valor: e.target.value } : x)))} />
                  <span className="text-xs whitespace-nowrap text-muted-foreground">{m.unidade === "brl" ? "R$" : "x"}</span>
                  {metaExistente(m.label) && <span className="text-xs whitespace-nowrap text-muted-foreground">já definida · ajusta</span>}
                </span>
              </div>
            ))}
            <span className="hidden sm:block" />
            <p className="text-xs text-muted-foreground">Só o número. Metas que já existem têm o alvo ajustado; as novas entram em Metas ao concluir.</p>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => ir(Math.max(0, step - 1))} disabled={step === 0}>
          Voltar
        </Button>
        <div className="flex items-center gap-2">
          {/* "Pular" e "Avançar" faziam exatamente a mesma coisa; agora pular marca o passo. */}
          <Button variant="ghost" onClick={() => (step < STEPS.length - 1 ? ir(step + 1, true) : (setPulados((p) => [...p, 3]), concluir()))}>
            Pular
          </Button>
          {step < STEPS.length - 1 ? <Button id="onb-avancar" onClick={() => ir(step + 1)}>Avançar</Button> : <Button onClick={concluir}>Concluir</Button>}
        </div>
      </div>
      {connecting && (
        <ConnectDialog
          key={`${connecting.id}-${connecting.n}`}
          source={connections.find((c) => c.id === connecting.id) ?? null}
          mode="conectar"
          onClose={() => {
            const id = connecting.id
            setConnecting(null)
            // O botão some quando a fonte conecta: o foco segue para o próximo passo.
            requestAnimationFrame(() => (document.getElementById(`onb-conn-${id}`) ?? document.getElementById("onb-avancar"))?.focus())
          }}
        />
      )}
      </CardContent>
      </Card>
    </div>
  )
}
