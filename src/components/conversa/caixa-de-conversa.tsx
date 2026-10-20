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
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

// A caixa de conversa única do The Growth OS (PD-105), sobre o PromptInput do AI Elements: o campo, o microfone
// (ditado em português, some onde o navegador não tem), os anexos de imagem (clipe, colar ou arrastar) e as sugestões.
// A mesma caixa serve ao Perguntar à IA e às telas que abrem com conversa (Início, Agentes, Dashboards, Relatórios,
// Metas, Contexto da empresa e o link público). Quem usa decide o que acontece ao enviar; a caixa só cuida da entrada.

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
  /** A pergunta não pode sair (a IA desligada). */
  bloqueado?: boolean
  placeholder: string
  /** Nome acessível do campo. */
  rotulo: string
  anexos?: Anexos | false
  sugestoes?: string[]
  onSugestao?: (s: string) => void
  /** Sugestões em linhas (conversa vazia num painel estreito) ou em pílulas (acima do campo). */
  sugestoesEmLinhas?: boolean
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

/** As imagens escolhidas, antes de enviar: miniaturas com o botão de tirar sempre visível (toque e teclado). */
function Miniaturas({ desligadas }: { desligadas: boolean }) {
  const { files, remove } = usePromptInputAttachments()
  if (!files.length) return null
  return (
    <PromptInputHeader className="px-3 pt-3">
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
    </PromptInputHeader>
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

/** O microfone: ditado em português. Some quando o navegador não tem reconhecimento de fala. */
function BotaoDoMicrofone({ valor, onValor, desligado, onErro }: { valor: string; onValor: (v: string) => void; desligado: boolean; onErro: (e: string | null) => void }) {
  const { suportado, ouvindo, alternar, parar, erro } = useDitado(valor, onValor)
  useEffect(() => onErro(erro), [erro, onErro])
  useEffect(() => {
    if (desligado) parar()
  }, [desligado, parar])
  if (!suportado) return null
  return (
    <PromptInputButton
      aria-label={ouvindo ? "Parar o ditado" : "Ditar a pergunta"}
      aria-pressed={ouvindo}
      disabled={desligado}
      onClick={alternar}
      className={cn(ouvindo && "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive")}
    >
      {ouvindo ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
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
  placeholder,
  rotulo,
  anexos = false,
  sugestoes = [],
  onSugestao,
  sugestoesEmLinhas = false,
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

  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="caixa-de-conversa">
      {sugestoes.length > 0 &&
        onSugestao &&
        (sugestoesEmLinhas ? (
          <div role="group" aria-label="Sugestões" className="-mx-2 flex flex-col">
            {sugestoes.map((s) => (
              <Suggestion key={s} suggestion={s} onClick={onSugestao} disabled={bloqueado || enviando || busy} variant="ghost" className="h-auto min-h-9 w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal">
                {inicial(s)}
              </Suggestion>
            ))}
          </div>
        ) : (
          <Suggestions aria-label="Sugestões">
            {sugestoes.map((s) => (
              <Suggestion key={s} suggestion={s} onClick={onSugestao} disabled={bloqueado || enviando || busy} size="xs" className="rounded-md px-2.5 font-normal">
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
        className={cn("rounded-xl bg-background shadow-xs", grande && "shadow-sm")}
      >
        {anexos && anexos.alvo && <SoltarNaConversa alvo={anexos.alvo} desligado={enviando} />}
        {anexos && <Miniaturas desligadas={enviando} />}
        <PromptInputBody>
          <PromptInputTextarea id={id} value={valor} onChange={(e) => onValor(e.currentTarget.value)} aria-label={rotulo} placeholder={placeholder} className={cn("text-sm", grande ? "min-h-16 text-base" : "min-h-10")} />
        </PromptInputBody>
        <PromptInputFooter className="py-1">
          <PromptInputTools>
            {anexos && <BotaoDeAnexar anexos={anexos} desligado={enviando} />}
            <BotaoDoMicrofone valor={valor} onValor={onValor} desligado={enviando || bloqueado} onErro={setErroDoDitado} />
            {dica && <span className="hidden px-1 text-[11px] text-muted-foreground sm:inline">Enter envia; Shift+Enter quebra a linha</span>}
          </PromptInputTools>
          {/* Subindo as imagens, o botão mostra o andamento; com a resposta em andamento, vira Parar. */}
          <PromptInputSubmit
            status={enviando ? "submitted" : status}
            disabled={enviando || (bloqueado && !busy)}
            onClick={busy && onParar ? (e) => (e.preventDefault(), onParar()) : undefined}
            aria-label={enviando ? "Enviando as imagens" : busy ? "Parar" : "Enviar"}
            className="rounded-full"
          >
            {busy || enviando ? undefined : <ArrowUp className="size-4" />}
          </PromptInputSubmit>
        </PromptInputFooter>
      </PromptInput>
      {rodape && <div className="text-center text-[11px] text-muted-foreground">{rodape}</div>}
    </div>
  )
}
