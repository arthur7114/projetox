import { LayoutGrid, List, X } from "lucide-react"
import { useMemo } from "react"

import { rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Criativo, WidgetDo } from "@shared/widgets/esquema"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CartaoDoCriativo } from "@/components/widgets/cartoes"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { Tabela } from "@/components/widgets/tabela"
import type { AnuncioComCriativo } from "@/lib/conta/dados"
import { metricas, valorDe, type IdDaMetrica } from "@/lib/conta/metricas"
import type { Vocabulario } from "@/lib/conta/tipos"
import { usePersistentState } from "@/lib/persist"
import { diasNoAr, linkDoCriativo, porDia } from "@/features/performance/criativos/textos"

// Anúncios e criativos da campanha (contrato 02.3 · PD-152 a PD-154): a prévia (miniatura), o selo, duas visões
// trocadas por ícone (cartões, a sintética; lista, a analítica, para comparar) e o filtro pelo conjunto aberto na tabela
// de cima. Cartão e linha levam ao detalhe do criativo (`?criativo=<id>`). Cartão e tabela são os da biblioteca de
// widgets (PD-104): `CartaoDoCriativo` e `Tabela` com miniatura.

export type Visao = "cartoes" | "lista"

const UNIDADE: Record<string, "brl" | "int" | "pct" | "x"> = { brl: "brl", int: "int", pct: "pct", x: "x", dec: "int" }

