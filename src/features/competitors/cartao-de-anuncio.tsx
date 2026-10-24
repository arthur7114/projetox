import { ArrowUpRight } from "lucide-react"

import { Miniatura } from "@/components/widgets/miniatura"
import { FaixaDeNumeros, NumeroDaFaixa } from "@/features/competitors/componentes"
import { diasNoAr } from "@/features/competitors/dias-no-ar"
import { Favicon } from "@/features/competitors/favicon"
import { diaEMes, linkDaBiblioteca, ONDE_RODA, rotuloDaPlataforma, rotuloDoFormato, type Anuncio, type IndicadoresDeAnuncios } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// O anúncio de um concorrente (PD-112) no molde do cartão de criativo (direção visual › 3.5, Foreplay): a miniatura 4:5
// sangrada no topo, a plataforma e o formato sobre ela, a marca com o ícone do site, o texto, há quantos dias está no
// ar numa barra de duração e o link para a biblioteca de origem. Cartão próprio porque o widget de criativo da
// biblioteca (PD-104) é de métrica da conta e não leva o texto do anúncio nem o link externo.

const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`
const FORMATO_DA_MINIATURA = { imagem: "imagem", video: "video", carrossel: "carrossel" } as const

export function CartaoDeAnuncio({ a, mostrarConcorrente = true, escalaDias = 60 }: { a: Anuncio; mostrarConcorrente?: boolean; escalaDias?: number }) {
  const noAr = diasNoAr(a)
  const onde = a.plataformas.map((p) => ONDE_RODA[p] ?? p).join(", ")
  const formato = a.formato in FORMATO_DA_MINIATURA ? FORMATO_DA_MINIATURA[a.formato as keyof typeof FORMATO_DA_MINIATURA] : null
  const pct = noAr === null ? 0 : Math.max(4, Math.min(100, (noAr / Math.max(escalaDias, 1)) * 100))
  return (
    <article
      data-slot="anuncio"
      aria-label={`Anúncio de ${a.concorrente.nome}${a.titulo ? `: ${a.titulo}` : ""}`}
      className="group/criativo flex h-full flex-col overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 transition-shadow duration-(--dur-2) hover:shadow-e2"
    >
      <div className="relative">
        <Miniatura
          src={a.midia}
          alt={a.titulo ? `Criativo: ${a.titulo}` : `Criativo de ${a.pagina.nome}`}
          formato={a.formato === "texto" ? null : formato}
          className="aspect-[4/5] w-full rounded-none"
        />
        <span className="absolute top-2 left-2 rounded-[5.2px] bg-background/90 px-1.5 py-0.5 text-[11px]/[14px] font-medium tracking-[0.02em] shadow-xs">
          {rotuloDaPlataforma(a.pagina.plataforma)}
          <span className="sr-only">, {rotuloDoFormato(a.formato)}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex min-w-0 items-center gap-2">
          {mostrarConcorrente && <Favicon dominio={a.concorrente.dominio} nome={a.concorrente.nome} />}
          <div className="flex min-w-0 flex-col">
            {mostrarConcorrente && <span className="truncate text-sm font-medium">{a.concorrente.nome}</span>}
            <span className="truncate text-xs text-muted-foreground">
              {!mostrarConcorrente || a.pagina.nome.trim().toLowerCase() !== a.concorrente.nome.trim().toLowerCase() ? a.pagina.nome : a.concorrente.dominio}
            </span>
          </div>
        </div>
        {a.titulo && <p className="line-clamp-2 text-sm font-semibold text-pretty">{a.titulo}</p>}
        {a.texto && <p className="line-clamp-3 text-[13px]/[18px] text-ink-2">{a.texto}</p>}
        {a.chamada && <span className="w-fit rounded-[5.2px] bg-muted px-2 py-0.5 text-xs font-medium text-ink-2">{a.chamada}</span>}
        <div className="mt-auto flex flex-col gap-1.5 pt-1">
          <p className="flex items-baseline justify-between gap-2 text-xs">
            <span className={cn("font-medium", a.ativo ? "text-foreground" : "text-muted-foreground")}>
              {a.ativo ? (noAr !== null ? `No ar há ${dias(noAr)}` : "No ar") : `Saiu em ${diaEMes(a.saiuEm?.slice(0, 10) ?? a.fim)}`}
            </span>
            <span className="truncate text-muted-foreground">{a.ativo ? (a.inicio ? `desde ${diaEMes(a.inicio)}` : `vista desde ${diaEMes(a.primeiraVez.slice(0, 10))}`) : noAr !== null ? `ficou ${dias(noAr)}` : null}</span>
          </p>
          {noAr !== null && (
            <span aria-hidden className="h-1 overflow-hidden rounded-full bg-muted">
              <span className={cn("block h-full rounded-full", a.ativo ? "bg-chart-5" : "bg-brand-slate")} style={{ width: `${pct}%` }} />
            </span>
          )}
          {onde && <p className="truncate text-xs text-muted-foreground">{onde}</p>}
        </div>
        <a
          href={linkDaBiblioteca(a)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-0.5 text-xs font-medium text-link underline-offset-4 hover:underline"
        >
          Ver na biblioteca de anúncios
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </div>
    </article>
  )
}

/** Os quatro números de anúncios de um concorrente (ou de todos), na faixa de números do Mercado (a mesma do Google). */
export function IndicadoresDosAnuncios({ i, className }: { i: IndicadoresDeAnuncios; className?: string }) {
  return (
    <FaixaDeNumeros rotulo="Números dos anúncios" className={className}>
      <NumeroDaFaixa rotulo="Anúncios ativos" valor={String(i.ativos)} />
      <NumeroDaFaixa rotulo="Novos em 7 dias" valor={String(i.novos7d)} />
      <NumeroDaFaixa rotulo="No ar há (mediana)" valor={i.medianaNoAr === null ? "—" : dias(Math.round(i.medianaNoAr))} />
      {/* O formato é palavra, não número: Geist 20 em vez do Poppins 28 do KPI (Poppins só no número · PD-086). */}
      <NumeroDaFaixa
        rotulo="Formato que mais usa"
        valor={i.formatoMaisUsado ? <span className="font-sans text-xl/8 font-semibold tracking-[-0.01em]">{rotuloDoFormato(i.formatoMaisUsado)}</span> : "—"}
      />
    </FaixaDeNumeros>
  )
}
