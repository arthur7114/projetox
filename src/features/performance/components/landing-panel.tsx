import { Link } from "react-router"

import { Panel } from "@/components/domain/panel"
import { Button } from "@/components/ui/button"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { pageFunnelDiagnosis, type Campaign } from "@/mocks/performance"

/**
 * Página de destino da campanha (empresa sem loja · PD-040), no lugar de "Produtos relacionados": sem
 * produto, a relação que decide é a da campanha com a página que recebe o clique. O funil do GA4
 * (sessão → formulário → lead) separa o que cai antes do clique (anúncio) do que cai depois (página) — a
 * mesma régua do funil do produto (etapa sobre a anterior, destaque a partir de −20% vs anterior).
 */
export function LandingPanel({ campaign }: { campaign: Campaign }) {
  const f = campaign.pageFunnel
  if (!f)
    return (
      <Panel flat title="Página de destino" titleId="landing-page" contentClassName="flex flex-col gap-2">
        {campaign.tracking === "insufficient" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3" data-state="tracking-insufficient">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Rastreamento insuficiente</span>
              <span className="text-sm text-muted-foreground">Sem UTM, o GA4 não separa as sessões desta campanha: o funil da página fica indisponível.</span>
            </div>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link to={`/agents/tracking?campaign=${campaign.id}`} />}>
              Melhorar rastreamento
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {campaign.landing ? `Sem funil de ${campaign.landing} no período.` : "A campanha leva à página inicial, que recebe todo o tráfego do site: o funil dela não é desta campanha."}
          </p>
        )}
      </Panel>
    )

  const { steps, weakest } = pageFunnelDiagnosis(f)
  const meta = weakest ? `cada etapa sobre a anterior · destaque: ${weakest.label} ${fmt.delta(weakest.vsPrev ?? 0)} vs período anterior` : "cada etapa sobre a anterior · nenhuma queda ≥ 20% vs período anterior"
  const sessoes = f.prev ? (100 * f.sessions) / f.prev.sessions - 100 : null
  return (
    <Panel title={<>Página de destino · <span className="font-mono text-[13px]">{campaign.landing}</span> (GA4)</>} titleId="landing-page" meta={meta}>
      <div className="flex flex-col gap-4">
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3" data-slot="funnel">
          {steps.map((s) => {
            const fraca = weakest?.key === s.key
            return (
              <li key={s.key} className={cn("flex flex-col gap-0.5 border-t pt-2", fraca ? "border-destructive" : "border-border")}>
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className="text-lg font-semibold tracking-tight tabular-nums">{fmt.int(s.value)}</span>
                <span className={cn("text-xs tabular-nums", fraca ? "text-destructive" : "text-muted-foreground")}>
                  {s.rate === null ? (sessoes !== null ? `${fmt.delta(sessoes)} vs anterior` : "início do funil") : fmt.pct(s.rate * 100, 1)}
                  {s.vsPrev !== null && <span className={cn(fraca && "font-medium")}> · {fmt.delta(s.vsPrev)} vs anterior</span>}
                </span>
              </li>
            )
          })}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {f.device ? `Envio do formulário no celular ${fmt.delta(f.device.mobile)} · no computador ${fmt.delta(f.device.desktop)} vs anterior. ` : ""}
            Sessões da campanha pela UTM. Não é atribuição.
          </p>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link to={`/agents/landing?campaign=${campaign.id}`} />}>
            Analisar a página
          </Button>
        </div>
      </div>
    </Panel>
  )
}
