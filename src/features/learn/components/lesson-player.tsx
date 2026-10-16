import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { prepararSaida, salvarPosicao, salvarPosicaoAoSair, type Aula, type Video } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

import { posicoesDaSessao } from "../learn-lib"

/** De quanto em quanto tempo a posição vai para o banco enquanto a aula toca. */
const INTERVALO = 10

type Evento = { tipo: "tempo"; segundos: number } | { tipo: "fim" } | { tipo: "pronto" }

/**
 * Os eventos que o player do provedor manda por `postMessage` (YouTube com `enablejsapi`, Vimeo e Panda Video). É
 * melhoria progressiva: sem eles a aula toca igual e "Marcar como concluída" resolve.
 */
function lerEvento(provedor: Video["provedor"], bruto: unknown): Evento | null {
  let d = bruto
  if (typeof d === "string") {
    try {
      d = JSON.parse(d)
    } catch {
      return null
    }
  }
  if (!d || typeof d !== "object") return null
  const x = d as Record<string, unknown>
  if (provedor === "youtube") {
    const info = x.info as Record<string, unknown> | number | undefined
    if (x.event === "onReady") return { tipo: "pronto" }
    if (x.event === "onStateChange" && info === 0) return { tipo: "fim" }
    if (x.event === "infoDelivery" && info && typeof info === "object") {
      if (info.playerState === 0) return { tipo: "fim" }
      if (typeof info.currentTime === "number") return { tipo: "tempo", segundos: info.currentTime }
    }
    return null
  }
  if (provedor === "vimeo") {
    if (x.event === "ready") return { tipo: "pronto" }
    if (x.event === "ended" || x.event === "finish") return { tipo: "fim" }
    const dados = x.data as Record<string, unknown> | undefined
    if ((x.event === "timeupdate" || x.event === "playProgress") && typeof dados?.seconds === "number") return { tipo: "tempo", segundos: dados.seconds }
    return null
  }
  if (provedor === "panda") {
    if (x.message === "panda_ended") return { tipo: "fim" }
    if (x.message === "panda_timeupdate" && typeof x.currentTime === "number") return { tipo: "tempo", segundos: x.currentTime }
  }
  return null
}

/** O endereço do iframe, retomando de onde a pessoa parou quando o provedor aceita. */
function enderecoDoIframe(v: Video, inicio: number): string {
  const u = new URL(v.url)
  if (v.provedor === "youtube") {
    u.searchParams.set("rel", "0")
    u.searchParams.set("enablejsapi", "1")
    u.searchParams.set("origin", window.location.origin)
    if (inicio > 0) u.searchParams.set("start", String(inicio))
    return u.toString()
  }
  if (v.provedor === "vimeo") {
    u.searchParams.set("dnt", "1")
    u.searchParams.set("api", "1")
    return inicio > 0 ? `${u.toString()}#t=${inicio}s` : u.toString()
  }
  return u.toString()
}

/**
 * Player da aula (09.2 · PD-094). O vídeo vem da URL que a equipe cadastrou: YouTube, Vimeo e Panda Video tocam no
 * player do próprio provedor (iframe), com os controles dele; arquivo .mp4 ou .webm toca no `<video>` do navegador. A
 * posição vai para o banco a cada 10 s, ao pausar e ao sair, e a aula retoma dali. Chegar ao fim conclui a aula (quando
 * o provedor avisa); "Marcar como concluída", abaixo, faz o mesmo. Na prévia de rascunho nada é salvo. Sem vídeo, a
 * aula diz isso (só na prévia: formação publicada não aceita aula sem vídeo).
 */
