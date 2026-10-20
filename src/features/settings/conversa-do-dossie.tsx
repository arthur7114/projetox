import { useEffect, useRef, useState, type FormEvent } from "react"

import { Conversation, ConversationContent } from "@/components/ai-elements/conversation"
import { Message, MessageContent } from "@/components/ai-elements/message"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { conversarDossie, ERRO_DO_DOSSIE, type Dossie, type FalaDaConversa } from "@/lib/conta/dossie"

// 12 Configurações › Contexto da empresa › Conversar (PD-129): a IA pergunta sobre a empresa, uma coisa por vez, e cada
// resposta preenche o formulário ao lado (o rascunho). Nada é salvo aqui: a pessoa revisa e salva no formulário.
// Carrega só quando a pessoa abre a conversa (AI Elements fora do bundle de Configurações).

export default function ConversaDoDossie({
  empresa,
  rascunho,
  aoAtualizar,
  aoFechar,
}: {
  empresa: string
  rascunho: Partial<Dossie>
  aoAtualizar: (d: Dossie) => void
  aoFechar: () => void
}) {
  const [falas, setFalas] = useState<FalaDaConversa[]>([])
  const [texto, setTexto] = useState("")
  const [pensando, setPensando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pronto, setPronto] = useState(false)
  const rascunhoRef = useRef(rascunho)
  useEffect(() => {
    rascunhoRef.current = rascunho
  }, [rascunho])
  const campo = useRef<HTMLTextAreaElement>(null)

  // O que foi pedido por último, para o "Tentar de novo" repetir o mesmo pedido.
  const ultimo = useRef<FalaDaConversa[]>([])
  const vez = async (historico: FalaDaConversa[]) => {
    ultimo.current = historico
    setPensando(true)
    setErro(null)
    const r = await conversarDossie(empresa, historico, rascunhoRef.current)
    setPensando(false)
    if (!r.ok) {
      setErro(ERRO_DO_DOSSIE[r.erro] ?? "Não consegui responder agora. Tente de novo.")
      return
    }
    setFalas([...historico, { papel: "ia", texto: r.dados.resposta }])
    setPronto(r.dados.pronto)
    aoAtualizar(r.dados.dossie)
    requestAnimationFrame(() => campo.current?.focus())
  }

  // A primeira pergunta vem quando a conversa abre.
  const comecou = useRef(false)
  useEffect(() => {
    if (comecou.current) return
    comecou.current = true
    void vez([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const enviar = (e?: FormEvent) => {
    e?.preventDefault()
    const t = texto.trim()
    if (!t || pensando) return
    const historico = [...falas, { papel: "pessoa" as const, texto: t }]
    setFalas(historico)
    setTexto("")
    void vez(historico)
  }

  return (
    <section aria-label="Conversa sobre a empresa" className="flex flex-col gap-3 rounded-xl border bg-card p-3">
      <Conversation className="max-h-96 min-h-40">
        <ConversationContent className="gap-4 p-1">
          {falas.map((f, i) => (
            <Message key={i} from={f.papel === "ia" ? "assistant" : "user"}>
              <MessageContent className="whitespace-pre-line">{f.texto}</MessageContent>
            </Message>
          ))}
          {pensando && <Shimmer className="text-sm">{falas.length ? "Anotando no dossiê…" : "Preparando a primeira pergunta…"}</Shimmer>}
        </ConversationContent>
      </Conversation>
      {erro && (
        <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          {erro}
          <Button variant="outline" size="xs" onClick={() => void vez(ultimo.current)} disabled={pensando}>
            Tentar de novo
          </Button>
        </p>
      )}
      <form onSubmit={enviar} className="flex flex-col gap-2">
        <label htmlFor="dossie-conversa" className="sr-only">
          Sua resposta
        </label>
        <Textarea
          id="dossie-conversa"
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              enviar()
            }
          }}
          maxLength={2000}
          placeholder="Responda com as suas palavras"
          className="min-h-16"
          disabled={pensando && falas.length === 0}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm" disabled={!texto.trim() || pensando}>
            Enviar
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={aoFechar}>
            {pronto ? "Revisar no formulário" : "Fechar a conversa"}
          </Button>
          <span className="text-xs text-muted-foreground sm:ml-auto">As respostas preenchem o formulário abaixo. Nada é salvo até você salvar.</span>
        </div>
      </form>
    </section>
  )
}
