import { useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router"

import { useCredits } from "@/app/use-credits"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BuyCreditsDialog } from "@/features/settings/buy-credits-dialog"
import { DL } from "@/features/settings/layout"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { KIND_LABEL, type AgentKind } from "@/mocks/agent-catalog"
import { agents } from "@/mocks/agents"
import { COMPANIES, type CompanyId } from "@/mocks/companies"
import { AGENDA, CUSTO_AGENTE, CUSTO_DASHBOARD, CUSTO_RESPOSTA, FUNCIONALIDADES, MES, PACOTES, RENOVA_EM, SALDO_BAIXO, consumoPor, creditos, precoPorCredito, quandoCurto, type Lancamento } from "@/mocks/credits"
import { PLANO } from "@/mocks/team"

const int = new Intl.NumberFormat("pt-BR")
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
/** "R$ 0,50 no pacote de 100, R$ 0,45 no de 300 e R$ 0,40 no de 500" (PD-059). */
const precoDoCredito = lista.format(PACOTES.map((p, i) => `${fmt.brlCentavos(precoPorCredito(p))} ${i === 0 ? "no pacote" : "no"} de ${p.creditos}`))
/** Sinal de menos tipográfico, como no resto da plataforma ("−R$ 3.000"). */
const valor = (n: number) => (n > 0 ? `+${int.format(n)}` : `−${int.format(-n)}`)
const nomeEmpresa = (id?: CompanyId) => COMPANIES.find((c) => c.id === id)?.name
const nomeFuncionalidade = (id?: string) => FUNCIONALIDADES.find((f) => f.id === id)?.nome
/** Quem gastou, na lista "Por pessoa": a rotina no horário marcado não tem pessoa. */
const quem = (by: string) => (by === AGENDA ? "Resumos agendados" : by)

// Trilho com limite visível (WCAG 1.4.11), como a barra dos playbooks: o trilho do Rhea some sobre o papel.
const BAR = "gap-0 [&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:border [&_[data-slot=progress-track]]:border-brand-slate/50 [&_[data-slot=progress-track]]:bg-background"
const HISTORICO_INICIAL = 12

/** A linha de baixo de um lançamento: o que gastou, de qual empresa e quem (duas "·" no máximo · PD-046). */
function origem(l: Lancamento): string {
  // A recarga diz quanto foi pago (PD-059); franquia e ajuste, só de onde vieram.
  if (l.kind === "recarga" && l.valor !== undefined) return `${l.by} · ${fmt.brl(l.valor)}`
  if (l.kind !== "consumo") return l.by
  return [nomeFuncionalidade(l.feature), nomeEmpresa(l.company), l.by === AGENDA ? "pela agenda" : l.by].filter(Boolean).join(" · ")
}

