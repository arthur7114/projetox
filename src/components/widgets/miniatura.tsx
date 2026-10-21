import { ImageIcon, Layers, Play } from "lucide-react"
import { useRef, useState } from "react"

import { cn } from "@/lib/utils"

type Formato = "imagem" | "video" | "carrossel"

const NOME: Record<Formato, string> = { imagem: "Imagem", video: "Vídeo", carrossel: "Carrossel" }
const ICONE = { imagem: ImageIcon, video: Play, carrossel: Layers } as const

const semMovimento = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * A miniatura do criativo (PD-107): a imagem ou o quadro do vídeo, já copiada para o Storage; vídeo e carrossel levam a
 * marca no canto de cima. Sem imagem (ou se ela não carrega), o quadro neutro com o formato (PD-160): o ícone, o nome
 * ("Vídeo", "Carrossel", "Imagem") e "sem prévia" onde cabe, nunca um buraco. Com `video` (o app logado busca o
 * endereço na Meta), o vídeo toca mudo ao passar o mouse, com a barra fina do andamento (direção visual de 20/10 › 3.5).
 */
export function Miniatura({
  src,
  alt,
  formato,
  className,
  video,
}: {
  src?: string | null
  alt: string
  formato?: Formato | null
  className?: string
  /** Busca o endereço do vídeo (só com formato vídeo); sem ela, a miniatura não toca. */
  video?: (() => Promise<string | null>) | null
}) {
  const [falhou, setFalhou] = useState(false)
  const [urlDoVideo, setUrlDoVideo] = useState<string | null>(null)
  const [tocando, setTocando] = useState(false)
  const [andamento, setAndamento] = useState(0)
  const pedido = useRef(false)
  const temImagem = !!src && !falhou
  const Icone = ICONE[formato ?? "imagem"]
  const nome = formato ? NOME[formato] : "Sem prévia"
  const tocavel = formato === "video" && !!video

  const entrar = () => {
    if (!tocavel || semMovimento()) return
    setTocando(true)
    if (!pedido.current) {
      pedido.current = true
      void video!().then((u) => setUrlDoVideo(u))
    }
  }
  const sair = () => {
    setTocando(false)
    setAndamento(0)
  }

  return (
    <div
      className={cn("@container relative shrink-0 overflow-hidden rounded-md bg-muted", className)}
      data-slot="miniatura"
      data-formato={formato ?? undefined}
      onPointerEnter={tocavel ? entrar : undefined}
      onPointerLeave={tocavel ? sair : undefined}
    >
      {temImagem ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFalhou(true)}
          className="size-full object-cover transition-transform duration-300 ease-out group-hover/criativo:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/criativo:scale-100"
        />
      ) : (
        <div
          role="img"
          aria-label={`${alt}: ${formato ? `${nome.toLowerCase()}, sem prévia` : "sem prévia"}`}
          className="flex size-full flex-col items-center justify-center gap-1 rounded-[inherit] text-muted-foreground ring-1 ring-border/60 ring-inset"
          data-slot="miniatura-neutra"
        >
          <Icone aria-hidden className={cn("size-1/3 max-h-7 max-w-7 min-h-3.5 min-w-3.5", formato === "video" && "fill-current")} strokeWidth={1.5} />
          <span aria-hidden className="hidden text-[11px] leading-none font-medium @min-[5rem]:inline">
            {nome}
          </span>
          {formato && (
            <span aria-hidden className="hidden text-[11px] leading-none @min-[8rem]:inline">
              sem prévia
            </span>
          )}
        </div>
      )}
      {tocando && urlDoVideo && (
        <video
          src={urlDoVideo}
          muted
          playsInline
          loop
          autoPlay
          preload="auto"
          aria-hidden
          onTimeUpdate={(e) => setAndamento(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)}
          onError={() => setUrlDoVideo(null)}
          className="absolute inset-0 size-full object-cover"
          data-slot="video-do-criativo"
        />
      )}
      {tocando && urlDoVideo && (
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-background/40">
          <span className="block h-full bg-primary" style={{ width: `${Math.round(andamento * 100)}%` }} />
        </span>
      )}
      {/* O contorno de 1 px a 6% para a imagem clara não sumir no papel. */}
      {temImagem && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-foreground/[0.06] ring-inset" />}
      {temImagem && formato && formato !== "imagem" && (
        <span aria-label={NOME[formato]} className="absolute top-1.5 right-1.5 hidden size-5 items-center @min-[5rem]:flex justify-center rounded-full bg-background/90 text-foreground shadow-xs">
          {formato === "video" ? <Play aria-hidden className="size-3 fill-current" /> : <Layers aria-hidden className="size-3" />}
        </span>
      )}
    </div>
  )
}
