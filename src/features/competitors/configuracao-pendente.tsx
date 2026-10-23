import { useId, type ReactNode } from "react"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Favicon } from "@/features/competitors/favicon"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// "Configuração pendente" de Mercado e do Monitor de GEO/AEO (PD-176): a fonte de dado ainda não está ligada na
// plataforma. Em vez de uma faixa de aviso, o estado mostra o que vai aparecer ali: os nomes dos números, o desenho do
// gráfico, a moldura do anúncio, as IAs, tudo em tracejado de névoa (o tracejado é a lacuna de dado, PD-046), sem um
// número sequer. À esquerda, as barras da marca paradas, o título, uma frase e o que a pessoa faz agora.

export type PreviaDoPendente =
  /** Os números que chegam (rótulos) e, opcional, o nome do gráfico que se desenha embaixo. */
  | { tipo: "numeros"; itens: string[]; grafico?: string }
  /** As molduras dos anúncios dos concorrentes. */
  | { tipo: "anuncios" }
  /** A presença da marca em cada IA. */
  | { tipo: "motores"; motores: { nome: string; dominio: string }[] }
  /** As linhas de interesse dos termos (os termos são da empresa, reais). */
  | { tipo: "linhas"; termos: string[] }

const TRACO = "border border-dashed border-brand-slate"

export function ConfiguracaoPendente({
  titulo = "Configuração pendente",
  texto,
  previa,
  acao,
  nivel = "h2",
  forma = "painel",
  className,
}: {
  /** O título do estado; o GEO usa "Coleta parada do nosso lado" quando a fonte recusou a conta (PD-221). */
  titulo?: string
  texto: ReactNode
  previa: PreviaDoPendente
  /** O que a pessoa faz agora mesmo (um link, um botão). */
  acao?: ReactNode
  nivel?: "h2" | "h3"
  /**
   * `painel`: a mensagem à esquerda e a prévia grande (números e gráfico) à direita. `faixa`: a mesma geometria da faixa
   * de números que vai aparecer ali (uma linha, os rótulos com o tracejado no lugar do número), para quando a seção é
   * secundária na tela; com o dado, a faixa entra no mesmo lugar sem a tela pular.
   */
  forma?: "painel" | "faixa"
  className?: string
}) {
  const id = useId()
  const Titulo = nivel
  if (forma === "faixa" && previa.tipo === "numeros") {
    return (
      <section
        aria-labelledby={id}
        data-slot="configuracao-pendente"
        className={cn("grid min-w-0 overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]", className)}
      >
        <div className="flex min-w-0 items-start gap-3 px-5 py-4">
          <BarrasDaMarca modo="parado" className="mt-px size-5" />
          <div className="flex min-w-0 flex-col gap-1">
            <Titulo id={id} className={TIPO.tituloDoCartao}>
              {titulo}
            </Titulo>
            <p className={cn(TIPO.secundario, "max-w-[52ch] text-pretty text-muted-foreground")}>{texto}</p>
            {acao && <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1.5">{acao}</div>}
          </div>
        </div>
        <div className="min-w-0 border-t border-border bg-muted/40 lg:border-t-0 lg:border-l">
          <p className="sr-only">{textoDaPrevia(previa)}</p>
          <dl
            aria-hidden
            className="grid h-full grid-cols-2 sm:grid-cols-4 [&>*]:border-border max-sm:[&>*:nth-child(2n)]:border-l max-sm:[&>*:nth-child(n+3)]:border-t sm:[&>*+*]:border-l"
          >
            {previa.itens.map((rotulo) => (
              <div key={rotulo} className="flex min-w-0 flex-col justify-center gap-2.5 px-5 py-4">
                <dt className={cn(TIPO.secundario, "truncate font-medium text-muted-foreground")}>{rotulo}</dt>
                <dd className="h-6 w-full max-w-20 border-b-2 border-dashed border-brand-slate" />
              </div>
            ))}
          </dl>
        </div>
      </section>
    )
  }
  return (
    <section
      aria-labelledby={id}
      data-slot="configuracao-pendente"
      className={cn("grid min-w-0 overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]", className)}
    >
      <div className="flex flex-col items-start gap-3 p-6">
        <BarrasDaMarca modo="parado" className="size-10" />
        <Titulo id={id} className={TIPO.secao}>
          {titulo}
        </Titulo>
        <p className="max-w-[48ch] text-sm text-pretty text-muted-foreground">{texto}</p>
        {acao && <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">{acao}</div>}
      </div>
      <div className="min-w-0 border-t border-border bg-muted/40 p-6 lg:border-t-0 lg:border-l">
        <p className="sr-only">{textoDaPrevia(previa)}</p>
        <div aria-hidden>
          <Previa previa={previa} />
        </div>
      </div>
    </section>
  )
}

function textoDaPrevia(p: PreviaDoPendente): string {
  if (p.tipo === "numeros") return `Aparecem aqui: ${[...p.itens, ...(p.grafico ? [p.grafico] : [])].join(", ")}.`
  if (p.tipo === "anuncios") return "Aparecem aqui os anúncios dos concorrentes, com o criativo, o texto e há quantos dias estão no ar."
  if (p.tipo === "motores") return `Aparece aqui a presença da marca em ${p.motores.map((m) => m.nome).join(", ")}.`
  return `Aparece aqui o interesse ao longo do tempo${p.termos.length ? ` de ${p.termos.join(", ")}` : ""}.`
}

function Previa({ previa: p }: { previa: PreviaDoPendente }) {
  if (p.tipo === "numeros") {
    return (
      <div className="flex flex-col gap-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {p.itens.map((rotulo) => (
            <div key={rotulo} className="flex min-w-0 flex-col gap-1.5">
              <dt className="truncate text-[13px]/[18px] font-medium text-muted-foreground">{rotulo}</dt>
              <dd className="h-8 w-full max-w-24 border-b-2 border-dashed border-brand-slate" />
            </div>
          ))}
        </dl>
        {p.grafico && <GraficoFantasma rotulo={p.grafico} />}
      </div>
    )
  }
  if (p.tipo === "anuncios") {
    return (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {["Criativo", "Criativo", "Criativo", "Criativo"].map((r, i) => (
          <li key={i} className={cn("flex min-w-0 flex-col gap-2.5", i === 2 && "hidden sm:flex", i === 3 && "hidden xl:flex")}>
            <span className={cn("flex aspect-[4/5] w-full items-center justify-center rounded-lg text-xs text-muted-foreground", TRACO)}>{r}</span>
            <span className="text-[13px]/[18px] font-medium text-ink-2">Concorrente</span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              No ar há
              <span className={cn("h-1.5 flex-1 rounded-full", TRACO)} />
            </span>
          </li>
        ))}
      </ul>
    )
  }
  if (p.tipo === "motores") {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[13px]/[18px] font-medium text-muted-foreground">Em quantas respostas de cada IA a marca aparece</p>
        <ul className="flex flex-col gap-3">
          {p.motores.map((m) => (
            <li key={m.nome} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_2.5rem] items-center gap-3">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <Favicon dominio={m.dominio} nome={m.nome} />
                <span className="truncate">{m.nome}</span>
              </span>
              <span className={cn("h-2 rounded-full", TRACO)} />
              <span className="h-6 border-b-2 border-dashed border-brand-slate" />
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      {p.termos.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
          {p.termos.map((t) => (
            <li key={t} className="flex min-w-0 items-center gap-1.5 text-[13px]/[18px] text-ink-2">
              <span className="w-4 border-t-2 border-dashed border-brand-slate" />
              <span className="truncate">{t}</span>
            </li>
          ))}
        </ul>
      )}
      <GraficoFantasma rotulo="Interesse ao longo do tempo" linhas={Math.max(1, Math.min(4, p.termos.length))} />
    </div>
  )
}

