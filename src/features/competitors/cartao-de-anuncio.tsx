import { Card } from "@/components/ui/card"
import { diaEMes, diasDesde, linkDaBiblioteca, ONDE_RODA, rotuloDaPlataforma, rotuloDoFormato, type Anuncio, type IndicadoresDeAnuncios } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// O anúncio de um concorrente (PD-112): o criativo copiado no Storage, a página que anuncia, o texto, desde quando está
// no ar e onde roda, com o link para a biblioteca de origem. Cartão próprio porque o widget de criativo da biblioteca
// (PD-104) é de métrica da conta e não leva o texto do anúncio nem link externo.

const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`

export function CartaoDeAnuncio({ a, mostrarConcorrente = true }: { a: Anuncio; mostrarConcorrente?: boolean }) {
  const desde = a.inicio ?? a.primeiraVez.slice(0, 10)
  const noAr = diasDesde(desde)
  const onde = a.plataformas.map((p) => ONDE_RODA[p] ?? p).join(", ")
  return (
    <Card size="sm" className="h-full gap-0 overflow-hidden p-0" data-slot="anuncio">
      <div className="relative aspect-square w-full bg-muted">
        {a.midia ? (
          <img src={a.midia} alt={a.titulo ? `Criativo: ${a.titulo}` : `Criativo de ${a.pagina.nome}`} loading="lazy" className="size-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <div className="flex size-full items-center justify-center px-6 text-center text-sm text-muted-foreground">{a.formato === "texto" ? "Anúncio de texto" : "Sem imagem coletada"}</div>
        )}
        <span className="absolute top-2 left-2 rounded-sm bg-background/90 px-1.5 py-0.5 text-[11px] font-medium">{rotuloDoFormato(a.formato)}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex min-w-0 flex-col">
          {mostrarConcorrente && <span className="truncate text-sm font-semibold">{a.concorrente.nome}</span>}
          <span className="truncate text-xs text-muted-foreground">
            {a.pagina.nome} · {rotuloDaPlataforma(a.pagina.plataforma)}
          </span>
        </div>
        {a.titulo && <p className="line-clamp-2 text-sm font-medium">{a.titulo}</p>}
        {a.texto && <p className="line-clamp-4 text-sm text-muted-foreground">{a.texto}</p>}
        {a.chamada && <span className="w-fit rounded-sm bg-muted px-2 py-0.5 text-xs font-medium">{a.chamada}</span>}
        <dl className="mt-auto flex flex-col gap-0.5 pt-1 text-xs text-muted-foreground">
          <div className="flex gap-1">
            <dt className="sr-only">Situação</dt>
            <dd className={cn(a.ativo ? "text-foreground" : undefined)}>
              {a.ativo ? (noAr !== null ? `No ar desde ${diaEMes(desde)} · ${dias(noAr)}` : "No ar") : `Saiu em ${diaEMes(a.saiuEm?.slice(0, 10) ?? a.fim)}`}
            </dd>
          </div>
          {onde && (
            <div className="flex gap-1">
              <dt>Onde roda:</dt>
              <dd className="truncate">{onde}</dd>
            </div>
          )}
        </dl>
        <a href={linkDaBiblioteca(a)} target="_blank" rel="noreferrer" className="w-fit text-xs font-medium text-link underline-offset-4 hover:underline">
          Ver na biblioteca de anúncios
        </a>
      </div>
    </Card>
  )
}

/** Os quatro números de anúncios de um concorrente (ou de todos). */
export function IndicadoresDosAnuncios({ i, className }: { i: IndicadoresDeAnuncios; className?: string }) {
  const itens = [
    { rotulo: "Anúncios ativos", valor: String(i.ativos) },
    { rotulo: "Novos em 7 dias", valor: String(i.novos7d) },
    { rotulo: "No ar há (mediana)", valor: i.medianaNoAr === null ? "—" : dias(Math.round(i.medianaNoAr)) },
    { rotulo: "Formato que mais usa", valor: i.formatoMaisUsado ? rotuloDoFormato(i.formatoMaisUsado) : "—", pequeno: true },
  ]
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-3", className)}>
      {itens.map((x) => (
        <div key={x.rotulo} className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">{x.rotulo}</dt>
          <dd className={cn("font-display leading-none font-semibold tabular-nums", x.pequeno ? "text-base" : "text-xl")}>{x.valor}</dd>
        </div>
      ))}
    </dl>
  )
}
