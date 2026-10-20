import { ImageIcon, Layers, Play } from "lucide-react"
import { useState } from "react"

import { cn } from "@/lib/utils"

/**
 * A miniatura do criativo (PD-107): a imagem ou o quadro do vídeo, já copiada para o Storage. Sem imagem (ou se ela não
 * carrega), um quadro neutro com o ícone; vídeo e carrossel levam a marca no canto.
 */
export function Miniatura({ src, alt, formato, className }: { src?: string | null; alt: string; formato?: "imagem" | "video" | "carrossel"; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  const temImagem = !!src && !falhou
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-md bg-muted", className)}>
      {temImagem ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFalhou(true)} className="size-full object-cover" />
      ) : (
        <div role="img" aria-label={`${alt}: sem prévia`} className="flex size-full items-center justify-center text-muted-foreground">
          <ImageIcon aria-hidden className="size-1/3 max-h-6 max-w-6" />
        </div>
      )}
      {formato && formato !== "imagem" && (
        <span aria-label={formato === "video" ? "Vídeo" : "Carrossel"} className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-background/90 text-foreground shadow-xs">
          {formato === "video" ? <Play aria-hidden className="size-3 fill-current" /> : <Layers aria-hidden className="size-3" />}
        </span>
      )}
    </div>
  )
}
