import { ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Feedback } from "@/lib/ia/resposta"

const OPCOES: { value: Feedback; label: string; Icon: LucideIcon }[] = [
  { value: "util", label: "Útil", Icon: ThumbsUp },
  { value: "nao-util", label: "Não útil", Icon: ThumbsDown },
]

/**
 * Útil / Não útil ao fim de cada resposta do Perguntar à IA e de cada resultado de agente (Q44 A · PRD § 20
 * e § 21, "Feedback"). Dois botões de alternância: a mesma escolha de novo retira a avaliação. Sem frase de
 * agradecimento (PD-046): o estado pressionado é a confirmação, e o leitor de tela o anuncia pelo `aria-pressed`.
 * Quem usa guarda a escolha onde a resposta mora (a mensagem da conversa, a execução do agente).
 */
export function AnswerFeedback({ value, onChange, label, className }: { value?: Feedback; onChange: (v: Feedback | undefined) => void; label: string; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("flex shrink-0 items-center gap-0.5", className)} data-slot="answer-feedback">
      {OPCOES.map(({ value: v, label: nome, Icon }) => (
        <Button
          key={v}
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={nome}
          aria-pressed={value === v}
          onClick={() => onChange(value === v ? undefined : v)}
          className="text-muted-foreground aria-pressed:bg-accent aria-pressed:text-primary"
        >
          <Icon />
        </Button>
      ))}
    </div>
  )
}
