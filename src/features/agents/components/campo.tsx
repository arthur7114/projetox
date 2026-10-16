import type { ChatStatus } from "ai"
import { ArrowUp, Paperclip, X } from "lucide-react"
import type { Ref } from "react"

import {
  PromptInput,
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
import { Button } from "@/components/ui/button"
import { MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import type { ContextoFixado } from "@/lib/conta/agentes"
import { cn } from "@/lib/utils"

export type ChipDoCampo = { chave: keyof ContextoFixado; texto: string }

/** As imagens escolhidas, antes do envio: miniatura e o botão de tirar. */
function AnexosNoCampo() {
  const { files, remove } = usePromptInputAttachments()
  return files.map((f, i) => (
    <span key={f.id} className="relative size-14 shrink-0 overflow-hidden rounded-md border bg-muted">
      <img src={f.url} alt={f.filename || `Imagem ${i + 1}`} className="size-full object-cover" />
      <Button type="button" variant="secondary" size="icon-xs" aria-label={`Tirar ${f.filename || `a imagem ${i + 1}`}`} onClick={() => remove(f.id)} className="absolute top-0.5 right-0.5 size-5 rounded-full shadow-xs">
        <X className="size-3" />
      </Button>
    </span>
  ))
}

/** O contexto fixado (campanha, achado, material) e as imagens, acima do texto. Sem nenhum dos dois, não ocupa espaço. */
function CabecalhoDoCampo({ chips, onTirarChip }: { chips: ChipDoCampo[]; onTirarChip?: (c: ChipDoCampo["chave"]) => void }) {
  const { files } = usePromptInputAttachments()
  if (!chips.length && !files.length) return null
  return (
    <PromptInputHeader className="items-center gap-1.5 px-3 pt-2.5">
      {chips.length > 0 && (
        <>
          <span className="text-xs text-muted-foreground">Contexto</span>
          {chips.map((c) => (
            <span key={c.chave} className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted py-0.5 pr-1 pl-1.5 text-xs">
              <span className="truncate">{c.texto}</span>
              {onTirarChip && (
                <button type="button" onClick={() => onTirarChip(c.chave)} aria-label={`Tirar do contexto: ${c.texto}`} className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
        </>
      )}
      {files.length > 0 && (
        <div className="flex w-full flex-wrap gap-2 pt-1">
          <AnexosNoCampo />
        </div>
      )}
    </PromptInputHeader>
  )
}

function BotaoDeAnexar({ desligado }: { desligado: boolean }) {
  const { openFileDialog, files } = usePromptInputAttachments()
  return (
    <PromptInputButton aria-label="Anexar imagem" onClick={openFileDialog} disabled={desligado || files.length >= MAXIMO_DE_ANEXOS} className="text-muted-foreground">
      <Paperclip className="size-4" />
    </PromptInputButton>
  )
}

/**
 * O campo da conversa (PromptInput do AI Elements): texto, até 4 imagens (colar, arrastar na página ou o clipe · PD-089)
 * e o contexto fixado como chips. Diz no rodapé o que o envio custa (PD-061). `onEnviar` rejeitado mantém as imagens.
 */
export function Campo({
  campoRef,
  placeholder,
  rotulo,
  dica,
  desligado = false,
  status,
  ocupado,
  aceitaImagem,
  chips,
  onTirarChip,
  onEnviar,
  onParar,
  onErroDeAnexo,
  autoFocus,
  alto = false,
}: {
  campoRef: Ref<HTMLTextAreaElement>
  placeholder: string
  rotulo: string
  dica?: string
  desligado?: boolean
  status: ChatStatus
  ocupado: boolean
  aceitaImagem: boolean
  chips: ChipDoCampo[]
  onTirarChip?: (c: ChipDoCampo["chave"]) => void
  onEnviar: (m: PromptInputMessage) => Promise<void>
  onParar: () => void
  onErroDeAnexo: (texto: string) => void
  autoFocus?: boolean
  alto?: boolean
}) {
  return (
    <PromptInput
      onSubmit={onEnviar}
      accept={aceitaImagem ? TIPOS_DE_IMAGEM : "none/none"}
      multiple
      maxFiles={MAXIMO_DE_ANEXOS}
      maxFileSize={TAMANHO_MAXIMO}
      globalDrop={aceitaImagem && !desligado}
      onError={(e) => onErroDeAnexo(aceitaImagem ? (TEXTO_DO_ERRO_DE_ANEXO[e.code] ?? "Não deu para anexar a imagem.") : "O modelo de IA escolhido pelo espaço não lê imagens.")}
      className="rounded-xl bg-background shadow-xs"
    >
      <CabecalhoDoCampo chips={chips} onTirarChip={onTirarChip} />
      <PromptInputBody>
        <PromptInputTextarea ref={campoRef} placeholder={placeholder} disabled={desligado} autoFocus={autoFocus && !desligado} aria-label={rotulo} className={cn(alto && "min-h-24")} />
      </PromptInputBody>
      <PromptInputFooter className="px-3 pb-2.5">
        <PromptInputTools className="min-w-0 gap-2">
          {aceitaImagem && <BotaoDeAnexar desligado={desligado || ocupado} />}
          {dica && <span className="min-w-0 truncate text-xs text-muted-foreground tabular-nums">{dica}</span>}
        </PromptInputTools>
        <PromptInputSubmit
          status={status}
          disabled={desligado}
          onClick={ocupado ? (e) => (e.preventDefault(), onParar()) : undefined}
          aria-label={ocupado ? "Parar" : "Enviar"}
          className="rounded-full"
        >
          {ocupado ? undefined : <ArrowUp className="size-4" />}
        </PromptInputSubmit>
      </PromptInputFooter>
    </PromptInput>
  )
}
