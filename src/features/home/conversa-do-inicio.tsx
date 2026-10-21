import { Chat, useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { useCallback, useEffect, useState } from "react"

import { Shimmer } from "@/components/ai-elements/shimmer"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { AnswerBlocks } from "@/components/shell/ask-answer"
import { useAskContext } from "@/components/shell/ask-context"
import { IaDesligada } from "@/components/shell/ask-panel-sem-dado"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { WidgetCartao } from "@/components/widgets/widget"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa } from "@/lib/conta/ia"
import { imagensDaMensagem, textoDaMensagem, type MensagemDaIa } from "@/lib/ia/mensagem"
import { sugestoesIniciais } from "@/lib/ia/sugestoes"

// A conversa no topo do Início (PD-135): a caixa única (PD-105) com o Copiloto do Perguntar à IA (a mesma rota, a mesma
// gravação da conversa no banco). A caixa e a resposta ficam na coluna de leitura (PD-161), não na largura da página; a
// resposta abre ali mesmo, embaixo da caixa, com os widgets (PD-104) um embaixo do outro. A pergunta pode levar o print
// (PD-089), como no painel. "Ver a conversa inteira" leva ao painel expandido, com as mesmas mensagens, para continuar.
// Carrega sob demanda (o AI SDK e os AI Elements não entram no bundle do Início). Sem custo nem saldo à vista (PD-131).

const SEM_LEITURA_DE_IMAGEM = "O modelo que responde neste espaço não lê imagem."

const ERROS: Record<string, string> = {
  ia_limite_da_reserva: "A reserva de IA da The Growth acabou este mês. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial.",
  dados_invalidos: "A pergunta não pôde ser lida. Encurte o texto e tente de novo.",
}

/** O envio não sai (resposta em andamento, IA desligada): o campo guarda o texto. */
const NAO_SAIU = new Error("nao_saiu")

type Parte = MensagemDaIa["parts"][number]
type ParteDeFerramenta = Extract<Parte, { toolCallId: string }>
const ehFerramenta = (p: Parte): p is ParteDeFerramenta => p.type.startsWith("tool-")
const emFrase = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) && !/Ads|GA4|Shopify/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

/** O que a IA está fazendo agora, lido das consultas que chegam (como no Perguntar à IA, contrato 05). */
function statusDe(resposta: MensagemDaIa | undefined): string {
  const consultas = resposta?.parts.filter(ehFerramenta) ?? []
  const aberta = consultas.find((p) => p.state === "input-streaming" || p.state === "input-available")
  if (aberta) return `Consultando ${emFrase((aberta as { title?: string }).title ?? aberta.type.replace(/^tool-/, ""))}…`
  return consultas.length ? "Preparando a resposta…" : "Lendo a pergunta…"
}

export function ConversaDoInicio({ empresa }: { empresa: EmpresaReal }) {
  const { screen, continuarConversa } = useAskContext()
  const { periodo, comparar } = usePeriodoReal()
  const { dados: ia } = useIa(empresa.id)
  const [aviso, setAviso] = useState<string | null>(null)
  const [iaCaiu, setIaCaiu] = useState(false)

  const criar = useCallback(
    () =>
      new Chat<MensagemDaIa>({
        id: crypto.randomUUID(),
        transport: new DefaultChatTransport<MensagemDaIa>({
          api: `/api/empresas/${empresa.id}/perguntar`,
          // O contexto do Início e o período do topo (as datas, não só o rótulo) vão no `body` de cada pergunta.
          prepareSendMessagesRequest: async ({ id, messages, body }) => {
            const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
            const headers: Record<string, string> = {}
            if (token) headers.Authorization = `Bearer ${token}`
            return {
              headers,
              body: { ...body, id, messages },
            }
          },
        }),
        onError: (e) => {
          const codigo = /"erro":"(\w+)"/.exec(e.message)?.[1] ?? ""
          if (codigo === "ia_sem_configuracao") setIaCaiu(true)
          else setAviso(ERROS[codigo] ?? "Não foi possível responder agora. Tente de novo.")
        },
      }),
    [empresa.id],
  )
  const [chat, setChat] = useState(criar)

  const desligada = (!!ia && !ia.ligada) || iaCaiu
  // Levar a conversa ao painel: ele continua a mesma (o id e as mensagens); aqui a caixa recomeça, para as duas não
  // gravarem históricos diferentes na mesma conversa.
  const verInteira = () => {
    continuarConversa({ id: chat.id, mensagens: chat.messages, contexto: screen })
    setAviso(null)
    setChat(criar())
  }

  return (
    <div className={`${COLUNA_DA_CONVERSA} flex flex-col gap-3`} data-conversa-da-tela>
      {desligada ? (
        <div role="status" className="rounded-xl border bg-card px-4 py-3">
          <IaDesligada empresa={empresa} gerente={ia?.gerente} />
        </div>
      ) : (
        <Conversa
          key={chat.id}
          chat={chat}
          empresa={empresa.id}
          leImagem={ia?.modelo?.imagem !== false}
          bloqueado={!ia}
          aviso={aviso}
          limparAviso={() => setAviso(null)}
          onAviso={setAviso}
          corpo={{ contexto: screen, periodo, comparar }}
          sugestoes={sugestoesIniciais(screen, vocabDe(empresa.vocabulario))}
          rodape={ia?.modelo ? `${ia.modelo.nome} responde` : null}
          onVerInteira={verInteira}
        />
      )}
    </div>
  )
}

