import { Copy, FileText, Mail, MoreHorizontal, Pencil, RefreshCw, Send, Trash2 } from "lucide-react"
import { useRef } from "react"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/**
 * O "⋯" de um relatório ou resumo da IA (DESIGN.md › Row actions), com o que o banco permite: quem criou ou um
 * Administrador edita, envia agora para a lista (com confirmação: "Gerar agora" não manda e-mail) e exclui; qualquer
 * pessoa da empresa duplica e pede o envio de teste para o próprio e-mail. Excluir pede confirmação (o relatório sai do
 * banco; só o histórico fica), ao contrário do padrão com "Desfazer".
 */
export function AcoesDaLinha({
  nome,
  podeMudar,
  onGerar,
  textoDoGerar = "Gerar agora",
  onEditar,
  onDocumento,
  onDuplicar,
  onEnviar,
  textoDoEnviar,
  onTeste,
  textoDoTeste = "Enviar teste para mim",
  onExcluir,
}: {
  nome: string
  podeMudar: boolean
  /** "Gerar agora", quando a linha abre a última versão (PD-148): gerar de novo vai para o menu. */
  onGerar?: () => void
  textoDoGerar?: string
  onEditar: (de: HTMLElement | null) => void
  /** "Editar documento" (PD-211 · 08.5): os blocos do relatório no editor; ausente no resumo da IA. */
  onDocumento?: () => void
  onDuplicar: (de: HTMLElement | null) => void
  /** "Enviar agora para N e-mails": ausente sem destinatários, sem o e-mail ligado no ambiente ou sem `podeMudar`. */
  onEnviar?: (de: HTMLElement | null) => void
  textoDoEnviar?: string
  /** Ausente quando o e-mail não está ligado no ambiente. */
  onTeste?: () => void
  textoDoTeste?: string
  onExcluir: (de: HTMLElement | null) => void
}) {
  // O diálogo que a ação abre devolve o foco a este "⋯" ao fechar: o item do menu já não existe.
  const gatilho = useRef<HTMLButtonElement>(null)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger ref={gatilho} render={<Button variant="ghost" size="icon-sm" aria-label={`Mais ações: ${nome}`} />}>
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {onGerar && (
          <DropdownMenuItem onClick={onGerar}>
            <RefreshCw />
            {textoDoGerar}
          </DropdownMenuItem>
        )}
        {podeMudar && (
          <DropdownMenuItem onClick={() => onEditar(gatilho.current)}>
            <Pencil />
            Editar
          </DropdownMenuItem>
        )}
        {podeMudar && onDocumento && (
          <DropdownMenuItem onClick={onDocumento}>
            <FileText />
            Editar documento
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onDuplicar(gatilho.current)}>
          <Copy />
          Duplicar
        </DropdownMenuItem>
        {onEnviar && (
          <DropdownMenuItem onClick={() => onEnviar(gatilho.current)}>
            <Send />
            {textoDoEnviar ?? "Enviar agora"}
          </DropdownMenuItem>
        )}
        {onTeste && (
          <DropdownMenuItem onClick={onTeste}>
            <Mail />
            {textoDoTeste}
          </DropdownMenuItem>
        )}
        {podeMudar && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => onExcluir(gatilho.current)}>
              <Trash2 />
              Excluir
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
