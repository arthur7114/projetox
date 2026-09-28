import { useRef } from "react"
import { Link } from "react-router"

import { useCredits } from "@/app/use-credits"
import { COMPRAR_CREDITOS } from "@/components/domain/credits-note"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { DL } from "@/features/settings/layout"
import type { TeamState } from "@/features/settings/use-team"
import { COMPANIES } from "@/mocks/companies"
import { ADICIONAIS, PLANO, type Adicional } from "@/mocks/team"

/**
 * Plano (Q40 A · PD-053 · PRD § 11 e § 29): o Performance com os limites de hipótese do PRD, sem preço (o PRD o deixa
 * "em avaliação"). Os créditos de IA mostram a franquia e o saldo, que leva à aba Créditos de IA (PD-057). O que o PRD
 * põe no plano e ainda não existe fica "Em breve". Adicionais: "Solicitar" registra o pedido; créditos se compram.
 */
export function PlanSection({ team, avisar }: { team: TeamState; avisar: (texto: string) => void }) {
  const { noPlano, pedidos, solicitar } = team
  const { saldo } = useCredits()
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
                  Créditos de IA: {PLANO.creditosIA} por mês,{" "}
                  <Link to="/settings?secao=creditos" className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                    saldo {saldo.total}
                  </Link>
                </li>
              </ul>
            </dd>
            <dt className="text-muted-foreground">Inclui</dt>
            <dd>
              <ul className="flex flex-col gap-0.5">
                <li>Relatórios agendados e personalizados</li>
                <li>Análise preditiva</li>
                <li>Marketing OS com copilotos, apresentações, imagens e design</li>
                <li>Dashboards criados por IA e compartilhados por link</li>
              </ul>
            </dd>
            {/* Cobrança por conector (PD-074): E-commerce e CRM entram como adicionais. */}
            <dt className="text-muted-foreground">Adicionais</dt>
            <dd>Conectores de E-commerce e de CRM</dd>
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
                  {/* Créditos se compram na hora (PD-057): o pacote entra no saldo, sem pedido. */}
                  {a.id === "creditos" ? (
                    <Link to={COMPRAR_CREDITOS} aria-label="Comprar créditos de IA adicionais" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
                      Comprar
                    </Link>
                  ) : pedido ? (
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