function Conversa({
  chat,
  empresa,
  leImagem,
  corpo,
  bloqueado,
  aviso,
  limparAviso,
  onAviso,
  sugestoes,
  rodape,
  onVerInteira,
}: {
  chat: Chat<MensagemDaIa>
  empresa: string
  /** O modelo do espaço lê imagem (PD-089). */
  leImagem: boolean
  /** O que cada pergunta leva além das mensagens: o contexto da tela e o período do topo. */
  corpo: Record<string, unknown>
  /** A IA ainda não foi lida: a pergunta fica na fila e sai quando ela chega. */
  bloqueado: boolean
  aviso: string | null
  limparAviso: () => void
  onAviso: (texto: string) => void
  sugestoes: string[]
  rodape: string | null
  onVerInteira: () => void
}) {
  const { messages, status, stop } = useChat<MensagemDaIa>({ chat })
  const [rascunho, setRascunho] = useState("")
  // A pergunta feita antes de o estado da IA chegar (a caixa carrega sob demanda e lê `/ia` por último): sai assim que
  // ele chega. Antes, o Enter com o botão Enviar desligado não fazia nada e a pergunta se perdia sem aviso.
  const [naFila, setNaFila] = useState<string | null>(null)
  const ocupada = status === "submitted" || status === "streaming"
  // As imagens da pergunta subindo (PD-089): nada mais sai até terminar.
  const [enviando, setEnviando] = useState(false)

  const perguntar = (texto: string): boolean => {
    const q = texto.trim()
    if (!q || ocupada || naFila) return false
    limparAviso()
    if (bloqueado) {
      setNaFila(q)
      return true
    }
    const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    // Não espera a resposta: o campo já fica livre e a linha de status mostra as consultas.
    void chat.sendMessage({ parts: [{ type: "text", text: q }], metadata: { at } }, { body: corpo })
    return true
  }
  useEffect(() => {
    if (bloqueado || !naFila) return
    // Fora do corpo do efeito (e cancelável): no modo estrito o efeito roda duas vezes, e a pergunta sai uma só.
    const t = window.setTimeout(() => {
      setNaFila(null)
      const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      void chat.sendMessage({ parts: [{ type: "text", text: naFila }], metadata: { at } }, { body: corpo })
    }, 0)
    return () => window.clearTimeout(t)
    // `corpo` é um objeto novo a cada render; só a chegada do estado da IA (ou a pergunta na fila) conta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloqueado, naFila, chat])
  const enviar = async ({ text, files }: MensagemDaCaixa) => {
    if (!files.length) {
      if (!text.trim()) return
      if (!perguntar(text)) throw NAO_SAIU
      setRascunho("")
      return
    }
    // Com o print: as imagens sobem antes (a mensagem leva só a referência `anexo:<id>`); falhou, o campo guarda tudo.
    if (ocupada || naFila || bloqueado || enviando) throw NAO_SAIU
    if (!leImagem) {
      onAviso(SEM_LEITURA_DE_IMAGEM)
      throw NAO_SAIU
    }
    limparAviso()
    setEnviando(true)
    const r = await enviarAnexos(empresa, files)
    setEnviando(false)
    if (r.erro || !r.partes.length) {
      onAviso(TEXTO_DO_ERRO_DE_ANEXO[r.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo.")
      throw NAO_SAIU
    }
    const q = text.trim()
    const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    const partes: FileUIPart[] = r.partes
    void chat.sendMessage({ parts: [...partes, ...(q ? [{ type: "text" as const, text: q }] : [])], metadata: { at } }, { body: corpo })
    setRascunho("")
  }

  // Só a última troca fica à vista no Início; a conversa inteira abre no painel.
  const iPergunta = messages.findLastIndex((m) => m.role === "user")
  const pergunta = iPergunta >= 0 ? messages[iPergunta] : undefined
  const resposta = iPergunta >= 0 ? messages.slice(iPergunta + 1).findLast((m) => m.role === "assistant") : undefined
  const answer = resposta?.parts.find((p) => p.type === "data-answer")?.data
  const widgets = resposta?.parts.flatMap((p) => (p.type === "data-widget" ? [p.data] : [])) ?? []
  const proximas = !ocupada ? (resposta?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? []) : []
  const status_ = ocupada && !answer ? statusDe(resposta) : null

  return (
    <>
      <CaixaDeConversa
        id="inicio-composer"
        valor={rascunho}
        onValor={setRascunho}
        onEnviar={enviar}
        status={naFila ? "submitted" : status}
        onParar={naFila ? () => setNaFila(null) : stop}
        enviando={enviando}
        rotulo="Pergunte sobre a sua conta"
        placeholder="Pergunte sobre a sua conta…"
        sugestoes={pergunta ? proximas : sugestoes}
        onSugestao={(s) => void perguntar(s)}
        sugestoesAbaixo={!pergunta && !naFila}
        acima={
          aviso && (
            <p role="status" className="rounded-xl bg-muted/60 px-3 py-2 text-xs">
              {aviso}
            </p>
          )
        }
        rodape={rodape}
        anexos={{
          aceita: TIPOS_DE_IMAGEM,
          maximo: MAXIMO_DE_ANEXOS,
          tamanho: TAMANHO_MAXIMO,
          leImagem,
          semLeitura: SEM_LEITURA_DE_IMAGEM,
          onErro: (codigo, mensagem) => onAviso(leImagem ? (TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem) : SEM_LEITURA_DE_IMAGEM),
        }}
        grande
      />
      {naFila && (
        <section aria-label="Resposta da IA" aria-live="polite" className="flex flex-col gap-3 rounded-xl border bg-card p-4" data-slot="resposta-do-inicio">
          <p className="text-sm text-muted-foreground">
            Você perguntou: <span className="text-foreground">{naFila}</span>
          </p>
          <p role="status" className="text-xs">
            <Shimmer as="span" duration={1.5}>
              Lendo a pergunta…
            </Shimmer>
          </p>
        </section>
      )}
      {!naFila && pergunta && (
        <section aria-label="Resposta da IA" aria-live="polite" className="flex flex-col gap-3 rounded-xl border bg-card p-4" data-slot="resposta-do-inicio">
          <p className="text-sm text-muted-foreground">
            Você perguntou:{" "}
            <span className="text-foreground">
              {textoDaMensagem(pergunta) || "o que a imagem mostra"}
              {imagensDaMensagem(pergunta).length > 0 && <span className="text-muted-foreground"> (com {imagensDaMensagem(pergunta).length === 1 ? "1 imagem" : `${imagensDaMensagem(pergunta).length} imagens`})</span>}
            </span>
          </p>
          {status_ && (
            <p role="status" className="text-xs">
              <Shimmer as="span" duration={1.5}>
                {status_}
              </Shimmer>
            </p>
          )}
          {(() => {
            const desenhos =
              widgets.length > 0 ? (
                // Um embaixo do outro, na largura da coluna (PD-161): cada widget com espaço para ler.
                <div className="flex flex-col gap-3">
                  {widgets.map((w, i) => (
                    <WidgetCartao key={`${w.tipo}-${i}`} w={w} cx={{ moeda: w.moeda ?? "BRL", somenteLeitura: false, compacto: true }} className="gap-3 py-3 [--card-spacing:--spacing(3)]" />
                  ))}
                </div>
              ) : null
            return answer ? <AnswerBlocks a={answer} widgets={desenhos} onRetry={!ocupada ? () => void perguntar(textoDaMensagem(pergunta)) : undefined} /> : desenhos
          })()}
          {!ocupada && resposta && (
            <Button type="button" variant="outline" size="sm" onClick={onVerInteira} className="self-start">
              Ver a conversa inteira
            </Button>
          )}
        </section>
      )}
    </>
  )
}
