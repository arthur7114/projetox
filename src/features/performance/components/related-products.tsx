import { ArrowRight } from "lucide-react"
import { Link, useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import type { Campaign } from "@/mocks/performance"

// Relação Growth × Commerce só com tracking (PD-019). Sem atribuição proprietária.
export function RelatedProducts({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate()
  return (
    <section aria-labelledby="related-products" className="flex flex-col gap-2">
      <h2 id="related-products" className="text-sm font-medium text-muted-foreground">Produtos relacionados</h2>
      {campaign.tracking === "ok" && campaign.relatedProducts?.length ? (
        <>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {campaign.relatedProducts.map((p) => (
              <li key={p.id}>
                <Link to={`/commerce/products/${p.id}`} className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
                  {p.name}
                  <ArrowRight aria-hidden className="size-3" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Relacionados por landing / tracking{campaign.landing ? ` (${campaign.landing})` : ""}. Não é atribuição.</p>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3" data-state="tracking-insufficient">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Rastreamento insuficiente</span>
            <span className="text-sm text-muted-foreground">Não foi possível relacionar esta campanha a produtos com confiança.</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate(`/agents/tracking?campaign=${campaign.id}`)}>Melhorar rastreamento</Button>
        </div>
      )}
    </section>
  )
}
