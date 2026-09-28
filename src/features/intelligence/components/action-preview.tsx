import { useState, type ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { estimateImpact, estimateRedistribution, monthClose, parseDaily, type AdjustModel, type RedistributionModel } from "@/lib/adjust-impact"
import type { IntelligenceItem } from "@/mocks/intelligence"

type Adjust = NonNullable<IntelligenceItem["actions"]["adjust"]>

function PreviewBody({
  adjust,
  source,
  onCancel,
  onConfirm,
}: {
  adjust: Adjust
  source: string
  onCancel: () => void
  onConfirm: (proposed: string) => void
}) {
  // Estado local remontado a cada abertura (ver `key` abaixo): cancelar descarta a edição,
  // em vez de guardar um valor abandonado para o próximo registro.
  const [proposed, setProposed] = useState(adjust.proposed)
  const [tentouRegistrar, setTentouRegistrar] = useState(false)
  const numeric = adjust.kind !== "pause"
  const valor = numeric ? parseDaily(proposed) : null
  // O campo aceita "R$ 420/dia" ou "420"; o que invalida é não haver número, ou não sobrar orçamento.
  const erro = !numeric ? null : valor === null ? `Informe um valor com número (ex.: ${adjust.proposed}).` : valor < 0 ? "O orçamento não pode ser negativo." : null
  // O impacto é recalculado a cada tecla a partir do que a pessoa propõe (PD-034).
  const impacto = erro ? null : estimateImpact(adjust.model, valor ?? adjust.model.currentDaily, adjust.kind)

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8">Prévia: {adjust.label}</DialogTitle>
        <DialogDescription>
          Registrar guarda a decisão no histórico do achado. Nada muda em <strong className="font-medium text-foreground">{source}</strong>.
        </DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm">
        <dt className="text-muted-foreground">Estado atual</dt>
        <dd className="font-medium tabular-nums">{adjust.current}</dd>
        <dt className="text-muted-foreground">Proposta</dt>
        <dd>
          {numeric ? (
            <Input
              id="valor-proposto"
              value={proposed}
              onChange={(e) => setProposed(e.target.value)}
              inputMode="numeric"
              aria-label="Valor proposto"
              aria-invalid={!!erro && tentouRegistrar}
              aria-describedby={erro && tentouRegistrar ? "proposed-error" : undefined}
              className="h-8 max-w-48 tabular-nums"
            />
          ) : (
            <span className="font-medium">{adjust.proposed}</span>
          )}
          {erro && tentouRegistrar && (
            <span id="proposed-error" className="mt-1 block text-xs text-destructive">
              {erro}
            </span>
          )}
        </dd>
        {/* Duas naturezas, ditas separadamente: o investimento é conta, o resultado é projeção (PD-016). */}
        <dt className="text-muted-foreground">Investimento</dt>
        <dd className="font-medium tabular-nums">{impacto ? impacto.spend : "—"}</dd>
        {/* Ritmo da conta (B1): o fechamento do mês é conta, e diz se o ajuste resolve o estouro ou só reduz. */}
        {adjust.model.month && (
          <>
            <dt className="text-muted-foreground">Fechamento</dt>
            <dd className="tabular-nums">{impacto?.monthEnd ?? "—"}</dd>
          </>
        )}
        {impacto?.outcome && (
          <>
            <dt className="text-muted-foreground">Efeito estimado</dt>
            <dd className="flex flex-col gap-0.5">
              <span className="tabular-nums">{impacto.outcome}</span>
              <span className="text-xs text-muted-foreground">estimativa da IA pelo histórico</span>
            </dd>
          </>
        )}
      </dl>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        {/* Sempre habilitado: desabilitar tira o botão da ordem de Tab e não diz o que falta. */}
        <Button
          onClick={() => {
            setTentouRegistrar(true)
            if (erro) {
              document.getElementById("valor-proposto")?.focus()
              return
            }
            onConfirm(proposed)
          }}
        >
          Registrar decisão
        </Button>
      </DialogFooter>
    </>
  )
}

