import { Check, X } from "lucide-react"
import { Link } from "react-router"

import { Confirmation, ConfirmationAccepted, ConfirmationAction, ConfirmationActions, ConfirmationRejected, ConfirmationRequest, ConfirmationTitle } from "@/components/ai-elements/confirmation"
import type { PropostaNaTela } from "@/lib/conta/agentes"
import { cn } from "@/lib/utils"

const LINK = "font-medium text-link underline-offset-2 hover:underline"
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })

/**
 * A proposta de mover verba (PD-058 · PD-085), com confirmação do AI Elements. Nada é aplicado na Meta Ads (a conexão só
 * lê): confirmar registra a decisão no achado de origem (no de orçamento, anota no histórico e ele segue aberto · PD-062)
 * ou, sem achado aberto, na conversa. A resposta fica gravada no próprio cartão, em qualquer mensagem.
 */
export function Proposta({ p, substituida, ocupado, onResponder }: { p: PropostaNaTela; substituida: boolean; ocupado: boolean; onResponder: (aceita: boolean) => void }) {
  const estado = p.estado === "registrada" ? "output-available" : p.estado === "recusada" ? "output-denied" : "approval-requested"
  const approval = p.estado === "pendente" ? { id: p.id } : { id: p.id, approved: p.estado === "registrada" }
  const noAchado = p.destino.tipo === "achado"
  // O cartão da recomendação (`affectui-recomendacao-com-alternativas`): a proposta em cima e, num rodapé com filete, o que
  // acontece ao confirmar à esquerda e as ações à direita. Respondida, o rodapé vira a linha do registro, com o ✓
  // (`affectui-pedido-de-aprovacao`).
  const rodape = "flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-2.5"
  return (
    <Confirmation approval={approval} state={estado} role="group" aria-labelledby={`proposta-${p.id}`} className="gap-0 overflow-hidden rounded-xl border-0 bg-card p-0 shadow-e1">
      <ConfirmationTitle className="flex flex-col gap-1 px-4 pt-3.5 pb-3">
        <span id={`proposta-${p.id}`} className="text-[15px]/6 font-semibold text-foreground">
          Mover {reais(p.valorPorDia)} por dia de {p.de.nome} para {p.para.nome}
        </span>
        {p.motivo && <span className="text-sm text-ink-2">{p.motivo}</span>}
        {p.estimativa && <span className="text-sm text-ink-2">Estimativa: {p.estimativa}</span>}
      </ConfirmationTitle>
      {p.estado === "pendente" && (
        <div className={cn(rodape, "bg-muted/40")}>
          <span className="min-w-0 flex-1 basis-64 text-xs text-muted-foreground">
            {substituida
              ? "Substituída por uma proposta mais nova."
              : p.destino.tipo === "achado"
                ? `Nada muda na Meta Ads. Confirmar registra a decisão no achado "${p.destino.titulo}"; o ajuste do orçamento é feito no Gerenciador de Anúncios.`
                : "Nada muda na Meta Ads. Confirmar registra a decisão nesta conversa; o ajuste do orçamento é feito no Gerenciador de Anúncios."}
          </span>
          {!substituida && (
            <ConfirmationRequest>
              <ConfirmationActions className="ml-auto self-center">
                <ConfirmationAction variant="outline" onClick={() => onResponder(false)} disabled={ocupado}>
                  Recusar
                </ConfirmationAction>
                <ConfirmationAction onClick={() => onResponder(true)} disabled={ocupado}>
                  Registrar decisão
                </ConfirmationAction>
              </ConfirmationActions>
            </ConfirmationRequest>
          )}
        </div>
      )}
      <ConfirmationAccepted>
        <div className={cn(rodape, "flex-nowrap gap-x-2.5")}>
          <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-good-subtle text-good">
            <Check className="size-3" />
          </span>
          <span className="min-w-0 text-sm">
            {noAchado ? (p.anotada ? "Proposta anotada no histórico do achado, que segue aberto até o orçamento voltar ao ritmo. " : "Decisão registrada no histórico do achado. ") : "Decisão registrada nesta conversa. "}
            <span className="text-muted-foreground">{noAchado ? "" : "Nada mudou na Meta Ads. "}</span>
            {p.destino.tipo === "achado" && (
              <Link to={`/intelligence/${p.destino.id}`} className={LINK}>
                Ver no achado
              </Link>
            )}
          </span>
        </div>
      </ConfirmationAccepted>
      <ConfirmationRejected>
        <div className={cn(rodape, "flex-nowrap gap-x-2.5")}>
          <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <X className="size-3" />
          </span>
          <span className="text-sm text-muted-foreground">Você recusou. Nada mudou.</span>
        </div>
      </ConfirmationRejected>
    </Confirmation>
  )
}
