import { Check, CornerUpLeft, Download, FilePlus2, Save } from "lucide-react"
import { Link } from "react-router"

import { Artifact, ArtifactActions, ArtifactContent, ArtifactDescription, ArtifactHeader } from "@/components/ai-elements/artifact"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { Button, buttonVariants } from "@/components/ui/button"
import type { Piece, RunOutput } from "@/mocks/agents"
import { activeCompany } from "@/mocks/companies"
import { creditos } from "@/mocks/credits"
import { cn } from "@/lib/utils"

const RATIO: Record<Piece["format"], string> = { "1:1": "aspect-square", "9:16": "aspect-[9/16]", "1,91:1": "aspect-[1.91/1]", "4:5": "aspect-[4/5]" }
const TONE: Record<Piece["tone"], string> = {
  navy: "bg-brand-navy text-white",
  aqua: "bg-brand-aqua/15 text-brand-navy",
  cloud: "bg-brand-cloud text-brand-navy",
}

/** Composição para produzir: formato, título, apoio e chamada, na proporção real da peça. */
function PieceTile({ p }: { p: Piece }) {
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <div className={cn("flex flex-col justify-between rounded-xl p-3", RATIO[p.format], TONE[p.tone])}>
        <span className="text-[11px] font-medium tracking-wide uppercase opacity-70">{activeCompany.name}</span>
        <div className="flex flex-col gap-1">
          <span className="font-heading text-sm leading-tight font-semibold text-balance">{p.headline}</span>
          <span className="text-[11px] leading-snug opacity-80">{p.sub}</span>
          {p.cta && <span className={cn("mt-1 self-start rounded-full px-2 py-0.5 text-[11px] font-medium", p.tone === "navy" ? "bg-white text-brand-navy" : "bg-brand-navy text-white")}>{p.cta}</span>}
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground tabular-nums">{p.format}</figcaption>
    </figure>
  )
}

export type DeliverableActions = {
  saved: boolean
  onSave: () => void
  onExport: () => void
  reportTo: string
  /** Chamado de um achado: o resultado volta para o histórico dele (contrato 06.1 · U6). */
  onBackToAchado?: () => void
}

/**
 * O entregável na conversa, sobre o Artifact do AI Elements. Abre sempre pela evidência (PD-016) e
 * diz o que é dado medido e o que é leitura da IA; depois as seções, os slides ou as peças. O título é h2 e as
 * seções h3 (a página tem o h1 do agente); a evidência fica numa medida de leitura, 65 caracteres.
 */
export function Deliverable({ output, credits, actions }: { output: RunOutput; credits: number; actions: DeliverableActions }) {
  return (
    <Artifact className="rounded-xl shadow-none">
      <ArtifactHeader className="flex-wrap gap-2 bg-brand-cloud/60">
        <div className="flex min-w-0 flex-col">
          <h2 className="font-heading text-[15px] font-semibold tracking-tight text-foreground">{output.title}</h2>
          <ArtifactDescription className="text-xs">
            Interpretação e hipótese por IA · {creditos(credits)}
          </ArtifactDescription>
        </div>
        <ArtifactActions className="flex-wrap gap-1.5">
          {actions.onBackToAchado && (
            <Button size="sm" onClick={actions.onBackToAchado}>
              <CornerUpLeft data-icon="inline-start" />
              Anexar ao achado
            </Button>
          )}
          <Button size="sm" variant={actions.saved ? "secondary" : "outline"} onClick={actions.onSave} disabled={actions.saved}>
            {actions.saved ? <Check data-icon="inline-start" /> : <Save data-icon="inline-start" />}
            {actions.saved ? "Salvo" : "Salvar"}
          </Button>
          <Button size="sm" variant="outline" onClick={actions.onExport}>
            <Download data-icon="inline-start" />
            Exportar texto
          </Button>
          <Link to={actions.reportTo} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            <FilePlus2 data-icon="inline-start" />
            Relatório
          </Link>
        </ArtifactActions>
      </ArtifactHeader>
      <ArtifactContent className="flex flex-col gap-5">
        <div className="flex max-w-prose flex-col gap-1.5">
          <EvidenceLine layer="dado" compact strong>{output.evidence.dado}</EvidenceLine>
          {output.evidence.interpretacao && <EvidenceLine layer="interpretacao" compact>{output.evidence.interpretacao}</EvidenceLine>}
          {output.evidence.hipotese && <EvidenceLine layer="hipotese" compact>{output.evidence.hipotese}</EvidenceLine>}
        </div>

        {output.ajuste && <p className="rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">Ajuste pedido: {output.ajuste}</p>}

        {output.slides && output.slides.length > 0 && (
          <ol className="grid grid-cols-1 gap-3 @xl:grid-cols-2" aria-label="Slides">
            {output.slides.map((s, i) => (
              <li key={s.title} className="flex min-h-40 min-w-0 flex-col gap-2 rounded-xl border bg-background p-4">
                <span className="text-xs text-muted-foreground tabular-nums">Slide {i + 1}</span>
                <h3 className="font-heading text-sm leading-tight font-semibold tracking-tight">{s.title}</h3>
                <ul className="flex flex-col gap-1 text-xs leading-snug text-foreground/80">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex gap-1.5">
                      <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-brand-navy/40" />
                      {b}
                    </li>
                  ))}
                </ul>
                {s.note && <span className="mt-auto text-xs text-muted-foreground">Fala: {s.note}</span>}
              </li>
            ))}
          </ol>
        )}

        {output.pieces && output.pieces.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 items-end gap-3 @xl:grid-cols-4">
              {output.pieces.map((p) => (
                <PieceTile key={`${p.format}-${p.headline}`} p={p} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Composições para produzir: título, apoio, chamada e formato.</p>
          </div>
        )}

        {output.sections.length > 0 && (
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 @xl:grid-cols-2">
            {output.sections.map((s) => (
              <section key={s.title} className="flex min-w-0 flex-col gap-1.5">
                <h3 className="text-xs font-medium text-muted-foreground">{s.title}</h3>
                <ul className="flex flex-col gap-1 text-sm leading-snug">
                  {s.items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-brand-navy/40" />
                      {it}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Fontes: {output.sources}</p>
      </ArtifactContent>
    </Artifact>
  )
}
