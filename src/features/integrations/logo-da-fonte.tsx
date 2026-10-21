import { BrandSymbol } from "@/components/shell/brand-mark"
import anthropic from "@/features/integrations/logos/anthropic.svg"
import ga4 from "@/features/integrations/logos/ga4.svg"
import googleAds from "@/features/integrations/logos/google-ads.svg"
import hubspot from "@/features/integrations/logos/hubspot.svg"
import metaAds from "@/features/integrations/logos/meta-ads.svg"
import nuvemshop from "@/features/integrations/logos/nuvemshop.svg"
import openai from "@/features/integrations/logos/openai.svg"
import openrouter from "@/features/integrations/logos/openrouter.svg"
import pipedrive from "@/features/integrations/logos/pipedrive.svg"
import rdStation from "@/features/integrations/logos/rd-station-crm.svg"
import searchConsole from "@/features/integrations/logos/search-console.svg"
import shopify from "@/features/integrations/logos/shopify.svg"
import { cn } from "@/lib/utils"

// O logotipo de terceiro em Integrações (PD-179): o logotipo real é conteúdo, não ladrilho decorativo, como a arte dos
// agentes (PD-140). As cores são as da marca de cada um e moram nos arquivos `.svg` de `logos/`, fora dos componentes.
// Moldura de papel de 7,2px com o anel da elevação 1; a fonte que ainda não conecta ("Em breve") fica em cinza.

const LOGO: Record<string, string> = {
  "Meta Ads": metaAds,
  "Google Ads": googleAds,
  GA4: ga4,
  "Search Console": searchConsole,
  Nuvemshop: nuvemshop,
  Shopify: shopify,
  "RD Station CRM": rdStation,
  HubSpot: hubspot,
  Pipedrive: pipedrive,
  Anthropic: anthropic,
  OpenAI: openai,
  OpenRouter: openrouter,
}

const TAMANHO = {
  /** Cartão de Integrações e diálogo de conectar: moldura de 40px, logotipo de 28px. */
  md: { moldura: "size-10 rounded-lg", logo: "size-7" },
  /** Linha de lista (Configurações, Comece por aqui): moldura de 28px, logotipo de 18px. */
  sm: { moldura: "size-7 rounded-md", logo: "size-[18px]" },
} as const

/** O logotipo da fonte pelo nome ("Meta Ads", "GA4", "OpenRouter"…). Decorativo: o nome vem escrito ao lado. */
export function LogoDaFonte({ nome, tamanho = "md", apagado = false, className }: { nome: string; tamanho?: keyof typeof TAMANHO; apagado?: boolean; className?: string }) {
  const t = TAMANHO[tamanho]
  const src = LOGO[nome]
  return (
    <span aria-hidden data-slot="logo-da-fonte" className={cn("grid shrink-0 place-items-center bg-card shadow-e1", t.moldura, className)}>
      {src ? (
        <img src={src} alt="" draggable={false} className={cn("object-contain", t.logo, apagado && "opacity-70 grayscale")} />
      ) : (
        <span className="text-xs font-semibold text-muted-foreground">{nome.slice(0, 1)}</span>
      )}
    </span>
  )
}

/** O símbolo da The Growth na mesma moldura, para o par "The Growth ⇄ fonte" do conectar. */
export function LogoDaTheGrowth({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-lg bg-card shadow-e1", className)}>
      <BrandSymbol className="size-7" />
    </span>
  )
}
