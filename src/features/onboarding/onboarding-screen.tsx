import { Check } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { connections as seed } from "@/mocks/misc"

const STEPS = ["Empresa", "Contexto", "Conectar", "Metas"]

// 11 Onboarding (screen-contracts.md › 11 · PD-019): 4 passos progressivos e puláveis; sem etapa de tracking.
export function OnboardingScreen() {
  const [step, setStep] = useState(0)
  const [conns, setConns] = useState(seed.map((c) => ({ ...c, status: c.id === "shopify" ? c.status : "Disconnected" as const })))
  const navigate = useNavigate()
  useAskScreenContext("Onboarding", [`Passo ${step + 1} de ${STEPS.length}: ${STEPS[step]}`])
  const connected = conns.filter((c) => c.status === "Ativa").length
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 py-6">
      <header className="flex flex-col gap-2"><h1 className="text-2xl font-semibold tracking-tight">Vamos deixar o Início útil em 4 passos</h1><p className="text-sm text-muted-foreground">Tudo é pulável. Quanto mais contexto, melhores as leituras da IA.</p></header>
      <ol className="grid grid-cols-4 gap-2" aria-label="Passos">
        {STEPS.map((s, i) => <li key={s} className={cn("flex items-center gap-2 border-t-2 pt-2 text-sm", i < step ? "border-foreground text-muted-foreground" : i === step ? "border-foreground font-medium" : "border-border text-muted-foreground")}>{i < step ? <Check className="size-3.5" /> : <span className="text-xs tabular-nums">{i + 1}</span>}{s}</li>)}
      </ol>
      <section className="flex min-h-56 flex-col gap-4" data-slot="step">
        {step === 0 && <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3 text-sm"><span className="text-muted-foreground">Nome</span><Input defaultValue="Acme" aria-label="Nome da company" /><span className="text-muted-foreground">Segmento</span><Input defaultValue="Vestuário · D2C" aria-label="Segmento" /><span className="text-muted-foreground">Modelo</span><Input defaultValue="E-commerce próprio + marketplace" aria-label="Modelo" /></div>}
        {step === 1 && <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3 text-sm"><span className="text-muted-foreground">Objetivo principal</span><Input defaultValue="Crescer receita com ROAS ≥ 4,0x" aria-label="Objetivo" /><span className="text-muted-foreground">Canais</span><Input defaultValue="Meta Ads · Google Ads · E-mail" aria-label="Canais" /><span className="text-muted-foreground">Público</span><Input defaultValue="Mulheres 25–44, capitais" aria-label="Público" /></div>}
        {step === 2 && (
          <ul className="divide-y divide-border/70 border-t text-sm">
            {conns.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 py-2.5">
                <span><span className="font-medium">{c.name}</span> <span className="text-xs text-muted-foreground">· {c.domain}</span></span>
                {c.status === "Ativa" ? <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700"><Check className="size-3.5" />conectado</span> : <Button variant="outline" size="xs" onClick={() => setConns((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: "Ativa" as const } : x)))}>Conectar</Button>}
              </li>
            ))}
            <li className="py-2 text-xs text-muted-foreground">{connected} de {conns.length} conectadas · Growth e Commerce podem ser conectados em qualquer ordem.</li>
          </ul>
        )}
        {step === 3 && <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3 text-sm"><span className="text-muted-foreground">ROAS</span><Input defaultValue="4,0x" aria-label="Meta ROAS" /><span className="text-muted-foreground">CPL</span><Input defaultValue="R$ 45" aria-label="Meta CPL" /><span className="text-muted-foreground">Receita / mês</span><Input defaultValue="R$ 200.000" aria-label="Meta de receita" /></div>}
      </section>
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>Voltar</Button>
        <div className="flex items-center gap-2">
          {step < STEPS.length - 1 && <Button variant="ghost" onClick={() => setStep(step + 1)}>Pular</Button>}
          {step < STEPS.length - 1 ? <Button onClick={() => setStep(step + 1)}>Avançar</Button> : <Button onClick={() => navigate("/")}>Concluir e ir para o Início</Button>}
        </div>
      </div>
    </div>
  )
}
