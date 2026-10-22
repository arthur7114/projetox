import { Chat, useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { ArrowLeft } from "lucide-react"
import { m, useReducedMotion } from "motion/react"
import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react"

import { Message, MessageContent } from "@/components/ai-elements/message"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO, saidaDe } from "@/components/movimento/tokens"
import { useAskContext } from "@/components/shell/ask-context"
import { IaDesligada } from "@/components/shell/ask-panel-sem-dado"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { RespostaDaIa } from "@/features/ask-ai/resposta-da-ia"
import type { ModoDoInicio } from "@/features/home/modo"
import { LuzNaBorda } from "@/features/home/luz-na-borda"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa } from "@/lib/conta/ia"
import { imagensDaMensagem, textoDaMensagem, type MensagemDaIa } from "@/lib/ia/mensagem"
import { sugestoesIniciais } from "@/lib/ia/sugestoes"
import { cn } from "@/lib/utils"

// A conversa do Início (PD-135 · PD-186, a conversa cinema): a caixa única (PD-105) com o Copiloto do Perguntar à IA (a
// mesma rota, a mesma gravação da conversa no banco), centrada na coluna de leitura de 720 px (PD-161), com as
// sugestões e o modelo que responde (o do espaço, da configuração) embaixo dela, no mesmo eixo.
//
// Perguntar transforma a página: a frase do mês e os números sobem e saem (a tela cuida disso), a caixa desliza com o
// FLIP do motion (`layoutId`) e assenta no fim da coluna, presa embaixo, e a conversa ocupa a página: a bolha da
// pessoa, a IA com as barras trabalhando, o texto e os widgets entrando (PD-165), turno a turno. "Voltar ao painel" (no
// topo da conversa, ou Esc) desfaz: a conversa sai e os números voltam como estavam, sem rolar de novo; a conversa fica
// guardada ("Voltar à conversa") e a próxima pergunta a continua. "Abrir no Perguntar à IA" leva a mesma conversa ao
// painel expandido (para seguir em outra tela) e a caixa daqui recomeça. Movimento reduzido: a troca é direta, só com
// opacidade (o `MotionConfig` da raiz tira o deslocamento e o FLIP). Carrega sob demanda (o AI SDK e os AI Elements não
// entram no bundle do Início). Sem custo nem saldo à vista (PD-131).

/** O instante do envio da pergunta, para o "pronto em" da resposta. */
const agora = () => performance.now()
const SEM_LEITURA_DE_IMAGEM = "O modelo que responde neste espaço não lê imagem."

const ERROS: Record<string, string> = {
  ia_limite_da_reserva: "A reserva de IA da The Growth acabou este mês. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial.",
  dados_invalidos: "A pergunta não pôde ser lida. Encurte o texto e tente de novo.",
}

/** O envio não sai (resposta em andamento, IA desligada): o campo guarda o texto. */
const NAO_SAIU = new Error("nao_saiu")

/** O deslizar da caixa entre o topo e o fim da coluna: o tempo de layout da direção visual, sem quique. */
const DESLIZE = { duration: 0.52, ease: CURVA.chegada } as const

export function ConversaDoInicio({
  empresa,
  modo,
  onModo,
  contexto,
}: {
  empresa: EmpresaReal
  modo: ModoDoInicio
  onModo: Dispatch<SetStateAction<ModoDoInicio>>
  /** A cabine recolhida no topo da conversa (os números de que se fala · PD-194). */
  contexto?: ReactNode
}) {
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
  // Levar a conversa ao painel: ele continua a mesma (o id e as mensagens); aqui a caixa recomeça e a página volta ao
  // painel, para as duas não gravarem históricos diferentes na mesma conversa.
  const abrirNoPainel = () => {
    continuarConversa({ id: chat.id, mensagens: chat.messages, contexto: screen })
    setAviso(null)
    setChat(criar())
    onModo("painel")
  }

  if (desligada)
    return (
      // A caixa desligada (direção visual › 3.1): no lugar dela, o que falta para a IA responder.
      <div className={cn(COLUNA_DA_CONVERSA, "flex flex-col")} data-conversa-da-tela>
        <div role="status" className="flex items-start gap-3 rounded-[11.2px] border bg-card px-4 py-3.5 shadow-e1">
          <BarrasDaMarca modo="parado" className="mt-0.5 size-5" />
          <IaDesligada empresa={empresa} gerente={ia?.gerente} />
        </div>
      </div>
    )

  return (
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
      modo={modo}
      onModo={onModo}
      onAbrirNoPainel={abrirNoPainel}
      contexto={contexto}
    />
  )
}

