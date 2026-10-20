import { useState, type FormEvent, type ReactNode } from "react"
import { NavLink } from "react-router"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ABAS_DO_MERCADO } from "@/features/competitors/abas"
import { mesCurto, numero, textoDoErroDoMercado, type Intencao, type Posicoes } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Peças comuns das telas de Mercado › Concorrentes (PD-110 · PD-113): o cabeçalho com as abas (Concorrentes, Anúncios e
// as telas do Ubersuggest), a busca por domínio ou palavra, o estado de quando a consulta não acontece e os sinais das
// tabelas (intenção, dificuldade, tendência) e o gráfico das faixas de posição.

/** h1 da tela, a linha de contexto e as abas do Mercado. */
export function CabecalhoDoMercado({ titulo, detalhe, acoes }: { titulo: ReactNode; detalhe?: ReactNode; acoes?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
          {detalhe && <p className="text-sm text-muted-foreground">{detalhe}</p>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>
      <ExplorerSubNav label="Mercado">
        {ABAS_DO_MERCADO.map((a) => (
          <NavLink key={a.to} to={a.to} end={a.to === "/competitors"} className={({ isActive }) => (isActive ? SUBNAV_ACTIVE : SUBNAV_ITEM)}>
            {a.rotulo}
          </NavLink>
        ))}
      </ExplorerSubNav>
    </header>
  )
}

/** A consulta não aconteceu: Configuração pendente, limite do mês, fonte fora do ar (com Tentar de novo). */
export function EstadoDaConsulta({ erro, fonte = "seo", tentar, className }: { erro: string | null | undefined; fonte?: "seo" | "anuncios"; tentar?: () => unknown; className?: string }) {
  const t = textoDoErroDoMercado(erro, fonte)
  const [tentando, setTentando] = useState(false)
  return (
    <Alert className={className}>
      <AlertTitle>{t.titulo}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span>{t.texto}</span>
        {t.tentar && tentar && (
          <Button
            variant="outline"
            size="xs"
            disabled={tentando}
            onClick={async () => {
              setTentando(true)
              try {
                await tentar()
              } finally {
                setTentando(false)
              }
            }}
          >
            {tentando ? "Tentando…" : "Tentar de novo"}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

/** A faixa de busca das telas do Ubersuggest: um campo e Buscar, com Brasil e português fixos. */
export function FaixaDeBusca({
  rotulo,
  inicial,
  placeholder,
  onBuscar,
  validar,
  invalido,
}: {
  rotulo: string
  inicial: string
  placeholder: string
  onBuscar: (valor: string) => void
  validar?: (v: string) => string | null
  invalido?: string
}) {
  const [valor, setValor] = useState(inicial)
  const [erro, setErro] = useState<string | null>(null)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const v = validar ? validar(valor) : valor.trim() || null
    if (!v) return setErro(invalido ?? "Confira o que foi digitado.")
    setErro(null)
    onBuscar(v)
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-1.5 rounded-xl bg-card p-4 ring-1 ring-foreground/10 shadow-xs">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-60 flex-1 flex-col gap-1.5">
          <Label htmlFor="busca-do-mercado">{rotulo}</Label>
          <Input id="busca-do-mercado" value={valor} onChange={(e) => setValor(e.target.value)} placeholder={placeholder} aria-invalid={!!erro} aria-describedby={erro ? "erro-da-busca" : undefined} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Local</span>
          <span className="flex h-9 items-center text-sm text-muted-foreground">Brasil · português</span>
        </div>
        <Button type="submit">Buscar</Button>
      </div>
      {erro && (
        <p id="erro-da-busca" role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      )}
    </form>
  )
}

const LETRA: Record<Intencao, { letra: string; nome: string }> = {
  informacional: { letra: "I", nome: "Informacional" },
  navegacional: { letra: "N", nome: "Navegacional" },
  comercial: { letra: "C", nome: "Comercial" },
  transacional: { letra: "T", nome: "Transacional" },
}

/** Intenção de busca, como o Ubersuggest: letras, a principal em destaque. */
export function Intencoes({ lista }: { lista: Intencao[] }) {
  if (!lista.length) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-flex gap-1" aria-label={`Intenção: ${lista.map((i) => LETRA[i].nome).join(", ")}`}>
      {lista.map((i, n) => (
        <span
          key={i}
          title={LETRA[i].nome}
          aria-hidden
          className={cn("inline-flex size-5 items-center justify-center rounded-sm text-[11px] font-semibold", n === 0 ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}
        >
          {LETRA[i].letra}
        </span>
      ))}
    </span>
  )
}

/** Dificuldade 0–100 (SEO ou paga): o número com o sinal de fácil, médio ou difícil. */
export function Dificuldade({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-muted-foreground">—</span>
  const nivel = valor < 30 ? { cor: "bg-emerald-700", nome: "fácil" } : valor < 60 ? { cor: "bg-amber-600", nome: "médio" } : { cor: "bg-destructive", nome: "difícil" }
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums" title={`Dificuldade ${valor} de 100 (${nivel.nome})`}>
      <span aria-hidden className={cn("size-2 rounded-full", nivel.cor)} />
      {valor}
      <span className="sr-only"> ({nivel.nome})</span>
    </span>
  )
}

/** Buscas dos últimos 12 meses em barrinhas (a coluna "Tendência" das ideias de palavras). */
export function MiniTendencia({ serie }: { serie: { mes: string; volume: number }[] }) {
  if (!serie.length) return <span className="text-muted-foreground">—</span>
  const max = Math.max(...serie.map((s) => s.volume), 1)
  return (
    <span className="inline-flex h-5 items-end gap-px" role="img" aria-label={`Buscas de ${mesCurto(serie[0].mes)} a ${mesCurto(serie.at(-1)!.mes)}: de ${numero(serie[0].volume)} a ${numero(serie.at(-1)!.volume)}`}>
      {serie.map((s) => (
        <span key={s.mes} className="w-1 rounded-[1px] bg-chart-5/70" style={{ height: `${Math.max(8, (s.volume / max) * 100)}%` }} />
      ))}
    </span>
  )
}

const FAIXAS = {
  p1_3: { label: "1–3", color: "var(--color-emerald-700)" },
  p4_10: { label: "4–10", color: "var(--chart-5)" },
  p11_50: { label: "11–50", color: "var(--color-amber-600)" },
  p51_100: { label: "51–100", color: "var(--chart-2)" },
} satisfies ChartConfig

/** Palavras-chave por faixa de posição, mês a mês (o "Ranking de palavras-chave SEO" do Ubersuggest). */
export function GraficoDeFaixas({ meses, className }: { meses: { mes: string; posicoes: Posicoes }[]; className?: string }) {
  const dados = meses.map((m) => ({ mes: mesCurto(m.mes), ...m.posicoes }))
  return (
    <ChartContainer config={FAIXAS} className={cn("aspect-auto h-56 w-full", className)}>
      <BarChart data={dados} margin={{ left: 4, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => numero(v)} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        {(Object.keys(FAIXAS) as (keyof typeof FAIXAS)[]).map((k, i, a) => (
          <Bar key={k} dataKey={k} stackId="faixas" fill={`var(--color-${k})`} radius={i === a.length - 1 ? [3, 3, 0, 0] : 0} />
        ))}
      </BarChart>
    </ChartContainer>
  )
}

/** Um número do topo (faixa de KPI), com a variação opcional. */
export function NumeroDoTopo({ rotulo, valor, variacao, dica }: { rotulo: string; valor: ReactNode; variacao?: ReactNode; dica?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-muted-foreground" title={dica}>
        {rotulo}
      </dt>
      <dd className="flex flex-wrap items-baseline gap-x-2 font-display text-2xl leading-none font-semibold whitespace-nowrap tabular-nums">
        {valor}
        {variacao && <span className="font-sans text-xs font-medium text-emerald-700">{variacao}</span>}
      </dd>
    </div>
  )
}

/** Tracejado de lacuna (PD-046): o lugar vazio diz o que falta e o que fazer. */
export function Lacuna({ titulo, children, acao }: { titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-brand-slate px-5 py-6">
      <p className="font-medium">{titulo}</p>
      {children && <div className="max-w-prose text-sm text-muted-foreground">{children}</div>}
      {acao}
    </div>
  )
}
