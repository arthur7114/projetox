import { Chat, useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { useCallback, useEffect, useState } from "react"

import { Message, MessageContent } from "@/components/ai-elements/message"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { useAskContext } from "@/components/shell/ask-context"
import { IaDesligada } from "@/components/shell/ask-panel-sem-dado"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { RespostaDaIa } from "@/features/ask-ai/resposta-da-ia"
import { LuzNaBorda } from "@/features/home/luz-na-borda"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa } from "@/lib/conta/ia"
import { imagensDaMensagem, textoDaMensagem, type MensagemDaIa } from "@/lib/ia/mensagem"
import { sugestoesIniciais } from "@/lib/ia/sugestoes"
import { cn } from "@/lib/utils"

// A conversa no topo do Início (PD-135): a caixa única (PD-105) com o Copiloto do Perguntar à IA (a mesma rota, a mesma
// gravação da conversa no banco). A caixa e a resposta ficam na coluna de leitura de 720 px (PD-161), alinhada ao
// título da tela (PD-164); a resposta abre ali mesmo, embaixo da caixa, sem cartão em volta: a pergunta na bolha e a
// resposta na ordem da direção visual (PD-165), com as barras trabalhando, o que a IA consultou, a frase, os widgets
// (PD-104), a evidência e a ação. A pergunta pode levar o print (PD-089), como no painel. "Ver a conversa inteira" leva
// ao painel expandido, com as mesmas mensagens, para continuar. Ao abrir a tela, uma volta de luz passa na borda da
// caixa, uma vez. Carrega sob demanda (o AI SDK e os AI Elements não entram no bundle do Início). Sem custo nem saldo à
// vista (PD-131).

/** O instante do envio da pergunta, para o "pronto em" da resposta. */
const agora = () => performance.now()
const SEM_LEITURA_DE_IMAGEM = "O modelo que responde neste espaço não lê imagem."

const ERROS: Record<string, string> = {
  ia_limite_da_reserva: "A reserva de IA da The Growth acabou este mês. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial.",
  dados_invalidos: "A pergunta não pôde ser lida. Encurte o texto e tente de novo.",
}

/** O envio não sai (resposta em andamento, IA desligada): o campo guarda o texto. */
const NAO_SAIU = new Error("nao_saiu")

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
    // A coluna de 720 px alinhada à esquerda, na mesma borda do título e dos números (PD-164).
    <div className={cn(COLUNA_DA_CONVERSA, "mx-0 flex flex-col gap-4")} data-conversa-da-tela>
      {desligada ? (
        // A caixa desligada (direção visual › 3.1): no lugar dela, o que falta para a IA responder.
        <div role="status" className="flex items-start gap-3 rounded-[11.2px] border bg-card px-4 py-3.5 shadow-e1">
          <BarrasDaMarca modo="parado" className="mt-0.5 size-5" />
          <IaDesligada empresa={empresa} gerente={ia?.gerente} />
        </div>
      ) : (
        // A luz passa uma vez quando a tela abre, não a cada conversa nova da caixa.
        <LuzNaBorda className="flex flex-col gap-4">
          <Conversa
            key={chat.id}
            chat={chat}
            empresa={empresa.id}
            nome={empresa.nome}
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
        </LuzNaBorda>
      )}
    </div>
  )
}

function Conversa({
  chat,
  empresa,
  nome,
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
  /** O nome da empresa, no placeholder (o que dá para pedir e sobre quem). */
  nome: string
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
  // O envio da pergunta, para o "pronto em" da resposta.
  const [enviadaEm, setEnviadaEm] = useState<number | null>(null)

  const perguntar = (texto: string): boolean => {
    const q = texto.trim()
    if (!q || ocupada || naFila) return false
    limparAviso()
    setEnviadaEm(agora())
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
    setEnviadaEm(agora())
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
  const proximas = !ocupada ? (resposta?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? []) : []
  const textoDaPergunta = naFila ?? (pergunta ? textoDaMensagem(pergunta) : "")
  const imagens = pergunta && !naFila ? imagensDaMensagem(pergunta).length : 0
  // A pergunta saiu e nada voltou (a rede caiu, a API recusou): o erro fica dentro da resposta, com "Tentar de novo".
  const falhou = !!pergunta && !naFila && !ocupada && !resposta?.parts.some((p) => p.type === "data-answer")

  return (
    <>
        <CaixaDeConversa
          id="inicio-composer"
          valor={rascunho}
          onValor={(v) => setRascunho(v)}
          onEnviar={enviar}
          status={naFila ? "submitted" : status}
          onParar={naFila ? () => setNaFila(null) : stop}
          enviando={enviando}
          rotulo="Pergunte sobre a sua conta"
          placeholder={`Pergunte sobre ${nome}: campanhas, criativos, metas…`}
          sugestoes={pergunta ? proximas : sugestoes}
          onSugestao={(s) => void perguntar(s)}
          sugestoesAbaixo={!pergunta && !naFila}
          acima={
            aviso &&
            !falhou && (
              <p role="status" className="rounded-lg bg-muted/70 px-3 py-2 text-xs text-ink-2">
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
      {(naFila || pergunta) && (
        // A resposta ali mesmo, sem cartão em volta (a conversa não mora em cartão · DESIGN.md): a pergunta na bolha à
        // direita e a resposta na largura da coluna.
        <section aria-label="Resposta da IA" aria-live="polite" className="flex flex-col gap-4 pt-2" data-slot="resposta-do-inicio">
          <Message key={pergunta?.id ?? "na-fila"} from="user" className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200">
            <MessageContent className="rounded-[11.2px] bg-muted text-sm/5">
              <p>
                <span className="sr-only">Você perguntou: </span>
                {textoDaPergunta || "O que a imagem mostra?"}
                {imagens > 0 && <span className="text-muted-foreground"> (com {imagens === 1 ? "1 imagem" : `${imagens} imagens`})</span>}
              </p>
            </MessageContent>
          </Message>
          {falhou ? (
            <p role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]/[18px] text-bad">
              {aviso ?? "Não foi possível responder agora."}
              <Button type="button" variant="outline" size="xs" onClick={() => void perguntar(textoDaPergunta)}>
                Tentar de novo
              </Button>
            </p>
          ) : (
            <RespostaDaIa
              key={resposta?.id ?? `pendente-${pergunta?.id ?? "fila"}`}
              mensagem={naFila ? undefined : resposta}
              respondendo={!!naFila || ocupada}
              aoVivo
              comImagem={imagens > 0}
              desde={enviadaEm}
              ultima
              onRefazer={!ocupada && !naFila && pergunta ? () => void perguntar(textoDaMensagem(pergunta)) : undefined}
              depois={
                !ocupada &&
                !naFila &&
                resposta && (
                  <Button type="button" variant="outline" size="sm" onClick={onVerInteira} className="mt-1 self-start">
                    Ver a conversa inteira
                  </Button>
                )
              }
            />
          )}
        </section>
      )}
    </>
  )
}