/** A página está no fim (a rolagem acompanha a resposta só nesse caso). */
const noFim = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 96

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
  modo,
  onModo,
  onAbrirNoPainel,
  contexto,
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
  modo: ModoDoInicio
  onModo: Dispatch<SetStateAction<ModoDoInicio>>
  onAbrirNoPainel: () => void
  contexto?: ReactNode
}) {
  const { messages, status, stop } = useChat<MensagemDaIa>({ chat })
  const reduzido = useReducedMotion()
  const [rascunho, setRascunho] = useState("")
  // A pergunta feita antes de o estado da IA chegar (a caixa carrega sob demanda e lê `/ia` por último): sai assim que
  // ele chega. Antes, o Enter com o botão Enviar desligado não fazia nada e a pergunta se perdia sem aviso.
  const [naFila, setNaFila] = useState<string | null>(null)
  const ocupada = status === "submitted" || status === "streaming"
  // As imagens da pergunta subindo (PD-089): nada mais sai até terminar.
  const [enviando, setEnviando] = useState(false)
  // O envio da pergunta, para o "pronto em" da resposta.
  const [enviadaEm, setEnviadaEm] = useState<number | null>(null)
  const emConversa = modo === "conversa" || modo === "voltando"
  // As respostas que já estavam à vista antes de voltar ao painel reaparecem prontas (sem o texto chegar de novo).
  const [vistas, setVistas] = useState<ReadonlySet<string>>(() => new Set())

  /** Perguntar leva a página à conversa (a tela tira a frase e os números; a caixa desliza para o fim). */
  const abrirConversa = useCallback(() => {
    onModo((m) => (m === "painel" || m === "voltando" ? "saindo" : m))
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reduzido ? "auto" : "smooth" })
  }, [onModo, reduzido])
  const voltarAoPainel = useCallback(() => {
    setVistas(new Set(messages.map((m) => m.id)))
    onModo((m) => (m === "conversa" || m === "saindo" ? "voltando" : m))
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "auto" })
  }, [onModo, messages])

  const perguntar = (texto: string): boolean => {
    const q = texto.trim()
    if (!q || ocupada || naFila) return false
    limparAviso()
    setEnviadaEm(agora())
    abrirConversa()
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
    abrirConversa()
    void chat.sendMessage({ parts: [...partes, ...(q ? [{ type: "text" as const, text: q }] : [])], metadata: { at } }, { body: corpo })
    setRascunho("")
  }

  // Esc volta ao painel (o ditado, que também ouve o Esc, marca o evento antes: aí ele só para de ouvir).
  useEffect(() => {
    if (modo !== "conversa") return
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return
      if (e.target instanceof Element && e.target.closest('[role="dialog"],[role="menu"],[role="listbox"]')) return
      e.preventDefault()
      voltarAoPainel()
    }
    window.addEventListener("keydown", tecla)
    return () => window.removeEventListener("keydown", tecla)
  }, [modo, voltarAoPainel])

  // De volta ao painel, o foco volta ao campo (o botão que o levava saiu da página).
  const modoAnterior = useRef(modo)
  useEffect(() => {
    if (modoAnterior.current !== "painel" && modo === "painel" && document.activeElement === document.body) document.getElementById("inicio-composer")?.focus({ preventScroll: true })
    modoAnterior.current = modo
  }, [modo])

  // A rolagem acompanha a resposta só se a pessoa está no fim (direção visual › 4, receita 8); a pergunta nova vai ao fim.
  const estavaNoFim = useRef(true)
  useEffect(() => {
    const medir = () => (estavaNoFim.current = noFim())
    window.addEventListener("scroll", medir, { passive: true })
    return () => window.removeEventListener("scroll", medir)
  }, [])
  const ultimaId = messages.at(-1)?.id
  const tamanho = JSON.stringify(messages.at(-1)?.parts.length ?? 0)
  useEffect(() => {
    if (modo !== "conversa" || !estavaNoFim.current) return
    const quadro = requestAnimationFrame(() => {
      if (document.documentElement.scrollHeight > window.innerHeight) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduzido ? "auto" : "smooth" })
    })
    return () => cancelAnimationFrame(quadro)
  }, [modo, ultimaId, tamanho, reduzido])

  const tail = messages.at(-1)
  const ultimaPergunta = messages.findLast((m) => m.role === "user")
  const ultimaResposta = messages.findLast((m) => m.role === "assistant")
  const proximas = !ocupada && emConversa ? (ultimaResposta?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? []) : []
  // A pergunta saiu e nada voltou (a rede caiu, a API recusou): o erro fica dentro da resposta, com "Tentar de novo".
  const respostaDaUltima = ultimaPergunta && tail?.role === "assistant" ? tail : undefined
  const falhou = !!ultimaPergunta && !naFila && !ocupada && !respostaDaUltima?.parts.some((p) => p.type === "data-answer")
  const temConversa = messages.length > 0 || !!naFila
  const entradaDaConversa = { duration: DURACAO.enfase, ease: CURVA.chegada }

  return (
    <div
      className={cn(COLUNA_DA_CONVERSA, "flex flex-col", emConversa && "min-h-[calc(100svh-3.5rem-var(--margem-pagina)-2rem)]")}
      data-conversa-da-tela
      data-modo={modo}
    >
      {emConversa && (
        <m.div
          className="flex flex-1 flex-col"
          initial={{ opacity: 0 }}
          animate={modo === "voltando" ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }}
          transition={modo === "voltando" ? { duration: saidaDe(DURACAO.enfase), ease: CURVA.saida } : entradaDaConversa}
          onAnimationComplete={() => onModo((m) => (m === "voltando" ? "painel" : m))}
        >
          {/* O topo da conversa: a volta ao painel sempre à vista (gruda ao rolar, com o fundo do canvas). */}
          {/* O topo grudado tem só a volta; a cabine recolhida (os números de que se fala · PD-194) vem logo embaixo e
              rola com a conversa longa, para o topo grudado não comer a altura da leitura. */}
          <div className="sticky top-0 z-10 bg-canvas py-2" data-slot="topo-da-conversa">
            <div className="-mx-2 flex items-center justify-between gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={voltarAoPainel} aria-keyshortcuts="Escape">
                <ArrowLeft data-icon="inline-start" />
                Voltar ao painel
              </Button>
              {!ocupada && !naFila && messages.length > 0 && (
                <Button type="button" variant="ghost" size="sm" onClick={onAbrirNoPainel} className="text-muted-foreground">
                  Abrir no Perguntar à IA
                </Button>
              )}
            </div>
          </div>
          {contexto}

          {/* A conversa ocupa a página: a bolha da pessoa à direita e a resposta na largura da coluna, turno a turno.
              Assentada embaixo, junto da caixa (PD-194): a resposta curta não fica no alto com um vão até a caixa; a
              conversa cresce para cima, como a de um mensageiro, e a página rola quando passa da tela. */}
          <section aria-label="Conversa com a IA" aria-live="polite" className="flex flex-1 flex-col justify-end gap-6 pt-6 pb-6" data-slot="resposta-do-inicio">
            {messages.map((m) => {
              if (m.role === "user") {
                const imagens = imagensDaMensagem(m).length
                return (
                  <Message key={m.id} from="user" className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200">
                    <MessageContent className="rounded-[11.2px] bg-muted text-[15px]/6">
                      <p>
                        <span className="sr-only">Você perguntou: </span>
                        {textoDaMensagem(m) || "O que a imagem mostra?"}
                        {imagens > 0 && <span className="text-muted-foreground"> (com {imagens === 1 ? "1 imagem" : `${imagens} imagens`})</span>}
                      </p>
                    </MessageContent>
                  </Message>
                )
              }
              if (m.role !== "assistant") return null
              const respondendo = ocupada && m.id === tail?.id
              const ultima = m.id === ultimaResposta?.id
              if (ultima && falhou) return null
              return (
                <RespostaDaIa
                  key={m.id}
                  mensagem={m}
                  respondendo={respondendo}
                  aoVivo={!vistas.has(m.id)}
                  comImagem={!!ultimaPergunta && imagensDaMensagem(ultimaPergunta).length > 0}
                  desde={respondendo || ultima ? enviadaEm : null}
                  ultima={ultima}
                  onRefazer={!ocupada && !naFila && ultima && ultimaPergunta ? () => void perguntar(textoDaMensagem(ultimaPergunta)) : undefined}
                />
              )
            })}
            {/* A pergunta na fila (a IA ainda carregando) e a resposta que ainda não começou: o trabalho já aparece. */}
            {naFila && (
              <Message from="user">
                <MessageContent className="rounded-[11.2px] bg-muted text-[15px]/6">
                  <p>
                    <span className="sr-only">Você perguntou: </span>
                    {naFila}
                  </p>
                </MessageContent>
              </Message>
            )}
            {(naFila || (ocupada && tail?.role === "user")) && <RespostaDaIa respondendo aoVivo comImagem={!!tail && tail.role === "user" && imagensDaMensagem(tail).length > 0} desde={enviadaEm} />}
            {falhou && (
              <p role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]/[18px] text-bad">
                {aviso ?? "Não foi possível responder agora."}
                <Button type="button" variant="outline" size="xs" onClick={() => ultimaPergunta && void perguntar(textoDaMensagem(ultimaPergunta))}>
                  Tentar de novo
                </Button>
              </p>
            )}
          </section>
        </m.div>
      )}

      {/* A caixa: a mesma em todos os modos (o texto, as imagens e o foco ficam), e desliza com o FLIP do motion entre o
          topo e o fim da coluna. Na conversa, presa embaixo com o fundo do canvas; o véu de cima apaga o que rola por
          baixo dela, sem vidro. */}
      <m.div
        layoutId="caixa-do-inicio"
        layout="position"
        layoutDependency={modo}
        transition={{ layout: DESLIZE }}
        className={cn(
          "relative flex flex-col",
          emConversa && "sticky bottom-0 z-10 bg-canvas pt-2 pb-4 before:pointer-events-none before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-linear-to-t before:from-canvas before:to-transparent",
        )}
        data-slot="caixa-do-inicio"
      >
        {/* A luz passa uma vez quando a tela abre, não a cada conversa nova da caixa. */}
        <LuzNaBorda className="flex flex-col gap-4">
          <CaixaDeConversa
            id="inicio-composer"
            valor={rascunho}
            onValor={(v) => setRascunho(v)}
            onEnviar={enviar}
            status={naFila ? "submitted" : status}
            onParar={naFila ? () => setNaFila(null) : stop}
            enviando={enviando}
            rotulo="Pergunte sobre a sua conta"
            placeholder={emConversa ? "Continue a conversa…" : `Pergunte sobre ${nome}: campanhas, criativos, metas…`}
            sugestoes={emConversa ? proximas : sugestoes}
            onSugestao={(s) => void perguntar(s)}
            sugestoesAbaixo={!emConversa}
            acima={
              <>
                {aviso && !falhou && (
                  <p role="status" className="rounded-lg bg-muted/70 px-3 py-2 text-xs text-ink-2">
                    {aviso}
                  </p>
                )}
                {modo === "painel" && temConversa && (
                  <Button type="button" variant="ghost" size="xs" onClick={abrirConversa} className="self-center text-link hover:text-link">
                    Voltar à conversa
                  </Button>
                )}
              </>
            }
            rodape={rodape}
            anexos={{
              aceita: TIPOS_DE_IMAGEM,
              maximo: MAXIMO_DE_ANEXOS,
              tamanho: TAMANHO_MAXIMO,
              leImagem,
              semLeitura: SEM_LEITURA_DE_IMAGEM,
              onErro: (codigo, mensagem) => onAviso(leImagem ? (TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem) : SEM_LEITURA_DE_IMAGEM),
              naPagina: true,
            }}
            grande
            // As sugestões da conversa vazia e o modelo, no eixo da caixa (centrados na coluna).
            className={cn(!emConversa && "[&>[role=group]]:justify-center")}
          />
        </LuzNaBorda>
      </m.div>
    </div>
  )
}
