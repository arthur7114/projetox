import { EvidenceLine } from "@/components/domain/evidence-line"
import { SectionHeader } from "@/features/home/components/section-header"
import type { ChangeItem } from "@/mocks/seed"

// Resumo de movimentos do período no padrão DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO,
// mostrando só as camadas presentes (PD-016).
export function WhatChanged({ items }: { items: ChangeItem[] }) {
  return (
    <section aria-labelledby="what-changed" className="flex flex-col gap-3">
      <SectionHeader id="what-changed" title="What changed" meta={<span>IA · {items.length} mudanças</span>} />
      <ol className="flex flex-col divide-y divide-border/70">
        {items.map((c) => (
          <li key={c.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
            <EvidenceLine layer="dado" strong>{c.dado}</EvidenceLine>
            {c.interpretacao && <EvidenceLine layer="interpretacao">{c.interpretacao}</EvidenceLine>}
            {c.hipotese && <EvidenceLine layer="hipotese">{c.hipotese}</EvidenceLine>}
            {c.recomendacao && <EvidenceLine layer="recomendacao">{c.recomendacao}</EvidenceLine>}
          </li>
        ))}
      </ol>
    </section>
  )
}
