import { Link } from "react-router"

import { Artifact, ArtifactActions, ArtifactContent, ArtifactDescription, ArtifactHeader } from "@/components/ai-elements/artifact"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { Button, buttonVariants } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { type BlocoDaEntrega, type Entrega, type FormatoDePeca } from "@/lib/conta/agentes"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

const PROPORCAO: Record<FormatoDePeca, string> = { "1:1": "aspect-square", "9:16": "aspect-[9/16]", "1,91:1": "aspect-[1.91/1]", "4:5": "aspect-[4/5]" }
/** As composições alternam os três fundos da marca, para a grade não parecer uma peça repetida. */
const FUNDOS = ["bg-brand-ocean text-primary-foreground", "bg-brand-aqua/15 text-brand-ocean", "bg-brand-cloud text-brand-ocean"]

type Peca = NonNullable<Entrega["pecas"]>[number]

/** Composição para produzir: formato, título, apoio e chamada, na proporção real da peça (não é imagem gerada). */
function ComposicaoDePeca({ p, i, marca }: { p: Peca; i: number; marca: string }) {
  const escuro = i % 3 === 0
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <div className={cn("flex flex-col justify-between rounded-xl p-3", PROPORCAO[p.formato], FUNDOS[i % 3])}>
        <span className="text-xs font-medium opacity-70">{marca}</span>
        <div className="flex flex-col gap-1">
          <span className="text-sm leading-tight font-semibold text-balance">{p.titulo}</span>
          <span className="text-xs leading-snug opacity-80">{p.apoio}</span>
          {p.chamada && <span className={cn("mt-1 self-start rounded-full px-2 py-0.5 text-xs font-medium", escuro ? "bg-background text-brand-ocean" : "bg-brand-ocean text-primary-foreground")}>{p.chamada}</span>}
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground tabular-nums">{p.formato}</figcaption>
    </figure>
  )
}

/**
 * Os passos em ordem (`triplewhale-moby-resposta-em-passos`): cada um numa linha própria, com o número num disco de
 * oceano. O número fica porque é ordem (direção visual › 3.2).
 */
function Passos({ itens }: { itens: string[] }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {itens.map((it, i) => (
        <li key={`${i}-${it}`} className="flex items-start gap-3 rounded-lg bg-muted/60 px-3 py-2 text-sm leading-snug">
          <span aria-hidden className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-brand-ocean text-[11px] font-semibold text-white tabular-nums">
            {i + 1}
          </span>
          <span className="max-w-prose min-w-0 pt-px text-pretty">{it}</span>
        </li>
      ))}
    </ol>
  )
}

