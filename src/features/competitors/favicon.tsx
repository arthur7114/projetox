import { useState } from "react"

import { cn } from "@/lib/utils"

// O ícone do site (PD-177): o favicon de 16 px do domínio, pelo serviço de ícones do DuckDuckGo (não rastreia quem
// pede), ao lado do nome do concorrente, da IA e da fonte citada. Logotipo de terceiro é conteúdo, não ladrilho
// decorativo (a mesma exceção da arte dos agentes, PD-140). Sem ícone (site novo, rede fora), a inicial do nome num
// quadrado de névoa: nunca um buraco.

const limpo = (d: string) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] ?? ""

export function Favicon({ dominio, nome, className }: { dominio: string; nome?: string | null; className?: string }) {
  const host = limpo(dominio)
  const [falhou, setFalhou] = useState<string | null>(null)
  const letra = (nome?.trim() || host).charAt(0).toUpperCase()
  if (!host || falhou === host) {
    return (
      <span aria-hidden data-slot="favicon" className={cn("inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] bg-muted text-[11px] leading-none font-semibold text-muted-foreground", className)}>
        {letra}
      </span>
    )
  }
  return (
    <img
      src={`https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`}
      alt=""
      aria-hidden
      width={16}
      height={16}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFalhou(host)}
      data-slot="favicon"
      className={cn("size-4 shrink-0 rounded-[3px] object-contain", className)}
    />
  )
}
