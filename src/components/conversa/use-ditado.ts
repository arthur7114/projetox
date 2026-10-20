import { useCallback, useEffect, useRef, useState } from "react"

// Ditado em português pela Web Speech API (PD-105): o microfone da caixa de conversa. Só existe onde o navegador tem
// reconhecimento de fala (Chrome, Edge, Safari); nos outros, `suportado` é falso e o botão nem aparece. O texto ditado
// entra no campo enquanto a pessoa fala (o parcial aparece e é trocado pelo final), sem enviar sozinho.

type Resultado = { isFinal: boolean; 0: { transcript: string } }
type EventoDeFala = Event & { resultIndex: number; results: ArrayLike<Resultado> }
type EventoDeErro = Event & { error: string }
type Reconhecedor = EventTarget & {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: EventoDeFala) => void) | null
  onerror: ((e: EventoDeErro) => void) | null
  onend: (() => void) | null
}
type Construtor = new () => Reconhecedor

function construtor(): Construtor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { SpeechRecognition?: Construtor; webkitSpeechRecognition?: Construtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** O texto de erro do ditado, na língua da tela; `null` quando não há o que dizer (a pessoa parou). */
const TEXTO_DO_ERRO: Record<string, string> = {
  "not-allowed": "O navegador não deixou usar o microfone. Libere o acesso nas permissões do site.",
  "service-not-allowed": "O navegador não deixou usar o microfone. Libere o acesso nas permissões do site.",
  "audio-capture": "Nenhum microfone encontrado.",
  network: "O ditado precisa de internet. Confira a conexão e tente de novo.",
}

/**
 * `texto` é o valor atual do campo e `aoMudar` o troca: o ditado acrescenta ao que já estava escrito. Devolve se o
 * navegador suporta, se está ouvindo, alternar e o último erro (para a tela mostrar).
 */
export function useDitado(texto: string, aoMudar: (t: string) => void) {
  const [suportado] = useState(() => construtor() !== null)
  const [ouvindo, setOuvindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const rec = useRef<Reconhecedor | null>(null)
  // O que estava no campo quando o ditado começou; o ditado vai depois disso.
  const base = useRef("")
  const finais = useRef("")
  const mudar = useRef(aoMudar)
  const atual = useRef(texto)
  useEffect(() => {
    mudar.current = aoMudar
    atual.current = texto
  }, [aoMudar, texto])

  useEffect(() => () => rec.current?.abort(), [])

  const parar = useCallback(() => rec.current?.stop(), [])

  const comecar = useCallback(() => {
    const C = construtor()
    if (!C) return
    const r = new C()
    r.lang = "pt-BR"
    r.continuous = true
    r.interimResults = true
    base.current = atual.current.trim() ? `${atual.current.trimEnd()} ` : ""
    finais.current = ""
    r.onresult = (e) => {
      let parcial = ""
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finais.current += res[0].transcript
        else parcial += res[0].transcript
      }
      mudar.current(`${base.current}${finais.current}${parcial}`.replace(/\s{2,}/g, " "))
    }
    r.onerror = (e) => {
      if (e.error !== "aborted" && e.error !== "no-speech") setErro(TEXTO_DO_ERRO[e.error] ?? "O ditado parou. Tente de novo.")
    }
    r.onend = () => {
      setOuvindo(false)
      rec.current = null
    }
    setErro(null)
    rec.current = r
    try {
      r.start()
      setOuvindo(true)
    } catch {
      setErro("O ditado não começou. Tente de novo.")
      rec.current = null
    }
  }, [])

  const alternar = useCallback(() => (rec.current ? parar() : comecar()), [comecar, parar])

  return { suportado, ouvindo, alternar, parar, erro }
}
