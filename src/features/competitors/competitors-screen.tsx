import { useState } from "react"

import { ExplorerControl } from "@/components/domain/explorer-controls"
import { Panel } from "@/components/domain/panel"
import { FaixaBeta } from "@/components/domain/soon-area"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { alertas, anuncios, CONCORRENTES, FORMATOS, indicadoresDe, MARCAS, PLATAFORMAS, TEMAS, usoDoTema, VOCE, type Anuncio, type Marca } from "@/mocks/beta/concorrentes"

const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`
const CONTEXTO = "Beta, dados de exemplo"

// 17 Análise competitiva em Beta (PD-065 · PD-087, exceção): a área mostra como vai ser, com dados de exemplo
// (`mocks/beta/concorrentes.ts`) e a faixa no topo dizendo isso. Marca fictícia ("Sua marca") e concorrentes "Marca
// A/B/C": nada da empresa aberta. Os anúncios dos concorrentes, as mensagens e ofertas, a comparação com a sua marca e
// os alertas, que levam ao Perguntar à IA.
export function CompetitorsScreen() {
  const { pinContext, setOpen } = useAskContext()
  useAskScreenContext("Análise competitiva", [CONTEXTO, `${CONCORRENTES.length} concorrentes de exemplo`, ...alertas.map((a) => a.texto)])

  const perguntar = (texto: string) => {
    pinContext({ scope: "Análise competitiva", details: [CONTEXTO, texto] })
    setOpen(true)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Análise competitiva</h1>
        <p className="text-sm text-muted-foreground">
          {VOCE} e {CONCORRENTES.length} concorrentes · Meta Ads e Google Ads
        </p>
      </header>
      <FaixaBeta />

      <section aria-labelledby="por-concorrente" className="flex flex-col gap-3">
        <h2 id="por-concorrente" className="font-heading text-base font-semibold tracking-tight">
          Por concorrente
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {CONCORRENTES.map((m) => {
            const i = indicadoresDe(m)
            return (
              <li key={m}>
                <Card size="sm" className="h-full">
                  <CardContent className="flex flex-col gap-3">
                    <h3 className="font-heading text-sm font-semibold tracking-tight">{m}</h3>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                      <Indicador rotulo="Anúncios ativos" valor={String(i.ativos)} />
                      <Indicador rotulo="Novos em 7 dias" valor={String(i.novos)} />
                      <Indicador rotulo="No ar há (mediana)" valor={dias(i.medianaNoAr)} />
                      <Indicador rotulo="Formato que mais usa" valor={i.formatoMaisUsado ?? "—"} pequeno />
                    </dl>
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      </section>

      <Biblioteca />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Mensagens e ofertas" titleId="ofertas" meta="anúncios que usam cada tema">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tema</TableHead>
                {MARCAS.map((m) => (
                  <TableHead key={m} className={cn("text-right", m === VOCE && "text-foreground")}>
                    {m}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {TEMAS.map((t) => (
                <TableRow key={t}>
                  <TableCell>{t}</TableCell>
                  {MARCAS.map((m) => {
                    const n = usoDoTema(t, m)
                    return (
                      <TableCell key={m} className={cn("text-right tabular-nums", !n && "text-muted-foreground", m === VOCE && "font-medium")}>
                        {n || "—"}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>

        <Panel title="Você e os concorrentes" titleId="comparacao">
          <Comparacao />
        </Panel>
      </div>

      <Panel title="Alertas" titleId="alertas">
        <ul className="divide-y divide-border/70">
          {alertas.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
              <span className="flex min-w-0 flex-col">
                <span>{a.texto}</span>
                <span className="text-xs text-muted-foreground">{a.quando}</span>
              </span>
              <Button variant="outline" size="xs" onClick={() => perguntar(a.texto)}>
                Perguntar à IA
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

function Indicador({ rotulo, valor, pequeno }: { rotulo: string; valor: string; pequeno?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className={cn("font-display leading-none font-semibold tabular-nums", pequeno ? "text-base" : "text-xl")}>{valor}</dd>
    </div>
  )
}

const TODOS = "todos"

/** Biblioteca de anúncios: os anúncios no ar, em cartões, com filtro por marca, plataforma e formato. */
function Biblioteca() {
  const [marca, setMarca] = useState<string>(TODOS)
  const [plataforma, setPlataforma] = useState<string>(TODOS)
  const [formato, setFormato] = useState<string>(TODOS)
  const lista = anuncios
    .filter((a) => (marca === TODOS ? a.marca !== VOCE : a.marca === marca) && (plataforma === TODOS || a.plataforma === plataforma) && (formato === TODOS || a.formato === formato))
    .sort((a, b) => a.diasNoAr - b.diasNoAr)

  return (
    <section aria-labelledby="biblioteca" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="biblioteca" className="font-heading text-base font-semibold tracking-tight">
          Biblioteca de anúncios
        </h2>
        <div className="flex flex-wrap items-center gap-1">
          <ExplorerControl label="Marca" value={marca === TODOS ? "Concorrentes" : marca}>
            <DropdownMenuRadioGroup value={marca} onValueChange={(v) => setMarca(String(v))}>
              <DropdownMenuRadioItem value={TODOS}>Todos os concorrentes</DropdownMenuRadioItem>
              {[...CONCORRENTES, VOCE].map((m) => (
                <DropdownMenuRadioItem key={m} value={m}>
                  {m}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ExplorerControl>
          <ExplorerControl label="Plataforma" value={plataforma === TODOS ? "Todas" : plataforma}>
            <DropdownMenuRadioGroup value={plataforma} onValueChange={(v) => setPlataforma(String(v))}>
              <DropdownMenuRadioItem value={TODOS}>Todas</DropdownMenuRadioItem>
              {PLATAFORMAS.map((p) => (
                <DropdownMenuRadioItem key={p} value={p}>
                  {p}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ExplorerControl>
          <ExplorerControl label="Formato" value={formato === TODOS ? "Todos" : formato}>
            <DropdownMenuRadioGroup value={formato} onValueChange={(v) => setFormato(String(v))}>
              <DropdownMenuRadioItem value={TODOS}>Todos</DropdownMenuRadioItem>
              {FORMATOS.map((f) => (
                <DropdownMenuRadioItem key={f} value={f}>
                  {f}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ExplorerControl>
        </div>
      </div>
      {lista.length === 0 ? (
        <div className="flex flex-col items-start gap-2 text-sm">
          <span>Nenhum anúncio com esse filtro.</span>
          <Button variant="outline" size="xs" onClick={() => { setMarca(TODOS); setPlataforma(TODOS); setFormato(TODOS) }}>
            Limpar filtros
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((a) => (
            <li key={a.id}>
              <CartaoDoAnuncio anuncio={a} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CartaoDoAnuncio({ anuncio: a }: { anuncio: Anuncio }) {
  return (
    <Card size="sm" className="h-full gap-0 py-0">
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{a.marca}</span> · {a.plataforma} · {a.formato}
        </p>
        <h3 className="font-heading text-base leading-snug font-semibold tracking-tight">{a.titulo}</h3>
        <p className="text-sm text-muted-foreground">{a.texto}</p>
        {a.oferta && (
          <p className="text-sm">
            <span className="text-muted-foreground">Oferta:</span> {a.oferta}
          </p>
        )}
        <p className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
          <span>
            No ar há {dias(a.diasNoAr)}
            {a.diasNoAr <= 7 && <span className="font-medium text-foreground"> · novo</span>}
          </span>
          <span>Botão: {a.chamada}</span>
        </p>
      </div>
    </Card>
  )
}

/** Volume, mix de formatos, plataforma, oferta e longevidade: a sua marca ao lado de cada concorrente. */
function Comparacao() {
  const ind = Object.fromEntries(MARCAS.map((m) => [m, indicadoresDe(m)])) as Record<Marca, ReturnType<typeof indicadoresDe>>
  const pct = (n: number, de: number) => (de ? `${Math.round((100 * n) / de)}%` : "—")
  const linhas: { rotulo: string; valor: (m: Marca) => string }[] = [
    { rotulo: "Anúncios ativos", valor: (m) => String(ind[m].ativos) },
    { rotulo: "Novos em 7 dias", valor: (m) => String(ind[m].novos) },
    { rotulo: "No ar há (mediana)", valor: (m) => dias(ind[m].medianaNoAr) },
    ...FORMATOS.map((f) => ({ rotulo: `Em ${f.toLowerCase()}`, valor: (m: Marca) => pct(ind[m].porFormato.find((x) => x.formato === f)?.n ?? 0, ind[m].ativos) })),
    { rotulo: "Na Meta Ads", valor: (m) => pct(ind[m].porPlataforma.find((x) => x.plataforma === "Meta Ads")?.n ?? 0, ind[m].ativos) },
    { rotulo: "Com oferta", valor: (m) => pct(ind[m].comOferta, ind[m].ativos) },
  ]
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            <span className="sr-only">Indicador</span>
          </TableHead>
          {MARCAS.map((m) => (
            <TableHead key={m} className={cn("text-right", m === VOCE && "text-foreground")}>
              {m}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map((l) => (
          <TableRow key={l.rotulo}>
            <TableCell>{l.rotulo}</TableCell>
            {MARCAS.map((m) => (
              <TableCell key={m} className={cn("text-right tabular-nums", m === VOCE && "font-medium")}>
                {l.valor(m)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
