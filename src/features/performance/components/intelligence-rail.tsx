import { Link } from "react-router"

import { useTriage } from "@/app/use-triage"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { Panel } from "@/components/domain/panel"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { ItemStatus } from "@/mocks/intelligence"

// Estados que continuam na fila da entidade: aberto, decidido (em acompanhamento) e adiado.
// Resolvido e ignorado saem, como saem do grupo de ação no Início.
const VISIBLE: ItemStatus[] = ["open", "decided", "snoozed"]

// Painel de achados da entidade (campanha · produto): resumo + entrada para o detalhe do achado
// (PD-004 · PD-008 · PD-016). Título "Achados", não o nome do grupo do menu (PD-046).
// Lê a mesma fila de triagem do Início e dos Achados: antes lia um snapshot próprio do seed, com
// severidade própria (o CPA da Norte "alta" aqui, "média" no Início) e sem saber que a decisão já tinha sido
// registrada (análise de usabilidade · 2026-09-22).
// Só as camadas presentes; nunca "causa:" quando há só hipótese.
/** `emptyLabel` completa "Nenhum achado aberto …": "nesta campanha" · "neste produto". */
export function IntelligenceRail({ entityTo, emptyLabel = "nesta campanha", id = "entity-intelligence" }: { entityTo: string; emptyLabel?: string; id?: string }) {
  const { allItems, statusOf, followUpOf } = useTriage()
  const items = allItems.filter((i) => i.entity.to === entityTo && VISIBLE.includes(statusOf(i.id)))
  const abertos = items.filter((i) => statusOf(i.id) === "open").length
  // Contagem uma vez, na meta do painel; sem achado, nenhum número (zero não aparece).
  const meta =
    items.length === 0 ? undefined : abertos === items.length ? `${items.length}` : abertos === 0 ? "nenhum aberto" : `${abertos} ${abertos === 1 ? "aberto" : "abertos"} de ${items.length}`
  return (
    <Panel title="Achados" titleId={id} meta={meta && <span className="tabular-nums">{meta}</span>} className="h-full">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum achado aberto {emptyLabel}.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border/70">
          {items.map((it) => {
            const status = statusOf(it.id)
            const followUp = followUpOf(it.id)
            return (
              <li key={it.id} className="py-3 first:pt-0 last:pb-0">
                <Link to={`/intelligence/${it.id}`} className="group flex flex-col gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="flex items-start gap-2">
                    <SeverityMark severity={it.severity} className="mt-0.5 shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-semibold tracking-tight">{it.title}</span>
                      {/* Decidido e adiado dizem o próximo passo no lugar da idade do achado. */}
                      <span className="text-xs text-muted-foreground">
                        {status === "decided" ? (
                          <span className="font-medium text-brand-cobalt">{followUp ? `Verificar em ${followUp}` : "Decidido"}</span>
                        ) : status === "snoozed" ? (
                          "Adiado por 7 dias"
                        ) : (
                          it.since
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 pl-6">
                    <EvidenceLine layer="dado" compact>{it.evidence.dado}</EvidenceLine>
                    {it.evidence.interpretacao && <EvidenceLine layer="interpretacao" compact>{it.evidence.interpretacao}</EvidenceLine>}
                    {it.evidence.hipotese && <EvidenceLine layer="hipotese" compact>{it.evidence.hipotese}</EvidenceLine>}
                  </div>
                  <span className="inline-flex items-center gap-1 pl-6 text-xs font-medium group-hover:underline">
                    Investigar
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </Panel>
  )
}