function Bloco({ b }: { b: BlocoDaEntrega }) {
  if (b.tipo === "texto") return <p className="max-w-prose text-sm leading-relaxed">{b.texto}</p>
  if (b.tipo === "lista" && b.numerada) return <Passos itens={b.itens} />
  if (b.tipo === "lista") {
    const Lista = b.numerada ? "ol" : "ul"
    return (
      <Lista className={cn("flex max-w-prose flex-col gap-1 pl-5 text-sm leading-snug marker:text-muted-foreground", b.numerada ? "list-decimal" : "list-disc")}>
        {b.itens.map((it, i) => (
          <li key={`${i}-${it}`}>{it}</li>
        ))}
      </Lista>
    )
  }
  if (b.tipo === "tabela")
    return (
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-sm">
          <TableHeader>
            <TableRow>
              {b.colunas.map((c) => (
                <TableHead key={c} className="h-8 whitespace-nowrap">
                  {c}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {b.linhas.map((l, i) => (
              <TableRow key={i}>
                {l.map((cel, j) => (
                  <TableCell key={j} className="py-1.5 tabular-nums">
                    {cel}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  return (
    <dl className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
      {b.kpis.map((k) => (
        <div key={k.rotulo} className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted/60 px-3 py-2.5">
          <dt className="truncate text-[13px]/[18px] font-medium text-muted-foreground">{k.rotulo}</dt>
          {/* O número da entrega rola quando aparece (PD-163); o leitor de tela lê o valor final. */}
          <dd>
            <NumeroQueRola valor={k.valor} className={TIPO.kpiCompacto} />
          </dd>
          {k.variacao && <dd className="text-xs text-muted-foreground tabular-nums">{k.variacao}</dd>}
        </div>
      ))}
    </dl>
  )
}

/** Toda conversa fica guardada na barra (PD-090): a entrega não tem "Salvar"; quem quer destacar fixa a conversa. */
export type AcoesDaEntrega = {
  onExportar: () => void
  /** Aberta de um achado (contrato 06.1 · U6): anexar a entrega ao histórico dele, e o caminho de volta. */
  achado?: { id: string; titulo?: string; anexada: boolean; anexando: boolean; onAnexar: () => void }
}

/**
 * A entrega na conversa, sobre o Artifact do AI Elements (PD-058). Abre pela conclusão e pela evidência (PD-016), dizendo
 * o que é dado medido e o que é leitura da IA; depois slides, peças, as seções e os próximos passos. O título é h2 e as
 * seções h3 (a página tem o h1 do agente).
 */
export function Deliverable({ entrega, marca, acoes, fontes = true }: { entrega: Entrega; marca: string; acoes: AcoesDaEntrega; fontes?: boolean }) {
  // O modelo às vezes repete os próximos passos numa seção com o mesmo nome: a lista aparece uma vez só.
  const secaoDePassos = entrega.secoes.some((s) => /^pr[oó]ximos passos$/i.test(s.titulo.trim()))
  return (
    <Artifact className="@container rounded-xl border-0 shadow-e1">
      <ArtifactHeader className="flex-wrap gap-2 bg-muted/40">
        <div className="flex min-w-0 flex-col">
          <h2 className={cn(TIPO.secao, "text-foreground")}>{entrega.titulo}</h2>
          <ArtifactDescription className="text-xs">Interpretação e hipótese por IA</ArtifactDescription>
        </div>
        <ArtifactActions className="flex-wrap gap-1.5">
          <Button size="sm" variant="outline" onClick={acoes.onExportar}>
            Exportar texto
          </Button>
          {acoes.achado &&
            (acoes.achado.anexada ? (
              <Link to={`/intelligence/${acoes.achado.id}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                Ver no achado
              </Link>
            ) : (
              <Button size="sm" variant="outline" onClick={acoes.achado.onAnexar} disabled={acoes.achado.anexando}>
                Anexar ao achado
              </Button>
            ))}
        </ArtifactActions>
      </ArtifactHeader>
      <ArtifactContent className="flex flex-col gap-5">
        <div className="flex max-w-prose flex-col gap-2">
          {entrega.resumo && <p className="text-[15px]/6 font-medium text-pretty">{entrega.resumo}</p>}
          {entrega.nota && <p className="rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">{entrega.nota}</p>}
          <div className="flex flex-col gap-1.5">
            <EvidenceLine layer="dado" compact strong>
              {entrega.evidencia.dado}
            </EvidenceLine>
            {entrega.evidencia.interpretacao && (
              <EvidenceLine layer="interpretacao" compact>
                {entrega.evidencia.interpretacao}
              </EvidenceLine>
            )}
            {entrega.evidencia.hipotese && (
              <EvidenceLine layer="hipotese" compact>
                {entrega.evidencia.hipotese}
              </EvidenceLine>
            )}
            {entrega.evidencia.recomendacao && (
              <EvidenceLine layer="recomendacao" compact>
                {entrega.evidencia.recomendacao}
              </EvidenceLine>
            )}
          </div>
        </div>

        {entrega.ajuste && <p className="self-start rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">Ajuste pedido: {entrega.ajuste}</p>}

        {entrega.slides && entrega.slides.length > 0 && (
          <ol className="grid grid-cols-1 gap-3 @xl:grid-cols-2" aria-label="Slides">
            {entrega.slides.map((s, i) => (
              <li key={`${i}-${s.titulo}`} className="flex min-h-40 min-w-0 flex-col gap-2 rounded-lg border bg-background p-4">
                <span className="text-xs text-muted-foreground tabular-nums">Slide {i + 1}</span>
                <h3 className="text-sm leading-tight font-semibold">{s.titulo}</h3>
                <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-snug text-foreground/80 marker:text-muted-foreground">
                  {s.topicos.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {s.fala && <span className="mt-auto text-xs text-muted-foreground">Fala: {s.fala}</span>}
              </li>
            ))}
          </ol>
        )}

        {entrega.pecas && entrega.pecas.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 items-end gap-3 @xl:grid-cols-4">
              {entrega.pecas.map((p, i) => (
                <ComposicaoDePeca key={`${i}-${p.titulo}`} p={p} i={i} marca={marca} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Composições para produzir: título, apoio, chamada e formato.</p>
          </div>
        )}

        {entrega.secoes.map((s) => (
          <section key={s.titulo} className="flex min-w-0 flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">{s.titulo}</h3>
            {s.blocos.map((b, i) => (
              <Bloco key={i} b={b} />
            ))}
          </section>
        ))}

        {entrega.proximosPassos.length > 0 && !secaoDePassos && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">Próximos passos</h3>
            <Passos itens={entrega.proximosPassos} />
          </section>
        )}
        {fontes && <p className="text-xs text-muted-foreground">Fontes: {entrega.fontes}</p>}
      </ArtifactContent>
    </Artifact>
  )
}
