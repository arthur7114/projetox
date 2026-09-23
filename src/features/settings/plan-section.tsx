import { useRef } from "react"

import { useAgents } from "@/app/use-agents"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DL } from "@/features/settings/layout"
import type { TeamState } from "@/features/settings/use-team"
import { COMPANIES } from "@/mocks/companies"
import { ADICIONAIS, PLANO, type Adicional } from "@/mocks/team"

/**
 * Plano (Q40 A · PD-053 · PRD § 11 e § 29): o Performance com os limites de hipótese do PRD, sem preço (o PRD o deixa
 * "em avaliação"). Dos créditos de IA, a franquia e o saldo do mês: o consumo por agente é o do Marketing OS
 * (PD-058). O que o PRD põe no plano e ainda não existe fica "Em breve". Adicionais: "Solicitar" registra o pedido.
 */
export function PlanSection({ team, avisar }: { team: TeamState; avisar: (texto: string) => void }) {
  const { noPlano, pedidos, solicitar } = team
  const { credits } = useAgents()
  // O botão some ao pedir: o foco vai à data do pedido, que toma o lugar dele.
  const pedidoRefs = useRef<Partial<Record<Adicional, HTMLSpanElement | null>>>({})

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent>
          <dl className={DL}>
            <dt className="text-muted-foreground">Plano</dt>
            <dd className="font-medium">{PLANO.nome}</dd>
            <dt className="text-muted-foreground">Limites</dt>
            <dd>
              <ul className="flex flex-col gap-0.5">
                <li>
                  Empresas: {COMPANIES.length} de {PLANO.empresas}
                </li>
                <li>
                  Pessoas: {noPlano} de {PLANO.pessoas}
                </li>
                <li>
                  Créditos de IA: {credits.balance} de {PLANO.creditosIA} no mês, renova {credits.renews}
                </li>
              </ul>
            </dd>
            <dt className="text-muted-foreground">Inclui</dt>
            <dd>
              <ul className="flex flex-col gap-0.5">
                <li>Relatórios agendados e personalizados</li>
                <li>Análise preditiva</li>
                <li>Marketing OS com copilotos, apresentações, imagens e design</li>
              </ul>
            </dd>
            <dt className="text-muted-foreground">Em breve</dt>
            <dd>
              <ul className="flex flex-col gap-0.5">
                <li>Dashboard com IA</li>
              </ul>
            </dd>
          </dl>
        </CardContent>
      </Card>

      {/* Mesmo cabeçalho do cartão "Dados de exemplo": dentro de Configurações os cartões de seção falam igual. */}
      <Card role="region" aria-labelledby="adicionais">
        <CardContent className="flex flex-col gap-2">
          <h2 id="adicionais" className="text-sm font-semibold tracking-tight">
            Adicionais
          </h2>
          <ul className="divide-y divide-border/70">
            {ADICIONAIS.map((a) => {
              const pedido = pedidos[a.id]
              return (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-2.5 first:pt-0 last:pb-0">
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{a.nome}</span>
                    <span className="text-xs text-muted-foreground">{a.detalhe}</span>
                  </span>
                  {pedido ? (
                    <span
                      ref={(el) => {
                        pedidoRefs.current[a.id] = el
                      }}
                      tabIndex={-1}
                      className="rounded-sm text-xs text-muted-foreground"
                    >
                      Solicitado em {pedido}
                    </span>
                  ) : (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        solicitar(a.id)
                        avisar(`Pedido de ${a.frase} registrado.`)
                        requestAnimationFrame(() => pedidoRefs.current[a.id]?.focus())
                      }}
                      aria-label={`Solicitar ${a.frase}`}
                    >
                      Solicitar
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
