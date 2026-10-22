import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type UIMessage } from "ai"
import { useRef, useState, type ReactNode } from "react"
import { Link } from "react-router"

import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { Button } from "@/components/ui/button"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"

// A conversa curta dentro de uma tela (PD-105 · PD-147 · PD-150): a caixa única no topo e as trocas logo abaixo, sem
// sair da página, na coluna de leitura (PD-161). Serve a Relatórios (criar conversando) e a Metas (metas por conversa).
// Fala com a API pelo `DefaultChatTransport` (useChat), com a sessão; a resposta traz o texto da IA e as partes de dado
// da tela (o rascunho, as metas propostas), que quem usa desenha em `parte`. As sugestões e o aviso de IA desligada são
// comuns.

type Dados = { suggestions: { items: string[] }; notice: { texto: string; to?: string; rotulo?: string } } & Record<string, unknown>
export type MensagemDaTela = UIMessage<{ at?: string }, Dados>

/** As últimas trocas vão ao servidor (lá, até 40 mensagens e 60 KB). */
const ENVIADAS = 14

export function ConversaNaTela({
  api,
  id,
  rotulo,
  placeholder,
  sugestoes = [],
  parte,
  bloqueado = false,
  acima,
  rodape,
  rotuloDoAguardo = "Pensando…",
  onErro,
  empresa,
}: {
  api: string
  id: string
  rotulo: string
  placeholder: string
  /** As sugestões da conversa vazia. */
  sugestoes?: string[]
  /** Desenha uma parte de dado da resposta (a da tela); `null` não desenha nada. */
  parte: (tipo: string, dado: unknown, ultima: boolean) => ReactNode
  bloqueado?: boolean
  acima?: ReactNode
  rodape?: ReactNode
  rotuloDoAguardo?: string
  /** O código de erro da API (ia_sem_configuracao, ia_limite_da_reserva…), para a tela dizer o que fazer. */
  onErro?: (codigo: string | null) => void
  /** A empresa das imagens: com ela, a caixa aceita prints (clipe, colar, arrastar na janela · PD-089 · PD-209). */
  empresa?: string
}) {
  const [texto, setTexto] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [erroDoAnexo, setErroDoAnexo] = useState<string | null>(null)
  const [transport] = useState(
    () =>
      new DefaultChatTransport<MensagemDaTela>({
        api,
        prepareSendMessagesRequest: async ({ id: conversa, messages }) => {
          const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
          const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
          return { headers, body: { id: conversa, messages: messages.slice(-ENVIADAS) } }
        },
      }),
  )
  const { messages, sendMessage, status, stop, setMessages } = useChat<MensagemDaTela>({
    transport,
    onError: (e) => onErro?.(/"erro":"(\w+)"/.exec(e.message)?.[1] ?? "erro"),
  })
  const area = useRef<HTMLDivElement>(null)
  const busy = status === "submitted" || status === "streaming"
  const ultima = messages[messages.length - 1]

  const enviar = (t: string) => {
    const q = t.trim()
    if (!q || busy || bloqueado) return
    onErro?.(null)
    setTexto("")
    void sendMessage({ text: q })
  }

  /** O envio da caixa: as imagens sobem antes e a mensagem leva só a referência. Falhou: texto e imagens ficam. */
  const enviarDaCaixa = async ({ text, files }: MensagemDaCaixa) => {
    const q = text.trim()
    if (!q || busy || bloqueado || enviando) throw new Error("ocupado")
    setErroDoAnexo(null)
    if (!files.length || !empresa) return enviar(q)
    setEnviando(true)
    const r = await enviarAnexos(empresa, files)
    setEnviando(false)
    if (r.erro || !r.partes.length) {
      setErroDoAnexo(TEXTO_DO_ERRO_DE_ANEXO[r.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo.")
      throw new Error(r.erro ?? "anexo")
    }
    onErro?.(null)
    setTexto("")
    void sendMessage({ text: q, files: r.partes })
  }

  return (
    // Na coluna de leitura (PD-161), alinhada ao título do cartão que a abriga.
    <div className="flex w-full max-w-[45rem] flex-col gap-3" data-slot="conversa-na-tela">
      {messages.length > 0 && (
        <div ref={area} className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto" aria-live="polite">
          {messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent className={m.role === "assistant" ? "w-full max-w-none" : undefined}>
                {m.parts.map((p, i) => {
                  if (p.type === "text") return m.role === "assistant" ? <MessageResponse key={i}>{p.text}</MessageResponse> : <span key={i}>{p.text}</span>
                  if (p.type === "data-suggestions")
                    return m.id === ultima?.id ? (
                      <Suggestions key={i} aria-label="Respostas prontas">
                        {(p.data as Dados["suggestions"]).items.map((s) => (
                          <Suggestion key={s} suggestion={s} onClick={enviar} disabled={busy || bloqueado} className="h-auto min-h-8 rounded-md px-3 py-1 text-left font-normal whitespace-normal">
                            {s}
                          </Suggestion>
                        ))}
                      </Suggestions>
                    ) : null
                  if (p.type === "data-notice") {
                    const n = p.data as Dados["notice"]
                    return (
                      <p key={i} className="text-sm">
                        {n.texto}{" "}
                        {n.to && (
                          <Link to={n.to} className="font-medium text-link underline-offset-4 hover:underline">
                            {n.rotulo ?? "Abrir"}
                          </Link>
                        )}
                      </p>
                    )
                  }
                  if (p.type.startsWith("data-")) return <div key={i}>{parte(p.type.slice(5), (p as { data: unknown }).data, m.id === ultima?.id)}</div>
                  return null
                })}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <Shimmer className="text-sm">{rotuloDoAguardo}</Shimmer>}
        </div>
      )}
      {acima}
      {erroDoAnexo && (
        <p role="alert" className="text-xs text-destructive">
          {erroDoAnexo}
        </p>
      )}
      <CaixaDeConversa
        id={id}
        valor={texto}
        onValor={setTexto}
        onEnviar={enviarDaCaixa}
        status={status}
        enviando={enviando}
        onParar={stop}
        bloqueado={bloqueado}
        placeholder={placeholder}
        rotulo={rotulo}
        sugestoes={messages.length ? [] : sugestoes}
        onSugestao={enviar}
        sugestoesAbaixo
        rodape={rodape}
        anexos={
          empresa
            ? {
                aceita: TIPOS_DE_IMAGEM,
                maximo: MAXIMO_DE_ANEXOS,
                tamanho: TAMANHO_MAXIMO,
                leImagem: true,
                onErro: (codigo, mensagem) => setErroDoAnexo(TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem),
                naPagina: true,
              }
            : false
        }
      />
      {messages.length > 0 && !busy && (
        <Button variant="ghost" size="xs" className="self-start" onClick={() => setMessages([])}>
          Começar de novo
        </Button>
      )}
    </div>
  )
}