export function LessonPlayer({ aula, numero, previa, fimTitulo, fimAcao, onFim }: { aula: Aula; numero: number; previa: boolean; fimTitulo: string; fimAcao: ReactNode; onFim: () => void }) {
  const v = aula.video
  const salvo = posicoesDaSessao.get(aula.id) ?? aula.posicaoSeg
  // Perto do fim, recomeça: retomar nos últimos segundos só mostraria a tela final.
  const [inicio] = useState(() => (aula.segundos > 0 && salvo >= aula.segundos - 5 ? 0 : Math.floor(salvo)))
  const [fim, setFim] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [versao, setVersao] = useState(0)
  const posicao = useRef(inicio)
  const ultimoSalvo = useRef(inicio)
  const terminou = useRef(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const onFimRef = useRef(onFim)
  useEffect(() => {
    onFimRef.current = onFim
  }, [onFim])

  const guardar = useCallback(
    (segundos: number, agora = false) => {
      posicao.current = segundos
      if (previa) return
      posicoesDaSessao.set(aula.id, Math.floor(segundos))
      if (agora || Math.abs(segundos - ultimoSalvo.current) >= INTERVALO) {
        ultimoSalvo.current = segundos
        // Depois de salvar, relê o token da saída: a sessão pode ter sido renovada (o token vence em 1 h).
        void salvarPosicao(aula.id, segundos).then(() => prepararSaida())
      }
    },
    [aula.id, previa]
  )

  const chegouAoFim = useCallback(() => {
    if (terminou.current) return
    terminou.current = true
    setFim(true)
    guardar(0, true)
    onFimRef.current()
  }, [guardar])

  // Sair da aula (outra rota, aba fechada, celular bloqueado) guarda onde parou.
  useEffect(() => {
    if (previa) return
    void prepararSaida()
    const sair = () => {
      if (!terminou.current && posicao.current > 0) salvarPosicaoAoSair(aula.id, posicao.current)
    }
    const escondeu = () => {
      if (document.visibilityState === "hidden") sair()
    }
    window.addEventListener("pagehide", sair)
    document.addEventListener("visibilitychange", escondeu)
    return () => {
      window.removeEventListener("pagehide", sair)
      document.removeEventListener("visibilitychange", escondeu)
      if (!terminou.current && Math.floor(posicao.current) !== Math.floor(ultimoSalvo.current)) void salvarPosicao(aula.id, posicao.current)
    }
  }, [aula.id, previa])

  // Eventos do player do provedor (iframe).
  const provedor = v?.provedor
  const url = v?.url
  useEffect(() => {
    if (!provedor || !url || provedor === "arquivo") return
    const destino = new URL(url).origin
    const enviar = (msg: unknown) => frame.current?.contentWindow?.postMessage(JSON.stringify(msg), destino)
    const inscrever = () => {
      if (provedor === "youtube") {
        enviar({ event: "listening", id: 1, channel: "widget" })
        enviar({ event: "command", func: "addEventListener", args: ["onStateChange"], id: 1, channel: "widget" })
      } else if (provedor === "vimeo") {
        enviar({ method: "addEventListener", value: "timeupdate" })
        enviar({ method: "addEventListener", value: "ended" })
      }
    }
    let respondeu = false
    const onMensagem = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      const ev = lerEvento(provedor, e.data)
      if (!ev) return
      respondeu = true
      if (ev.tipo === "pronto") inscrever()
      else if (ev.tipo === "fim") chegouAoFim()
      // O player avisa 0 s antes de pular para o ponto de retomada: zero não é posição nova.
      else if (ev.segundos >= 1) guardar(ev.segundos)
    }
    window.addEventListener("message", onMensagem)
    // O script do player carrega depois do iframe: o YouTube só responde ao "listening" depois disso.
    let tentativas = 0
    const t = window.setInterval(() => {
      if (respondeu || ++tentativas > 8) return window.clearInterval(t)
      inscrever()
    }, 1000)
    return () => {
      window.removeEventListener("message", onMensagem)
      window.clearInterval(t)
    }
  }, [provedor, url, versao, guardar, chegouAoFim])

  const assistirDeNovo = () => {
    terminou.current = false
    posicao.current = 0
    setFim(false)
    if (v?.provedor === "arquivo" && video.current) {
      video.current.currentTime = 0
      void video.current.play().catch(() => undefined)
    } else setVersao((n) => n + 1)
  }

  const ctl = "text-white hover:bg-white/10 hover:text-white focus-visible:ring-white/40"

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-brand-ocean text-white">
      {!v ? (
        <div className="absolute inset-0 flex flex-col justify-end gap-1 p-6">
          <span className="text-sm text-white/60">Aula {numero}</span>
          <span className="font-heading text-xl leading-tight font-semibold tracking-tight">{aula.titulo}</span>
          <span className="text-sm text-white/70">Esta aula ainda não tem vídeo.</span>
        </div>
      ) : v.provedor === "arquivo" ? (
        <video
          key={versao}
          ref={video}
          src={v.url}
          controls
          playsInline
          preload="metadata"
          aria-label={`Aula ${numero}: ${aula.titulo}`}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration
            if (inicio > 0 && (!Number.isFinite(d) || inicio < d - 5)) e.currentTarget.currentTime = inicio
          }}
          onTimeUpdate={(e) => guardar(e.currentTarget.currentTime)}
          onPause={(e) => {
            if (!e.currentTarget.ended) guardar(e.currentTarget.currentTime, true)
          }}
          onEnded={chegouAoFim}
          onError={() => setFalhou(true)}
          className="absolute inset-0 size-full bg-brand-ocean object-contain"
        />
      ) : (
        <iframe
          key={versao}
          ref={frame}
          src={enderecoDoIframe(v, versao > 0 ? 0 : inicio)}
          title={`Aula ${numero}: ${aula.titulo}`}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      )}

      {falhou && (
        <p role="alert" className="absolute inset-x-0 top-1/2 z-10 mx-auto w-fit max-w-[80%] -translate-y-1/2 rounded-md bg-brand-ocean/90 px-3 py-2 text-center text-sm">
          Não foi possível carregar o vídeo.{!previa && " Marque a aula como concluída abaixo."}
        </p>
      )}

      {fim && (
        <div className={cn("absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-brand-ocean/95 p-6 text-center")}>
          <p className="font-heading text-lg font-semibold tracking-tight">{previa ? "Fim da aula" : "Aula concluída"}</p>
          <p className="text-sm text-white/75">{fimTitulo}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {fimAcao}
            <Button size="sm" variant="ghost" className={ctl} onClick={assistirDeNovo}>
              Assistir de novo
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
