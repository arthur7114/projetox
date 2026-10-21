import { Link } from "react-router"

import { Confirmation, ConfirmationAccepted, ConfirmationAction, ConfirmationActions, ConfirmationRejected, ConfirmationRequest, ConfirmationTitle } from "@/components/ai-elements/confirmation"
import type { PropostaNaTela } from "@/lib/conta/agentes"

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
  return (
    <Confirmation approval={approval} state={estado} role="group" aria-labelledby={`proposta-${p.id}`} className="rounded-xl border-primary/25 bg-primary-subtle">
      <ConfirmationTitle className="flex flex-col gap-1">
        <span id={`proposta-${p.id}`} className="text-[15px]/6 font-semibold text-foreground">
          Mover {reais(p.valorPorDia)} por dia de {p.de.nome} para {p.para.nome}
        </span>
        {p.motivo && <span className="text-sm text-ink-2">{p.motivo}</span>}
        {p.estimativa && <span className="text-sm text-ink-2">Estimativa: {p.estimativa}</span>}
        {p.estado === "pendente" && (
          <span className="text-xs text-muted-foreground">
            {substituida
              ? "Substituída por uma proposta mais nova."
              : p.destino.tipo === "achado"
                ? `Nada muda na Meta Ads. Confirmar registra a decisão no achado "${p.destino.titulo}"; o ajuste do orçamento é feito no Gerenciador de Anúncios.`
                : "Nada muda na Meta Ads. Confirmar registra a decisão nesta conversa; o ajuste do orçamento é feito no Gerenciador de Anúncios."}
          </span>
        )}
      </ConfirmationTitle>
      {!substituida && (
        <ConfirmationRequest>
          <ConfirmationActions className="justify-start self-start">
            <ConfirmationAction onClick={() => onResponder(true)} disabled={ocupado}>
              Registrar decisão
            </ConfirmationAction>
            <ConfirmationAction variant="outline" onClick={() => onResponder(false)} disabled={ocupado}>
              Recusar
            </ConfirmationAction>
          </ConfirmationActions>
        </ConfirmationRequest>
      )}
      <ConfirmationAccepted>
        <span className="text-sm">
          {noAchado ? (p.anotada ? "Proposta anotada no histórico do achado, que segue aberto até o orçamento voltar ao ritmo. " : "Decisão registrada no histórico do achado. ") : "Decisão registrada nesta conversa. Nada mudou na Meta Ads. "}
          {p.destino.tipo === "achado" && (
            <Link to={`/intelligence/${p.destino.id}`} className={LINK}>
              Ver no achado
            </Link>
          )}
        </span>
      </ConfirmationAccepted>
      <ConfirmationRejected>
        <span className="text-sm text-muted-foreground">Você recusou. Nada mudou.</span>
      </ConfirmationRejected>
    </Confirmation>
  )
}
