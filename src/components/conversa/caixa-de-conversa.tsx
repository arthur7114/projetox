import type { ChatStatus } from "ai"
import { ArrowUp, Mic, Paperclip, Square, X } from "lucide-react"
import { useEffect, useState, type ReactNode, type RefObject } from "react"

import {
  PromptInput,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { useDitado } from "@/components/conversa/use-ditado"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { SYMBOL_BARS } from "@/components/shell/brand-paths"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

// A caixa de conversa única do The Growth OS (PD-105 · PD-161), sobre o PromptInput do AI Elements: o campo, o
// microfone (ditado em português, some onde o navegador não tem), os anexos de imagem (clipe, colar ou arrastar), o
// contexto fixado (os chips do agente) e as sugestões. É a única caixa de conversa do produto: o Perguntar à IA (painel e
// expandido), o Início, Agentes (a primeira tela e a conversa), Dashboards (a lista e Criar dashboard), o link público,
// Relatórios (criar conversando), Metas e o Contexto da empresa. Quem usa decide o que acontece ao enviar; a caixa só
// cuida da entrada. A largura é da tela: a coluna de leitura em `coluna.ts`.

export type Anexos = {
  /** Tipos aceitos ("image/png,image/jpeg"). */
  aceita: string
  maximo: number
  /** Bytes. */
  tamanho: number
  /** O modelo lê imagem: sem isso, o clipe fica desligado e diz por quê. */
  leImagem: boolean
  /** Texto do clipe desligado (o modelo não lê imagem). */
  semLeitura?: string
  /** O erro de um arquivo recusado (tamanho, tipo, quantidade), já no texto da tela. */
  onErro: (codigo: string, mensagem: string) => void
  /** Onde soltar a imagem além do campo (a área da conversa inteira). */
  alvo?: RefObject<HTMLElement | null>
  /** Soltar a imagem em qualquer ponto da página (a conversa que ocupa a tela, como a do agente). */
  naPagina?: boolean
}

export type MensagemDaCaixa = PromptInputMessage

export type CaixaDeConversaProps = {
  /** O id do campo (o atalho "/" e a abertura levam o foco a ele). */
  id: string
  valor: string
  onValor: (v: string) => void
  /** Envia. Rejeitar (lançar) mantém o texto e as imagens no campo. */
  onEnviar: (m: MensagemDaCaixa) => Promise<void> | void
  /** O estado da resposta: com ela em andamento, o botão vira Parar. */
  status?: ChatStatus
  onParar?: () => void
  /** Subindo as imagens: nada mais sai, o botão mostra o andamento. */
  enviando?: boolean
  /** A pergunta não pode sair (a IA desligada); o campo continua aceitando texto. */
  bloqueado?: boolean
  /** A conversa não roda (falta a fonte do agente, a IA desligada): o campo e os botões ficam desligados. */
  desligado?: boolean
  /** Acima do texto, dentro da caixa: o contexto fixado (os chips da campanha, do achado, do material). */
  contexto?: ReactNode
  placeholder: string
  /** Nome acessível do campo. */
  rotulo: string
  anexos?: Anexos | false
  sugestoes?: string[]
  onSugestao?: (s: string) => void
  /** Sugestões em linhas (conversa vazia num painel estreito) ou em chips (acima do campo, as próximas perguntas). */
  sugestoesEmLinhas?: boolean
  /** As sugestões da conversa vazia: até 4 chips abaixo da caixa (direção visual de 20/10 › 3.1). */
  sugestoesAbaixo?: boolean
  /** Acima do campo: avisos. */
  acima?: ReactNode
  /** Abaixo do campo, discreto. */
  rodape?: ReactNode
  /** "Enter envia; Shift+Enter quebra a linha", ao lado dos botões. */
  dica?: boolean
  /** Campo maior, para a conversa no topo de uma tela. */
  grande?: boolean
  autoFoco?: boolean
  className?: string
}

/** A sugestão aparece com inicial maiúscula (PD-046: ação em caixa inicial); o texto enviado é o mesmo. */
const inicial = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** O cabeçalho da caixa: o contexto fixado e as imagens escolhidas. Sem nenhum dos dois, não ocupa espaço. */
function Cabecalho({ contexto, comAnexos, desligadas }: { contexto?: ReactNode; comAnexos: boolean; desligadas: boolean }) {
  const { files } = usePromptInputAttachments()
  if (!contexto && !(comAnexos && files.length)) return null
  return (
    <PromptInputHeader className="flex-col items-stretch gap-2 px-3 pt-3">
      {contexto}
      {comAnexos && <Miniaturas desligadas={desligadas} />}
    </PromptInputHeader>
  )
}

/** As imagens escolhidas, antes de enviar: miniaturas com o botão de tirar sempre visível (toque e teclado). */
function Miniaturas({ desligadas }: { desligadas: boolean }) {
  const { files, remove } = usePromptInputAttachments()
  if (!files.length) return null
  return (
    <>
      <PromptInputAttachments className="gap-2 p-0" aria-label="Imagens anexadas">
        {(f) => (
          <div className="relative size-14 overflow-hidden rounded-md border bg-muted">
            <img src={f.url} alt={f.filename || "Imagem anexada"} className="size-full object-cover" />
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              disabled={desligadas}
              onClick={() => remove(f.id)}
              aria-label={`Tirar ${f.filename || "a imagem"}`}
              className="absolute top-0.5 right-0.5 size-5 rounded-full bg-background/90 shadow-xs"
            >
              <X className="size-3" />
            </Button>
          </div>
        )}
      </PromptInputAttachments>
    </>
  )
}

/** O clipe: escolhe imagens. Com um modelo que não lê imagem, fica desligado e diz por quê. */
function BotaoDeAnexar({ anexos, desligado }: { anexos: Anexos; desligado: boolean }) {
  const { openFileDialog } = usePromptInputAttachments()
  const dica = anexos.leImagem ? `Anexar imagens (até ${anexos.maximo}). Também dá para colar ou arrastar.` : (anexos.semLeitura ?? "O modelo que responde não lê imagem.")
  const inativo = !anexos.leImagem || desligado
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            // `aria-disabled` e não `disabled`: o botão desligado continua focável e mostra a dica.
            <PromptInputButton aria-label="Anexar imagem" aria-disabled={inativo || undefined} onClick={() => !inativo && openFileDialog()} className={cn(inativo && "cursor-not-allowed opacity-50")}>
              <Paperclip className="size-4" />
            </PromptInputButton>
          }
        />
        <TooltipContent>{dica}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

/**
 * Soltar a imagem em qualquer ponto da conversa, não só no campo (PD-089): o alvo maior é a área das mensagens, e sem
 * isso o navegador abria o arquivo no lugar do app. O campo cuida do que cai nele mesmo.
 */
function SoltarNaConversa({ alvo, desligado }: { alvo: RefObject<HTMLElement | null>; desligado: boolean }) {
  const { add } = usePromptInputAttachments()
  useEffect(() => {
    const el = alvo.current
    if (!el) return
    const comArquivo = (e: DragEvent) => e.dataTransfer?.types?.includes("Files") ?? false
    const sobre = (e: DragEvent) => {
      if (comArquivo(e)) e.preventDefault()
    }
    const soltar = (e: DragEvent) => {
      if (!comArquivo(e) || e.defaultPrevented) return
      e.preventDefault()
      if (!desligado && e.dataTransfer?.files.length) add(e.dataTransfer.files)
    }
    el.addEventListener("dragover", sobre)
    el.addEventListener("drop", soltar)
    return () => {
      el.removeEventListener("dragover", sobre)
      el.removeEventListener("drop", soltar)
    }
  }, [alvo, add, desligado])
  return null
}

/**
 * As três barras da marca como nível da voz (direção visual de 20/10 › 3.1): cada uma cresce com o volume (a menor
 * enche primeiro; a maior só com a voz alta). Sem o volume (o navegador não deu o áudio), sobem sozinhas, como o sinal
 * de trabalho.
 */
function NivelDaVoz({ nivel }: { nivel: number | null }) {
  return (
    <svg viewBox="12 14 76 72" aria-hidden className={cn("size-4 shrink-0 fill-primary", nivel === null && "barras-que-sobem")} data-slot="nivel-da-voz">
      {SYMBOL_BARS.map((b, i) => {
        const escala = nivel === null ? 1 : Math.max(0.3, Math.min(1, nivel * (1.6 - i * 0.25)))
        const altura = b.h * escala
        return <rect key={b.x} x={b.x} y={b.y + b.h - altura} width={b.w} height={altura} rx={b.w / 2} />
      })}
    </svg>
  )
}

/** A troca dos ícones do envio: escala e opacidade em 160 ms; sem movimento pedido, só a opacidade. */
const TROCA = "col-start-1 row-start-1 transition-[opacity,scale] duration-(--dur-2) ease-(--ease-out) motion-reduce:transition-opacity"

/**
 * O ícone do envio: a seta; com a IA trabalhando, as barras da marca subindo em branco (o sinal de trabalho, PD-163),
 * e com a resposta que dá para parar, o quadrado do Parar no hover e no foco.
 */
function IconeDoEnvio({ trabalhando, podeParar }: { trabalhando: boolean; podeParar: boolean }) {
  return (
    <span aria-hidden className="grid size-4 place-items-center">
      <ArrowUp className={cn(TROCA, "size-4", trabalhando && "scale-50 opacity-0")} />
      <BarrasDaMarca
        modo={trabalhando ? "trabalhando" : "parado"}
        className={cn(TROCA, "size-4 fill-current", !trabalhando && "scale-50 opacity-0", podeParar && "group-hover/enviar:scale-50 group-hover/enviar:opacity-0 group-focus-visible/enviar:scale-50 group-focus-visible/enviar:opacity-0")}
      />
      {podeParar && <Square className={cn(TROCA, "size-3 scale-50 fill-current opacity-0 group-hover/enviar:scale-100 group-hover/enviar:opacity-100 group-focus-visible/enviar:scale-100 group-focus-visible/enviar:opacity-100")} />}
    </span>
  )
}

/**
 * Enviar (direção visual de 20/10 › 3.1): em névoa com a caixa vazia, azul quando há o que mandar (texto ou imagem), e
 * Parar no mesmo lugar durante a resposta. Vazio é só a aparência: o clique continua com a caixa, que não envia nada.
 */
function BotaoDeEnviar({ valor, status, busy, enviando, desligado, onParar }: { valor: string; status: ChatStatus; busy: boolean; enviando: boolean; desligado: boolean; onParar?: () => void }) {
  const { files } = usePromptInputAttachments()
  const vazio = !busy && !enviando && !valor.trim() && files.length === 0
  return (
    <PromptInputSubmit
      status={enviando ? "submitted" : status}
      disabled={desligado}
      onClick={busy && onParar ? (e) => (e.preventDefault(), onParar()) : undefined}
      aria-label={enviando ? "Enviando as imagens" : busy ? "Parar" : "Enviar"}
      aria-busy={busy || enviando || undefined}
      data-vazio={vazio || undefined}
      className="group/enviar rounded-full transition-[background-color,color] duration-(--dur-2) ease-(--ease-out) data-vazio:bg-muted data-vazio:text-muted-foreground data-vazio:hover:bg-muted"
    >
      <IconeDoEnvio trabalhando={busy || enviando} podeParar={busy && !!onParar && !enviando} />
    </PromptInputSubmit>
  )
}

/** O microfone: ditado em português. Some quando o navegador não tem reconhecimento de fala. Esc para. */
function BotaoDoMicrofone({ valor, onValor, desligado, onErro }: { valor: string; onValor: (v: string) => void; desligado: boolean; onErro: (e: string | null) => void }) {
  const { suportado, ouvindo, alternar, parar, erro, nivel } = useDitado(valor, onValor)
  useEffect(() => onErro(erro), [erro, onErro])
  useEffect(() => {
    if (desligado) parar()
  }, [desligado, parar])
  if (!suportado) return null
  return (
    <PromptInputButton
      aria-label={ouvindo ? "Parar o ditado" : "Ditar por voz"}
      aria-pressed={ouvindo}
      disabled={desligado}
      onClick={alternar}
      // Gravando, nunca vermelho (vermelho é "ruim"): o azul da ação e as barras da marca reagindo à voz.
      className={cn(ouvindo && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary")}
    >
      {ouvindo ? <NivelDaVoz nivel={nivel} /> : <Mic className="size-4" />}
      {ouvindo && <span className="text-xs">Ouvindo…</span>}
    </PromptInputButton>
  )
}

export function CaixaDeConversa({
  id,
  valor,
  onValor,
  onEnviar,
  status = "ready",
  onParar,
  enviando = false,
  bloqueado = false,
  desligado = false,
  contexto,
  placeholder,
  rotulo,
  anexos = false,
  sugestoes = [],
  onSugestao,
  sugestoesEmLinhas = false,
  sugestoesAbaixo = false,
  acima,
  rodape,
  dica = false,
  grande = false,
  autoFoco = false,
  className,
}: CaixaDeConversaProps) {
  const busy = status === "submitted" || status === "streaming"
  const [erroDoDitado, setErroDoDitado] = useState<string | null>(null)

  useEffect(() => {
    if (autoFoco) document.getElementById(id)?.focus()
  }, [autoFoco, id])

  const desligadas = bloqueado || desligado || enviando || busy
  // A conversa vazia: até 4 chips abaixo da caixa (32 px, hairline, 13 px · direção visual de 20/10 › 3.1). Quebram a
  // linha na largura da caixa (no celular, duas linhas), em vez de sair cortados pela borda da tela.
  const chipsAbaixo = sugestoesAbaixo && !sugestoesEmLinhas && sugestoes.length > 0 && onSugestao && (
    <div role="group" aria-label="Sugestões" className="flex flex-wrap gap-2">
      {sugestoes.slice(0, 4).map((s) => (
        <Suggestion key={s} suggestion={s} onClick={onSugestao} disabled={desligadas} size="sm" className="h-8 rounded-md px-3 text-[13px] font-normal">
          {inicial(s)}
        </Suggestion>
      ))}
    </div>
  )

  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="caixa-de-conversa">
      {sugestoes.length > 0 &&
        onSugestao &&
        !chipsAbaixo &&
        (sugestoesEmLinhas ? (
          <div role="group" aria-label="Sugestões" className="-mx-2 flex flex-col">
            {sugestoes.map((s) => (
              <Suggestion key={s} suggestion={s} onClick={onSugestao} disabled={bloqueado || desligado || enviando || busy} variant="ghost" className="h-auto min-h-9 w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal">
                {inicial(s)}
              </Suggestion>
            ))}
          </div>
        ) : (
          <Suggestions aria-label="Sugestões">
            {sugestoes.map((s) => (
              <Suggestion key={s} suggestion={s} onClick={onSugestao} disabled={bloqueado || desligado || enviando || busy} size="xs" className="rounded-md px-2.5 font-normal">
                {inicial(s)}
              </Suggestion>
            ))}
          </Suggestions>
        ))}
      {acima}
      {erroDoDitado && (
        <p role="alert" className="text-xs text-destructive">
          {erroDoDitado}
        </p>
      )}
      <PromptInput
        onSubmit={onEnviar}
        accept={anexos ? anexos.aceita : undefined}
        multiple={!!anexos}
        maxFiles={anexos && anexos.leImagem ? anexos.maximo : 0}
        maxFileSize={anexos ? anexos.tamanho : undefined}
        onError={(e) => anexos && anexos.onErro(e.code, e.message)}
        globalDrop={!!anexos && !!anexos.naPagina && anexos.leImagem && !desligado}
        // A caixa é o objeto mais elevado da tela (direção visual de 20/10 › 3.1): raio de cartão, a sombra de nível 2 e,
        // no foco, a borda azul com o halo.
        className={cn(
          "[&_[data-slot=input-group]]:rounded-[11.2px] [&_[data-slot=input-group]]:border-border [&_[data-slot=input-group]]:bg-background [&_[data-slot=input-group]]:shadow-[var(--shadow-2)]",
          "[&_[data-slot=input-group]:has(textarea:focus-visible)]:border-primary [&_[data-slot=input-group]:has(textarea:focus-visible)]:shadow-[var(--shadow-2),var(--shadow-focus)] [&_[data-slot=input-group]:has(textarea:focus-visible)]:ring-0",
        )}
      >
        {anexos && anexos.alvo && <SoltarNaConversa alvo={anexos.alvo} desligado={enviando || desligado} />}
        <Cabecalho contexto={contexto} comAnexos={!!anexos} desligadas={enviando} />
        <PromptInputBody>
          <PromptInputTextarea
            id={id}
            value={valor}
            onChange={(e) => onValor(e.currentTarget.value)}
            aria-label={rotulo}
            placeholder={placeholder}
            disabled={desligado}
            className={cn(grande ? "min-h-16 text-[15px]" : "min-h-10 text-sm")}
          />
        </PromptInputBody>
        <PromptInputFooter className="py-1">
          <PromptInputTools>
            {anexos && <BotaoDeAnexar anexos={anexos} desligado={enviando || desligado} />}
            <BotaoDoMicrofone valor={valor} onValor={onValor} desligado={enviando || bloqueado || desligado} onErro={setErroDoDitado} />
            {dica && <span className="hidden px-1 text-[11px] text-muted-foreground sm:inline">Enter envia; Shift+Enter quebra a linha</span>}
          </PromptInputTools>
          {/* Enviar vira Parar no mesmo lugar enquanto a IA trabalha (direção visual › 3.1 e 3.10): as barras da marca
              sobem no lugar da seta, sem nada girando, e o quadrado do Parar aparece ao passar o mouse ou com o foco. Subindo
              as imagens, as barras sem o Parar. A troca é por escala e opacidade. */}
          <BotaoDeEnviar valor={valor} status={status} busy={busy} enviando={enviando} desligado={enviando || ((bloqueado || desligado) && !busy)} onParar={onParar} />
        </PromptInputFooter>
      </PromptInput>
      {chipsAbaixo}
      {rodape && <div className="text-center text-[11px] text-muted-foreground">{rodape}</div>}
    </div>
  )
}