// Action Preview como camada sobre o Insight Detail (Decision log 04.1).
// Regra do produto: **nada é enviado à plataforma**, nem antes nem depois de confirmar — a confirmação
// registra a decisão no histórico do item. A copy diz isso ANTES do clique, não depois.
export function ActionPreview({
  adjust,
  source,
  open,
  onOpenChange,
  onConfirm,
  finalFocus,
}: {
  adjust: Adjust
  /** Plataforma citada na frase de honestidade (Meta Ads · Google Ads · Shopify). */
  source: string
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (proposed: string) => void
  /** Aberta pela alternativa da conversa, a prévia não tem gatilho na página: quem abre diz para onde o foco volta. */
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"]
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" aria-modal="true" finalFocus={finalFocus}>
        {open && (
          <PreviewBody
            key={String(open)}
            adjust={adjust}
            source={source}
            onCancel={() => onOpenChange(false)}
            onConfirm={(p) => {
              onConfirm(p)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

const brl = (n: number) => `R$\u00a0${Math.round(n).toLocaleString("pt-BR")}`

/** A proposta do agente com quem a fez ("Proposta do Analista de mídia paga"), a conversa de onde veio e o id dela (PD-062). */
export type AgentProposal = RedistributionModel & { agente: string; conversa?: string; agentId?: string; id?: string }

function RedistributionBody({ proposta, fechamento, onCancel, onConfirm }: { proposta: AgentProposal; fechamento?: AdjustModel; onCancel: () => void; onConfirm: (valor: number) => void }) {
  const { de, para } = proposta
  // Mover verba entre plataformas não muda o total: o fechamento do mês é o mesmo antes e depois (PD-062).
  const fecha = fechamento ? monthClose(fechamento, fechamento.currentDaily) : undefined
  // Mesmo contrato da prévia do ajuste (PD-034): o valor sugerido vem preenchido e o efeito é recalculado a cada tecla.
  const [texto, setTexto] = useState(brl(proposta.valor))
  const [tentouRegistrar, setTentouRegistrar] = useState(false)
  const valor = parseDaily(texto)
  const erro =
    valor === null ? `Informe um valor com número (ex.: ${brl(proposta.valor)}).` : valor <= 0 ? "Informe um valor acima de zero." : valor > de.investimento ? `${de.plataforma} tem ${brl(de.investimento)} no mês.` : null
  const efeito = erro || valor === null ? null : estimateRedistribution(proposta, valor)

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8">Prévia: Mover orçamento entre plataformas</DialogTitle>
        <DialogDescription>
          Proposta do {proposta.agente}. Registrar guarda a decisão no histórico do achado. Nada muda em{" "}
          <strong className="font-medium text-foreground">
            {de.plataforma} e {para.plataforma}
          </strong>
          .
        </DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm">
        <dt className="text-muted-foreground">Estado atual</dt>
        {/* Plataforma e valor não se separam na quebra de linha ("Google Ads R$" | "18.000"). */}
        <dd className="tabular-nums">
          <span className="whitespace-nowrap">
            {de.plataforma} {brl(de.investimento)}
          </span>{" "}
          e{" "}
          <span className="whitespace-nowrap">
            {para.plataforma} {brl(para.investimento)}
          </span>{" "}
          no mês
        </dd>
        <dt className="text-muted-foreground">Mover</dt>
        <dd className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Input
            id="valor-a-mover"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            inputMode="numeric"
            aria-label={`Valor a mover de ${de.plataforma} para ${para.plataforma}`}
            aria-invalid={!!erro && tentouRegistrar}
            aria-describedby={erro && tentouRegistrar ? "valor-a-mover-erro" : undefined}
            className="h-8 max-w-36 tabular-nums"
          />
          <span className="text-muted-foreground">
            de {de.plataforma} para {para.plataforma}
          </span>
          {erro && tentouRegistrar && (
            <span id="valor-a-mover-erro" className="block w-full text-xs text-destructive">
              {erro}
            </span>
          )}
        </dd>
        {/* Duas naturezas, ditas separadamente (PD-016): a divisão do investimento é conta, o efeito é projeção. */}
        <dt className="text-muted-foreground">Proposta</dt>
        <dd className="font-medium tabular-nums">
          {efeito ? (
            <>
              <span className="whitespace-nowrap">
                {de.plataforma} {brl(efeito.de)}
              </span>{" "}
              e{" "}
              <span className="whitespace-nowrap">
                {para.plataforma} {brl(efeito.para)}
              </span>
            </>
          ) : (
            "—"
          )}
        </dd>
        {fecha && (
          <>
            <dt className="self-start text-muted-foreground">Fechamento</dt>
            <dd className="flex flex-col gap-0.5">
              <span className="tabular-nums">{fecha.frase}.</span>
              <span className="text-xs text-muted-foreground">{fecha.gap > 0 ? "Mover verba entre plataformas não muda o total: o achado segue aberto." : "Mover verba entre plataformas não muda o total."}</span>
            </dd>
          </>
        )}
        {efeito && (
          <>
            <dt className="self-start text-muted-foreground">Efeito estimado</dt>
            <dd className="flex flex-col gap-0.5">
              <span className="tabular-nums">{efeito.outcome}</span>
              <span className="text-xs text-muted-foreground">estimativa da IA, {efeito.condicao}</span>
            </dd>
          </>
        )}
      </dl>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          onClick={() => {
            setTentouRegistrar(true)
            if (erro || valor === null) {
              document.getElementById("valor-a-mover")?.focus()
              return
            }
            onConfirm(valor)
          }}
        >
          Registrar decisão
        </Button>
      </DialogFooter>
    </>
  )
}

/**
 * Prévia da proposta de um agente (PD-058, decisão do usuário): vinda da conversa do Analista de mídia paga, a
 * prévia do achado mostra o que o agente propôs (quanto mover, de onde, para onde e o efeito), não o ajuste do
 * achado. Mesma regra da prévia do ajuste: registrar guarda a decisão, nada é enviado à plataforma.
 */
export function AgentProposalPreview({
  proposta,
  fechamento,
  open,
  onOpenChange,
  onConfirm,
  finalFocus,
}: {
  proposta: AgentProposal
  /** Ritmo do mês do achado de orçamento (B1): a prévia mostra que o total não muda. */
  fechamento?: AdjustModel
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (valor: number) => void
  /** A prévia abre sozinha (vinda da conversa), sem gatilho para onde o foco voltar: quem abre diz para onde ele vai. */
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"]
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" aria-modal="true" finalFocus={finalFocus}>
        {open && (
          <RedistributionBody
            key={String(open)}
            proposta={proposta}
            fechamento={fechamento}
            onCancel={() => onOpenChange(false)}
            onConfirm={(v) => {
              onConfirm(v)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
