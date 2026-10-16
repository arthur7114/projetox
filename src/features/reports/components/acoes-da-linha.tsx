import { Copy, Mail, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { useRef } from "react"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/**
 * O "⋯" de um relatório ou resumo da IA (DESIGN.md › Row actions), com o que o banco permite: quem criou ou um
 * Administrador edita e exclui; qualquer pessoa da empresa duplica e pede o envio de teste para o próprio e-mail.
 * Excluir pede confirmação (o relatório sai do banco; só o histórico fica), ao contrário do padrão com "Desfazer".
 */
export function AcoesDaLinha({
  nome,
  podeMudar,
  onEditar,
  onDuplicar,
  onTeste,
  textoDoTeste = "Enviar teste para mim",
  onExcluir,
}: {
  nome: string
  podeMudar: boolean
  onEditar: (de: HTMLElement | null) => void
  onDuplicar: (de: HTMLElement | null) => void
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
        {podeMudar && (
          <DropdownMenuItem onClick={() => onEditar(gatilho.current)}>
            <Pencil />
            Editar
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onDuplicar(gatilho.current)}>
          <Copy />
          Duplicar
        </DropdownMenuItem>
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