function Consumo({ titulo, linhas }: { titulo: string; linhas: [string, number][] }) {
  const id = `consumo-${titulo.toLowerCase().replace(/\s+/g, "-")}`
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
      <h3 id={id} className="text-xs font-medium text-muted-foreground">
        {titulo}
      </h3>
      {linhas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum consumo ainda.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {linhas.map(([nome, n]) => (
            <li key={nome} className="flex items-baseline justify-between gap-4">
              <span className="min-w-0 truncate">{nome}</span>
              <span className="tabular-nums">{int.format(n)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * Créditos de IA (PD-057 · PRD § 22 e § 8 "Configurações › Créditos de IA"): saldo e franquia, consumo por
 * funcionalidade, por pessoa e por empresa, histórico com recargas, quanto custa cada coisa e a compra. O saldo é
 * da conta: as duas empresas gastam da mesma franquia. `?comprar=1` (os avisos de saldo das outras telas) abre a compra.
 */
export function CreditsSection({ avisar }: { avisar: (texto: string) => void }) {
  const { saldo, lancamentos } = useCredits()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  // Vindo de um aviso de saldo em outra tela, a compra volta para lá (só caminho interno).
  const [voltar] = useState(() => {
    const v = params.get("voltar")
    return v && v.startsWith("/") && !v.startsWith("//") ? v : null
  })
  const comprarUrl = params.get("comprar") === "1"
  const [comprando, setComprando] = useState(comprarUrl)
  // Com a aba já aberta, um "Comprar créditos" de outra parte da tela só muda a URL: abre também nesse caso.
  // Ajuste durante a renderização, como o `?conectar=` de Integrações: a URL é a fonte, o diálogo segue.
  const [comprarVisto, setComprarVisto] = useState(comprarUrl)
  if (comprarUrl !== comprarVisto) {
    setComprarVisto(comprarUrl)
    if (comprarUrl) setComprando(true)
  }
  const [todos, setTodos] = useState(false)
  const comprarRef = useRef<HTMLButtonElement>(null)
  const historicoRef = useRef<HTMLHeadingElement>(null)

  const fecharCompra = () => {
    setComprando(false)
    if (params.has("comprar")) setParams({ secao: "creditos" }, { replace: true })
    requestAnimationFrame(() => comprarRef.current?.focus())
  }

  const porFuncionalidade = consumoPor(lancamentos, (l) => l.feature).map(([id, n]) => [nomeFuncionalidade(id) ?? id, n] as [string, number])
  const porPessoa = consumoPor(lancamentos, (l) => l.by).map(([by, n]) => [quem(by), n] as [string, number])
  const porEmpresa = consumoPor(lancamentos, (l) => l.company).map(([id, n]) => [nomeEmpresa(id) ?? id, n] as [string, number])
  const esgotado = saldo.total <= 0
  const baixo = !esgotado && saldo.total <= SALDO_BAIXO
  const visiveis = todos ? lancamentos : lancamentos.slice(0, HISTORICO_INICIAL)

  return (
    <div className="flex flex-col gap-4">
      <Card role="region" aria-labelledby="saldo">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="flex flex-col gap-1">
              <h2 id="saldo" className="text-xs font-medium text-muted-foreground">
                Saldo
              </h2>
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-heading text-3xl font-semibold tracking-tight tabular-nums">{int.format(saldo.total)}</span>
                <span className="text-sm text-muted-foreground">de {int.format(saldo.entradas)} créditos</span>
                {/* Pílula só na exceção (PD-046): saldo no limite ou acabado. */}
                {(baixo || esgotado) && <span className={cn("text-xs font-medium", esgotado ? "text-destructive" : "text-amber-700")}>{esgotado ? "Esgotado" : "Saldo baixo"}</span>}
              </p>
            </div>
            <Button ref={comprarRef} size="sm" variant={baixo || esgotado ? "default" : "outline"} onClick={() => setComprando(true)}>
              Comprar créditos
            </Button>
          </div>
          <Progress value={saldo.total} max={saldo.entradas} aria-label="Saldo de créditos de IA" aria-valuetext={`${int.format(saldo.total)} de ${int.format(saldo.entradas)} créditos`} className={BAR} />
          <dl className={cn(DL, "text-sm")}>
            <dt className="text-muted-foreground">Franquia</dt>
            <dd>
              {int.format(PLANO.creditosIA)} por mês no plano {PLANO.nome}, para as {COMPANIES.length} empresas. Renova em {RENOVA_EM}.
            </dd>
            <dt className="text-muted-foreground">Usados em {MES}</dt>
            <dd className="tabular-nums">{int.format(saldo.usados)}</dd>
            {saldo.ajustado > 0 && (
              <>
                <dt className="text-muted-foreground">Ajuste de saldo</dt>
                <dd className="tabular-nums">{int.format(saldo.ajustado)}</dd>
              </>
            )}
            <dt className="text-muted-foreground">Comprados</dt>
            <dd className="tabular-nums">{saldo.entradas > PLANO.creditosIA || saldo.comprados > 0 ? `${int.format(saldo.comprados)} disponíveis` : "Nenhuma compra este mês"}</dd>
          </dl>
          <p className="text-xs text-muted-foreground">A franquia é gasta primeiro. O que sobrar dela não passa para o mês seguinte; crédito comprado passa.</p>
        </CardContent>
      </Card>

      <Card role="region" aria-labelledby="consumo">
        <CardContent className="flex flex-col gap-4">
          <h2 id="consumo" className="text-sm font-semibold tracking-tight">
            Consumo em {MES}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-8">
            <Consumo titulo="Por funcionalidade" linhas={porFuncionalidade} />
            <Consumo titulo="Por pessoa" linhas={porPessoa} />
            <Consumo titulo="Por empresa" linhas={porEmpresa} />
          </div>
        </CardContent>
      </Card>

      <Card role="region" aria-labelledby="historico-creditos">
        <CardContent className="flex flex-col gap-2">
          <h2 id="historico-creditos" ref={historicoRef} tabIndex={-1} className="rounded-sm text-sm font-semibold tracking-tight outline-none">
            Histórico · <span className="tabular-nums">{lancamentos.length}</span>
          </h2>
          <ul className="divide-y divide-border/70 text-sm">
            {visiveis.map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-0.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:items-baseline">
                <span className="text-xs text-muted-foreground tabular-nums max-sm:col-span-2">{quandoCurto(l.when)}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  {/* Duas linhas no celular: "Análise de criativo · Prospecção | Co…" escondia a campanha. */}
                  <span className="line-clamp-2 font-medium">{l.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{origem(l)}</span>
                </span>
                <span className={cn("self-start tabular-nums sm:self-baseline", l.amount > 0 ? "font-medium" : "text-muted-foreground")}>
                  <span className="sr-only">{l.amount > 0 ? "entrada de" : "saída de"} </span>
                  {valor(l.amount)}
                </span>
              </li>
            ))}
          </ul>
          {lancamentos.length > HISTORICO_INICIAL && (
            <Button
              variant="ghost"
              size="xs"
              className="self-start"
              aria-expanded={todos}
              onClick={() => {
                setTodos((v) => !v)
                // Recolher uma lista longa deixaria o foco perdido lá embaixo: volta ao título do histórico.
                if (todos) requestAnimationFrame(() => historicoRef.current?.focus())
              }}
            >
              {todos ? "Mostrar menos" : `Mostrar todos (${lancamentos.length})`}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card role="region" aria-labelledby="quanto-custa">
        <CardContent className="flex flex-col gap-3">
          <h2 id="quanto-custa" className="text-sm font-semibold tracking-tight">
            Quanto custa
          </h2>
          <dl className={cn(DL, "text-sm")}>
            <dt className="text-muted-foreground">Perguntar à IA</dt>
            <dd>{creditos(CUSTO_RESPOSTA)} por resposta com dado; sem o dado nas fontes, não gasta</dd>
            <dt className="text-muted-foreground">Marketing OS</dt>
            <dd className="flex flex-col gap-1.5">
              {/* Os 21 agentes nos três tipos do catálogo (PD-058), lado a lado a partir de `lg`: numa coluna só a lista
                  passava de 450px. Número à direita, como no consumo. */}
              <div className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-3">
                {(Object.keys(KIND_LABEL) as AgentKind[]).map((kind) => (
                  <section key={kind} aria-labelledby={`custo-${kind}`} className="flex min-w-0 flex-col gap-1">
                    <h3 id={`custo-${kind}`} className="text-xs font-medium text-muted-foreground">
                      {KIND_LABEL[kind]}
                    </h3>
                    <ul className="flex flex-col gap-0.5">
                      {agents
                        .filter((a) => a.kind === kind)
                        .map((a) => (
                          <li key={a.id} className="flex items-baseline justify-between gap-4">
                            <span className="min-w-0">{a.name}</span>
                            <span className="tabular-nums">{CUSTO_AGENTE[a.id]}</span>
                          </li>
                        ))}
                    </ul>
                  </section>
                ))}
              </div>
              <span className="text-xs text-muted-foreground">Por entrega. Refazer ou ajustar é outra entrega, e depois dela cada resposta com dado custa {CUSTO_RESPOSTA}. As perguntas do agente não gastam.</span>
            </dd>
            <dt className="text-muted-foreground">Resumo da IA</dt>
            <dd>O custo de quem escreve, a cada execução. A cada hora, só quando avisa.</dd>
            <dt className="text-muted-foreground">Criar dashboard</dt>
            <dd>{creditos(CUSTO_DASHBOARD)} por dashboard gerado. Pedir de novo gera outro; salvar não gasta.</dd>
            <dt className="text-muted-foreground">Não gastam</dt>
            <dd>Relatórios, achados, metas e dashboards abertos</dd>
            <dt className="text-muted-foreground">Crédito comprado</dt>
            <dd>{precoDoCredito}</dd>
          </dl>
        </CardContent>
      </Card>

      <BuyCreditsDialog
        open={comprando}
        onOpenChange={(v) => (v ? setComprando(true) : fecharCompra())}
        onBought={(pacote, novo) => {
          fecharCompra()
          avisar(`${creditos(pacote.creditos)} adicionados. Saldo: ${int.format(novo)}.`)
          if (voltar) navigate(voltar)
        }}
      />
    </div>
  )
}
