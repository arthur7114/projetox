import { Link, useNavigate } from "react-router"

import { Panel } from "@/components/domain/panel"
import { Button } from "@/components/ui/button"
import type { Campaign } from "@/mocks/performance"

// Relação Growth × Commerce só com tracking (PD-019). Sem atribuição proprietária.
export function RelatedProducts({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate()
  return (
    <Panel flat title="Produtos relacionados" titleId="related-products" contentClassName="flex flex-col gap-2">
      {campaign.tracking === "ok" && campaign.relatedProducts?.length ? (
        <>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {campaign.relatedProducts.map((p) => (
              <li key={p.id}>
                <Link to={`/commerce/products/${p.id}`} className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
          {/* O endereço da página saiu do cabeçalho da campanha e fica aqui, onde explica a relação. */}
          <p className="text-xs text-muted-foreground">
            Relacionados por página de destino{campaign.landing && <> (<span className="font-mono text-[12px]">{campaign.landing}</span>)</>} e UTM.
          </p>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3" data-state="tracking-insufficient">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Rastreamento insuficiente</span>
            <span className="text-sm text-muted-foreground">Sem UTM confiável, não dá para ligar esta campanha a produtos.</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate(`/agents/tracking?campaign=${campaign.id}`)}>Melhorar rastreamento</Button>
        </div>
      )}
    </Panel>
  )
}
