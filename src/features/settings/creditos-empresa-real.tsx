import { useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { CUSTOS, FUNCIONALIDADE, PACOTES, SALDO_BAIXO, creditos, precoPorCredito, useCustoDosAgentes } from "@/features/settings/creditos"
import { DL } from "@/features/settings/layout"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { pedirCreditos, renovaEm, useCreditosReais, type LancamentoReal } from "@/lib/conta/ia"
import { diaCurto } from "@/lib/conta/periodo"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"

// 12 Configurações › Créditos de IA (fase 4 · PD-084 · Q87 A): o saldo do espaço no banco, a franquia do plano, o consumo
// do mês por funcionalidade, pessoa e empresa, o histórico e quanto custa cada coisa que a IA escreve. Comprar créditos
// vira um pedido ao time da The Growth, que lança a recarga depois do pagamento; quem pede é quem gerencia o espaço
// (PD-078).

const int = new Intl.NumberFormat("pt-BR")
const BAR = "gap-0 [&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:border [&_[data-slot=progress-track]]:border-brand-slate/50 [&_[data-slot=progress-track]]:bg-background"
const MES = new Date().toLocaleDateString("pt-BR", { month: "long", timeZone: "America/Sao_Paulo" })
const valor = (n: number) => (n > 0 ? `+${int.format(n)}` : `−${int.format(-n)}`)
const HISTORICO_INICIAL = 12

/** "1 out", no dia de Brasília. */
const quando = (em: string) => diaCurto(new Date(em).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }))

/** A linha de baixo de um lançamento: de onde veio, de qual empresa e quem (duas "·" no máximo · PD-046). */
function origem(l: LancamentoReal): string {
  if (l.tipo === "franquia") return "Plano"
  if (l.tipo === "recarga") return [l.pessoa, l.valor !== null && l.valor !== undefined ? fmt.brl(l.valor) : null].filter(Boolean).join(" · ")
  if (l.tipo === "ajuste") return "Ajuste"
  return [FUNCIONALIDADE[l.funcionalidade ?? ""], l.empresa, l.pessoa].filter(Boolean).join(" · ")
}

/** "De 3 a 15 créditos por entrega, conforme o agente", do catálogo do servidor; sem ele, sem número. */
function custoDaEntrega(a: { de: number; ate: number } | null): string {
  if (!a) return "Cada agente tem o próprio custo por entrega"
  return a.de === a.ate ? `${creditos(a.de)} por entrega` : `De ${a.de} a ${creditos(a.ate)} por entrega, conforme o agente`
}