const CURVAS = [
  "M0 80 C 30 76, 50 64, 80 68 S 130 78, 160 62 S 210 44, 240 52 S 290 58, 320 38 S 370 22, 400 16",
  "M0 56 C 40 44, 70 62, 110 56 S 180 36, 220 46 S 300 66, 340 52 S 380 40, 400 44",
  "M0 88 C 50 84, 90 76, 140 82 S 220 70, 260 76 S 340 62, 400 66",
  "M0 36 C 40 50, 80 42, 130 32 S 210 26, 250 40 S 330 48, 400 30",
]

/** O desenho do gráfico que vai aparecer: grade, eixo e a curva em tracejado de névoa, com a área clara embaixo. */
function GraficoFantasma({ rotulo, linhas = 1 }: { rotulo: string; linhas?: number }) {
  const id = `area-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-[13px]/[18px] font-medium text-muted-foreground">{rotulo}</figcaption>
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="h-28 w-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--brand-slate)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--brand-slate)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 50, 80].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="var(--chart-grid)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1="0" x2="400" y1="99.5" y2="99.5" stroke="var(--border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {linhas === 1 && <path d={`${CURVAS[0]} L 400 100 L 0 100 Z`} fill={`url(#${id})`} />}
        {CURVAS.slice(0, linhas).map((d) => (
          <path key={d} d={d} fill="none" stroke="var(--brand-slate)" strokeWidth="1.75" strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </figure>
  )
}
