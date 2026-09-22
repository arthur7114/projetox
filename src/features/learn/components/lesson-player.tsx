import { Captions, CaptionsOff, Loader2, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw } from "lucide-react"
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { useLearn } from "@/app/use-learn"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { fmtClock, SAMPLE_VIDEO, type Course, type Lesson } from "@/mocks/learn"
import { cn } from "@/lib/utils"

const RATES = [1, 1.25, 1.5, 2]

/**
 * Player da aula (09.2 · PD-035 revisão). Toca um `<video>` de verdade: o mesmo vídeo de exemplo
 * (`SAMPLE_VIDEO`, 18 min) serve a todas as aulas do mock e termina na duração da aula, para o
 * relógio do player bater com a duração da lista. Antes do primeiro play aparece o quadro-título da
 * aula. Controles próprios sobre o vídeo: tocar/pausar, ±10 s, buscar, velocidade, legenda, tela
 * cheia, retomar de onde parou (posição no `LearnProvider`) e concluir ao chegar no fim.
 */
export function LessonPlayer({
  course: c,
  lesson: x,
  number,
  moduleLabel,
  endTitle,
  endAction,
  onEnded,
}: {
  course: Course
  lesson: Lesson
  number: number
  /** "Módulo 2 · Públicos e criativos" */
  moduleLabel: string
  /** O que vem depois do fim (próxima aula · certificado · aula pendente): decide a tela. */
  endTitle: string
  endAction: ReactNode
  onEnded: () => void
}) {
  const { positionOf, savePosition } = useLearn()
  const dur = x.seconds
  const start = positionOf(x.id)
  const [time, setTime] = useState(() => (start >= dur - 1 ? 0 : start))
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [rate, setRate] = useState(1)
  const [captions, setCaptions] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [started, setStarted] = useState(start > 0 && start < dur - 1)
  const [buffering, setBuffering] = useState(false)
  const [failed, setFailed] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const timeRef = useRef(time)
  const endedRef = useRef(onEnded)
  const labelId = useId()

  useEffect(() => {
    endedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate
  }, [rate])

  // Sair da aula no meio guarda onde parou; voltar retoma dali.
  useEffect(() => () => savePosition(x.id, timeRef.current >= dur ? 0 : Math.floor(timeRef.current)), [x.id, dur, savePosition])

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener("fullscreenchange", onFs)
    return () => document.removeEventListener("fullscreenchange", onFs)
  }, [])

  // Fim da aula: a duração da aula, não a do arquivo (o vídeo de exemplo é o mesmo para todas).
  const finish = () => {
    if (ended) return
    videoRef.current?.pause()
    timeRef.current = dur
    setTime(dur)
    setPlaying(false)
    setEnded(true)
    savePosition(x.id, 0)
    endedRef.current()
  }
  // Levar o cursor ao fim equivale a assistir até o fim, como o evento "ended" de um vídeo real.
  const seek = (s: number) => {
    const nt = Math.max(0, Math.min(dur, s))
    if (nt >= dur) return finish()
    if (videoRef.current) videoRef.current.currentTime = nt
    timeRef.current = nt
    setTime(nt)
    setEnded(false)
    setStarted(true)
    savePosition(x.id, Math.floor(nt))
  }
  const toggle = () => {
    const v = videoRef.current
    if (!v || failed) return
    if (ended || timeRef.current >= dur) {
      seek(0)
      void v.play().catch(() => setFailed(true))
      return
    }
    if (v.paused) void v.play().catch(() => setFailed(true))
    else v.pause()
  }
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.()
    else void stageRef.current?.requestFullscreen?.()
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement
    if (t.closest("[data-slot=slider]")) return
    const k = e.key.toLowerCase()
    if ((k === " " || k === "k") && t.tagName !== "BUTTON" && t.tagName !== "A") {
      e.preventDefault()
      toggle()
    } else if (k === "arrowleft" || k === "j") {
      e.preventDefault()
      seek(timeRef.current - 10)
    } else if (k === "arrowright" || k === "l") {
      e.preventDefault()
      seek(timeRef.current + 10)
    } else if (k === "c") setCaptions((v) => !v)
    else if (k === "f") toggleFullscreen()
  }

  const ctl = "text-white hover:bg-white/10 hover:text-white focus-visible:ring-white/40"

  return (
    <div
      ref={stageRef}
      role="group"
      aria-roledescription="player de vídeo"
      aria-label={`Aula ${number}: ${x.title}`}
      aria-keyshortcuts="Space K J L ArrowLeft ArrowRight C F"
      tabIndex={0}
      onKeyDown={onKey}
      className={cn("group/player @container relative flex aspect-video w-full flex-col overflow-hidden rounded-xl bg-brand-navy text-white outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", fullscreen && "rounded-none")}
    >
      <video
        ref={videoRef}
        aria-hidden
        tabIndex={-1}
        playsInline
        preload="metadata"
        onClick={toggle}
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = timeRef.current
          e.currentTarget.playbackRate = rate
        }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime
          if (t >= dur) return finish()
          timeRef.current = t
          setTime(t)
        }}
        onPlay={() => {
          setPlaying(true)
          setStarted(true)
          setEnded(false)
        }}
        onPause={() => {
          setPlaying(false)
          if (timeRef.current < dur) savePosition(x.id, Math.floor(timeRef.current))
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onEnded={finish}
        onError={() => setFailed(true)}
        className="absolute inset-0 size-full cursor-pointer bg-brand-navy object-contain"
      >
        {SAMPLE_VIDEO.map((v) => (
          <source key={v.src} src={v.src} type={v.type} />
        ))}
      </video>

      {/* Quadro-título da aula antes do primeiro play (o vídeo de exemplo é o mesmo para todas). */}
      {!started && (
      <div aria-hidden onClick={toggle} className="absolute inset-0 flex cursor-pointer flex-col justify-between bg-brand-navy p-4 text-left @md:p-6 @2xl:p-10">
        <span className="hidden items-center gap-2 text-[11px] font-medium tracking-wide text-white/60 uppercase @md:flex">
          <span className="size-1.5 rounded-full bg-brand-aqua" />
          {c.category} · {moduleLabel}
        </span>
        <span className="flex max-w-[34ch] flex-col gap-1 @md:gap-2">
          <span className="text-xs text-white/60 @md:text-sm">Aula {number}</span>
          <span className="line-clamp-2 font-heading text-base leading-tight font-semibold tracking-tight @md:text-xl @2xl:text-3xl">{x.title}</span>
          <span className="hidden text-sm text-white/60 @md:block">{c.instructor}</span>
        </span>
        <span />
      </div>
      )}

      {failed && (
        <p role="alert" className="absolute inset-x-0 top-1/2 z-10 mx-auto w-fit max-w-[80%] -translate-y-1/2 rounded-md bg-brand-navy/90 px-3 py-2 text-center text-sm">
          Não foi possível carregar o vídeo de exemplo. Marque a aula como concluída abaixo.
        </p>
      )}

      {buffering && playing && !failed && (
        <span role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 aria-hidden className="size-8 animate-spin text-white/80" />
          <span className="sr-only">Carregando vídeo</span>
        </span>
      )}

      {!playing && !ended && !failed && (
        <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex size-12 items-center justify-center rounded-full @md:size-16 bg-white/15 ring-1 ring-white/25 backdrop-blur-sm transition-transform group-hover/player:scale-105">
            <Play className="ml-1 size-5 fill-white @md:size-7" />
          </span>
        </span>
      )}

      {ended && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-brand-navy/95 p-6 text-center">
          <span className="text-[11px] font-medium tracking-wide text-white/60 uppercase">Aula concluída</span>
          <p className="font-heading text-lg font-semibold tracking-tight">{endTitle}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {endAction}
            <Button size="sm" variant="ghost" className={ctl} onClick={toggle}>
              <RotateCcw data-icon="inline-start" />
              Assistir de novo
            </Button>
          </div>
        </div>
      )}

      {captions && playing && (
        <p aria-hidden className="pointer-events-none absolute inset-x-0 bottom-16 mx-auto w-fit max-w-[80%] rounded-md bg-brand-navy/85 px-3 py-1 text-center text-sm leading-snug max-@md:hidden @2xl:bottom-20 @2xl:text-base">
          {x.summary}
        </p>
      )}

      <div className="relative z-20 mt-auto flex flex-col gap-1 bg-gradient-to-t from-brand-navy to-transparent px-3 pt-8 pb-2 sm:px-4">
        <span id={labelId} className="sr-only">
          Posição na aula, em segundos
        </span>
        <Slider value={[time]} min={0} max={dur} step={1} onValueChange={(v) => seek(Array.isArray(v) ? v[0] : v)} aria-labelledby={labelId} className="[&_[data-slot=slider-range]]:bg-brand-aqua [&_[data-slot=slider-track]]:bg-white/25" />
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" className={ctl} onClick={toggle} disabled={failed} aria-label={playing ? "Pausar" : ended ? "Assistir de novo" : "Reproduzir"}>
            {playing ? <Pause className="fill-white" /> : <Play className="fill-white" />}
          </Button>
          <Button variant="ghost" size="icon-sm" className={ctl} onClick={() => seek(time - 10)} aria-label="Voltar 10 segundos">
            <RotateCcw />
          </Button>
          <Button variant="ghost" size="icon-sm" className={ctl} onClick={() => seek(time + 10)} aria-label="Avançar 10 segundos">
            <RotateCw />
          </Button>
          <span className="ml-1 text-xs whitespace-nowrap tabular-nums text-white/85" aria-live="off">
            {fmtClock(time)} / {fmtClock(dur)}
          </span>
          <span className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="xs" className={cn(ctl, "tabular-nums")} onClick={() => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length])} aria-label={`Velocidade ${String(rate).replace(".", ",")}x. Trocar velocidade`}>
              {String(rate).replace(".", ",")}x
            </Button>
            <Button variant="ghost" size="icon-sm" className={ctl} onClick={() => setCaptions((v) => !v)} aria-pressed={captions} aria-label="Legenda">
              {captions ? <Captions /> : <CaptionsOff />}
            </Button>
            <Button variant="ghost" size="icon-sm" className={ctl} onClick={toggleFullscreen} aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"}>
              {fullscreen ? <Minimize /> : <Maximize />}
            </Button>
          </span>
        </div>
      </div>
    </div>
  )
}