export function CriativosDaCampanha({
  campanha,
  anuncios,
  erro,
  tentar,
  filtro,
  limparFiltro,
  vocabulario,
  moeda,
  periodo,
  vazio,
}: {
  campanha: string
  anuncios: AnuncioComCriativo[] | null
  erro: string | null
  tentar: () => void
  /** Os conjuntos abertos na tabela de cima: só os criativos deles aparecem. */
  filtro: { id: string; nome: string }[]
  limparFiltro: () => void
  vocabulario: Vocabulario
  moeda: string
  periodo: { de: string; ate: string }
  /** O texto do vazio ("Nenhum anúncio com investimento nos últimos 7 dias."). */
  vazio: string
}) {
  const [visao, setVisao] = usePersistentState<Visao>("criativos:visao", "cartoes", "pessoa")
  const defs = metricas(vocabulario)
  const ids = useMemo(() => new Set(filtro.map((f) => f.id)), [filtro])
  const lista = useMemo(() => (anuncios ?? []).filter((a) => !ids.size || (a.conjunto !== null && ids.has(a.conjunto))), [anuncios, ids])
  const cx = { ...CONTEXTO_PADRAO, moeda }
  const total = anuncios?.length ?? 0

  const numerosDoCartao: IdDaMetrica[] = vocabulario === "venda" ? ["spend", "leads", "cpl", "roas"] : ["spend", "leads", "cpl", "ctr"]
  const cartoes: Criativo[] = lista.map((a) => {
    const dias = diasNoAr(a, periodo)
    return {
      id: a.id,
      nome: a.nome,
      miniatura: a.miniatura ?? null,
      ...(a.formato ? { formato: a.formato } : {}),
      detalhe: a.inicio ? `No ar desde ${rotuloDaCategoria(a.inicio)}${dias ? ` · ${porDia(a.atual.investimento, dias, moeda)} por dia` : ""}` : undefined,
      ...(a.selo ? { selo: { tom: a.selo.tom, texto: a.selo.texto } } : {}),
      metricas: numerosDoCartao.map((id) => ({ rotulo: defs[id].rotulo, valor: valorDe(id, a.atual), unidade: UNIDADE[defs[id].unidade] })),
      ...(a.ultimos7?.length ? { sparkline: a.ultimos7.map((d) => d.resultado) } : {}),
      link: linkDoCriativo(campanha, a.id),
    }
  })

  const colunas: IdDaMetrica[] = vocabulario === "venda" ? ["spend", "leads", "cpl", "roas", "ctr"] : ["spend", "leads", "cpl", "ctr"]
  const tabela: WidgetDo<"tabela"> = {
    tipo: "tabela",
    titulo: "Anúncios e criativos, para comparar",
    dados: {
      colunas: [
        { id: "nome", rotulo: "Criativo", unidade: "texto" },
        { id: "selo", rotulo: "Avaliação", unidade: "texto" },
        ...colunas.map((id) => ({ id, rotulo: defs[id].rotulo, unidade: UNIDADE[defs[id].unidade] })),
        { id: "inv_dia", rotulo: "Investimento por dia", unidade: "brl" as const },
        ...(vocabulario === "venda" ? [] : [{ id: "res_dia", rotulo: `${defs.leads.rotulo} por dia`, unidade: "num" as const }]),
      ],
      linhas: lista.map((a) => {
        const dias = diasNoAr(a, periodo)
        return {
          id: a.id,
          miniatura: a.miniatura ?? null,
          link: linkDoCriativo(campanha, a.id),
          celulas: {
            nome: a.nome.slice(0, 300),
            selo: a.selo?.texto ?? "—",
            ...Object.fromEntries(colunas.map((id) => [id, valorDe(id, a.atual)])),
            inv_dia: dias ? Math.round((a.atual.investimento / dias) * 100) / 100 : null,
            ...(vocabulario === "venda" ? {} : { res_dia: dias ? Math.round((a.atual.resultado / dias) * 10) / 10 : null }),
          },
        }
      }),
    },
  }

  const meta = !anuncios || !total ? null : total < 20 ? `${total} com investimento, do maior ao menor` : "os 20 de maior investimento"
  return (
    <Card role="region" aria-labelledby="anuncios" className="min-w-0 gap-3">
      <CardHeader className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <CardTitle id="anuncios" className="font-heading text-base font-semibold tracking-tight">
            Anúncios e criativos
          </CardTitle>
          {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
        </div>
        {!!total && (
          <ButtonGroup aria-label="Visão dos criativos">
            {(
              [
                ["cartoes", "Cartões", LayoutGrid],
                ["lista", "Lista", List],
              ] as const
            ).map(([id, rotulo, Icone]) => (
              <Tooltip key={id}>
                <TooltipTrigger render={<Button variant={visao === id ? "secondary" : "outline"} size="icon-sm" aria-pressed={visao === id} aria-label={rotulo} onClick={() => setVisao(id)} />}>
                  <Icone />
                </TooltipTrigger>
                <TooltipContent>{rotulo}</TooltipContent>
              </Tooltip>
            ))}
          </ButtonGroup>
        )}
      </CardHeader>
      <CardContent className="@container flex flex-col gap-3">
        {filtro.length > 0 && (
          <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="text-muted-foreground">
              Só os criativos de {filtro.map((f) => f.nome).join(" e ")}: {lista.length} de {total}.
            </span>
            <Button variant="ghost" size="xs" onClick={limparFiltro}>
              <X data-icon="inline-start" />
              Mostrar todos
            </Button>
          </p>
        )}
        {!anuncios ? (
          erro ? <FalhaDeLeitura oque="os anúncios" erro={erro} tentar={tentar} /> : <Skeleton className="h-32 w-full" />
        ) : !total ? (
          <p className="text-sm text-muted-foreground">{vazio}</p>
        ) : !lista.length ? (
          <p className="text-sm text-muted-foreground">{total < 20 ? "Nenhum anúncio deste conjunto teve investimento no período." : "Nenhum dos 20 anúncios de maior investimento é deste conjunto."}</p>
        ) : visao === "lista" ? (
          <Tabela w={tabela} cx={cx} />
        ) : (
          <ul aria-label="Criativos em cartões" className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-4">
            {cartoes.map((c) => (
              <li key={c.id} className="flex">
                <CartaoDoCriativo c={c} cx={cx} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