function Consumo({ titulo, linhas }: { titulo: string; linhas: { nome: string; creditos: number }[] }) {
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
          {linhas.map((l) => (
            <li key={l.nome} className="flex items-baseline justify-between gap-4">
              <span className="min-w-0 truncate">{l.nome}</span>
              <span className="tabular-nums">{int.format(l.creditos)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function CreditosDaEmpresaReal({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const { dados, erro, recarregar } = useCreditosReais(empresa.espaco.id)
  const agentes = useCustoDosAgentes()
  const [params, setParams] = useSearchParams()
  const [pedindo, setPedindo] = useState(params.get("comprar") === "1")
  const [todos, setTodos] = useState(false)
  const pedirRef = useRef<HTMLButtonElement>(null)

  if (!dados) {
    return erro ? (
      <Card>
        <CardContent className="flex flex-col items-start gap-2 text-sm">
          <p className="text-muted-foreground">Não foi possível carregar os créditos de IA.</p>
          <Button variant="outline" size="xs" onClick={() => void recarregar()}>
            Tentar de novo
          </Button>
        </CardContent>
      </Card>
    ) : (
      <Skeleton aria-busy aria-label="Carregando os créditos de IA" className="h-64 w-full" />
    )
  }
  const s = dados.saldo
  const teto = Math.max(s.franquia + s.comprado, s.total, 1)
  const esgotado = s.total <= 0
  const baixo = !esgotado && s.total <= SALDO_BAIXO
  const visiveis = todos ? dados.historico : dados.historico.slice(0, HISTORICO_INICIAL)
  const fechar = () => {
    setPedindo(false)
    if (params.has("comprar")) setParams({ secao: "creditos" }, { replace: true })
    requestAnimationFrame(() => pedirRef.current?.focus())
  }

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
                <span className="font-display text-3xl font-semibold tabular-nums">{int.format(s.total)}</span>
                <span className="text-sm text-muted-foreground">créditos</span>
                {(baixo || esgotado) && <span className={cn("text-xs font-medium", esgotado ? "text-destructive" : "text-amber-700")}>{esgotado ? "Esgotado" : "Saldo baixo"}</span>}
              </p>
            </div>
            {dados.gerencia && !dados.pedido && (
              <Button ref={pedirRef} size="sm" variant={baixo || esgotado ? "default" : "outline"} onClick={() => setPedindo(true)}>
                Comprar créditos
              </Button>
            )}
            {!dados.gerencia && !dados.pedido && <p className="text-sm text-muted-foreground">Só quem gerencia o espaço pede créditos.</p>}
          </div>
          <Progress value={s.total} max={teto} aria-label="Saldo de créditos de IA" aria-valuetext={`${int.format(s.total)} créditos`} className={BAR} />
          <dl className={cn(DL, "text-sm")}>
            <dt className="text-muted-foreground">Franquia</dt>
            <dd>
              {int.format(s.franquia)} por mês no plano {empresa.espaco.plano.nome}, para as empresas do espaço. Restam {int.format(s.franquiaRestante)}; renova em {renovaEm()}.
            </dd>
            <dt className="text-muted-foreground">Usados em {MES}</dt>
            <dd className="tabular-nums">{int.format(s.usadosNoMes)}</dd>
            <dt className="text-muted-foreground">Comprados</dt>
            <dd className="tabular-nums">{s.comprado > 0 ? `${int.format(s.comprado)} disponíveis` : "Nenhum"}</dd>
            {dados.pedido && (
              <>
                <dt className="text-muted-foreground">Pedido</dt>
                <dd>
                  {creditos(dados.pedido.pacote)} por {fmt.brl(dados.pedido.valor)}, em {quando(dados.pedido.em)}. Entra no saldo quando o pagamento for confirmado.
                </dd>
              </>
            )}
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
            <Consumo titulo="Por funcionalidade" linhas={dados.porFuncionalidade.map((f) => ({ nome: FUNCIONALIDADE[f.funcionalidade] ?? f.funcionalidade, creditos: f.creditos }))} />
            <Consumo titulo="Por pessoa" linhas={dados.porPessoa} />
            <Consumo titulo="Por empresa" linhas={dados.porEmpresa} />
          </div>
        </CardContent>
      </Card>

      <Card role="region" aria-labelledby="historico-creditos">
        <CardContent className="flex flex-col gap-2">
          <h2 id="historico-creditos" className="text-sm font-semibold tracking-tight">
            Histórico · <span className="tabular-nums">{dados.historico.length}</span>
          </h2>
          <ul className="divide-y divide-border/70 text-sm">
            {visiveis.map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-0.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:items-baseline">
                <span className="text-xs text-muted-foreground tabular-nums max-sm:col-span-2">{quando(l.em)}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="line-clamp-2 font-medium">{l.titulo}</span>
                  <span className="truncate text-xs text-muted-foreground">{origem(l)}</span>
                </span>
                <span className={cn("self-start tabular-nums sm:self-baseline", l.quantidade > 0 ? "font-medium" : "text-muted-foreground")}>
                  <span className="sr-only">{l.quantidade > 0 ? "entrada de" : "saída de"} </span>
                  {valor(l.quantidade)}
                </span>
              </li>
            ))}
          </ul>
          {dados.historico.length > HISTORICO_INICIAL && (
            <Button variant="ghost" size="xs" className="self-start" aria-expanded={todos} onClick={() => setTodos((v) => !v)}>
              {todos ? "Mostrar menos" : `Mostrar todos (${dados.historico.length})`}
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
            <dd>{creditos(dados.custos.perguntar)} por resposta com dado; sem o dado nas fontes, não gasta</dd>
            <dt className="text-muted-foreground">Marketing OS</dt>
            <dd>
              {custoDaEntrega(agentes)}; o catálogo mostra o custo antes de pedir. Pedir e responder às perguntas do agente não gastam; depois da entrega, cada resposta com dado custa{" "}
              {creditos(agentes?.resposta ?? CUSTOS.resposta)}
            </dd>
            <dt className="text-muted-foreground">Dashboards</dt>
            <dd>{creditos(CUSTOS.dashboard)} por dashboard criado por prompt, quando a prévia chega; salvar e compartilhar não gastam</dd>
            <dt className="text-muted-foreground">Resumos da IA</dt>
            <dd>{creditos(CUSTOS.resumo)} por execução agendada, de quem criou o resumo</dd>
            <dt className="text-muted-foreground">Não gastam</dt>
            <dd>A leitura da IA nos achados, os Insights do Início, relatórios, achados e metas</dd>
            <dt className="text-muted-foreground">Crédito comprado</dt>
            <dd>{PACOTES.map((p) => `${fmt.brlCentavos(precoPorCredito(p))} no pacote de ${p.creditos}`).join(", ")}</dd>
          </dl>
        </CardContent>
      </Card>

      {pedindo && dados.gerencia && !dados.pedido && (
        <PedirCreditos
          espaco={empresa.espaco.id}
          onClose={fechar}
          onPedido={async (pacote) => {
            fechar()
            await recarregar()
            avisar(`Pedido de ${creditos(pacote)} enviado. Os créditos entram no saldo quando o pagamento for confirmado.`)
          }}
        />
      )}
    </div>
  )
}

function PedirCreditos({ espaco, onClose, onPedido }: { espaco: string; onClose: () => void; onPedido: (pacote: number) => void }) {
  const [pacote, setPacote] = useState("100")
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const p = PACOTES.find((x) => String(x.creditos) === pacote) ?? PACOTES[0]
  const enviar = async () => {
    setEnviando(true)
    const r = await pedirCreditos(espaco, p.creditos)
    setEnviando(false)
    if (r.ok) return onPedido(p.creditos)
    setErro(r.erro === "pedido_pendente" ? "Já há um pedido aguardando o pagamento." : "Não foi possível enviar o pedido. Tente de novo.")
  }
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Comprar créditos</DialogTitle>
          <DialogDescription>O time da The Growth recebe o pedido e envia a cobrança. Os créditos entram no saldo quando o pagamento for confirmado.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={pacote} onValueChange={(v) => setPacote(String(v))} aria-label="Pacote de créditos" className="gap-0 divide-y divide-border/70 rounded-xl border">
          {PACOTES.map((x) => {
            const id = `pacote-${x.creditos}`
            return (
              <div key={x.creditos} className="flex items-start gap-3 px-4 py-3">
                <RadioGroupItem value={String(x.creditos)} id={id} aria-describedby={`${id}-nota`} className="mt-0.5" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <Label htmlFor={id} className="flex items-baseline justify-between gap-4 leading-snug">
                    {creditos(x.creditos)}
                    <span className="tabular-nums">{fmt.brl(x.preco)}</span>
                  </Label>
                  <span id={`${id}-nota`} className="text-xs text-muted-foreground tabular-nums">
                    {fmt.brlCentavos(precoPorCredito(x))} por crédito
                  </span>
                </span>
              </div>
            )
          })}
        </RadioGroup>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void enviar()} disabled={enviando}>
            Pedir {creditos(p.creditos)} por {fmt.brl(p.preco)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
