import { ChartScatter, LayoutGrid, List, X } from "lucide-react"
import { useMemo } from "react"

import { formatar, rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Criativo as CartaoDeCriativo, WidgetDo } from "@shared/widgets/esquema"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CartaoDoCriativo } from "@/components/widgets/cartoes"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { Dispersao } from "@/components/widgets/graficos"
import { Tabela } from "@/components/widgets/tabela"
import { GraficosDosCriativos } from "@/features/performance/criativos/graficos-dos-criativos"
import { LeituraDosCriativos } from "@/features/performance/criativos/leitura-dos-criativos"
import { linkDoCriativo, useCriativos, type Criativo, type CriativosDaCampanha } from "@/lib/conta/criativos"
import { usePersistentState } from "@/lib/persist"

// Anúncios e criativos da campanha (contrato 02.3 · PD-152 a PD-156 · requisitos do William de 20/10 › Dashboards de
// Criativos): três visões trocadas por ícone (cartões com a prévia, lista para comparar e matriz de dispersão), a
// avaliação (acima, na média, abaixo, sem avaliação) como tag nos cartões e na lista e como cor na matriz, o aviso de
// saturação, o filtro pelo conjunto aberto na tabela de cima, os gráficos por criativo e por idade e gênero e a leitura
// por interesse e intenção. Cartão, linha e ponto levam ao detalhe do criativo (`?criativo=<id>`). As peças são as da
// biblioteca de widgets (PD-104).

export type Visao = "cartoes" | "lista" | "matriz"
type Eixos = "ctr_inv" | "ctr_res" | "res_inv"

const VISOES = [
  ["cartoes", "Cartões", LayoutGrid],
  ["lista", "Lista", List],
  ["matriz", "Matriz", ChartScatter],
] as const

const TEXTO_DO_TOM = { bom: "Acima da média", atencao: "Na média", ruim: "Abaixo da média", neutro: "Sem avaliação" } as const

/** Na lista, as quantidades de vídeo saem (ficam os percentuais do alcance): a tabela tem até 14 colunas. */
const FORA_DA_LISTA = new Set(["vv25", "vv50", "vv75", "vv100"])

export function CriativosDaCampanha({
  empresa,
  campanha,
  nomeDaCampanha,
  filtro,
  limparFiltro,
  moeda,
  periodo,
}: {
  empresa: string
  campanha: string
  nomeDaCampanha: string
  /** Os conjuntos abertos na tabela de cima: só os criativos deles aparecem. */
  filtro: { id: string; nome: string }[]
  limparFiltro: () => void
  moeda: string
  periodo: { de: string; ate: string; rotulo: string }
}) {
  const lido = useCriativos(empresa, periodo.de, periodo.ate, campanha)
  const [visao, setVisao] = usePersistentState<Visao>("criativos:visao", "cartoes", "pessoa")
  const ids = useMemo(() => new Set(filtro.map((f) => f.id)), [filtro])
  const dados = lido.dados
  const lista = useMemo(() => (dados?.criativos ?? []).filter((a) => !ids.size || (a.conjunto !== null && ids.has(a.conjunto))), [dados, ids])
  const cx = { ...CONTEXTO_PADRAO, moeda }
  const total = dados?.criativos.length ?? 0

  const meta = !dados || !total ? null : `${total} com investimento, do maior ao menor · resultado: ${dados.resultado.rotulo.toLowerCase()}`
  return (
    <>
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
              {VISOES.map(([id, rotulo, Icone]) => (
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
          {!dados ? (
            lido.erro ? <FalhaDeLeitura oque="os criativos" erro={lido.erro} tentar={lido.recarregar} /> : <Skeleton className="h-40 w-full" />
          ) : !total ? (
            <p className="text-sm text-muted-foreground">Nenhum anúncio com investimento neste período.</p>
          ) : !lista.length ? (
            <p className="text-sm text-muted-foreground">Nenhum anúncio deste conjunto teve investimento no período.</p>
          ) : visao === "lista" ? (
            <Tabela w={tabelaDe(lista, campanha)} cx={cx} />
          ) : visao === "matriz" ? (
            <Matriz lista={lista} dados={dados} moeda={moeda} />
          ) : (
            <ul aria-label="Criativos em cartões" className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-4">
              {lista.map((a) => (
                <li key={a.id} className="flex">
                  <CartaoDoCriativo c={cartaoDe(a, campanha, moeda)} cx={cx} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      {dados && lista.length > 0 && (
        <>
          <GraficosDosCriativos empresa={empresa} campanha={campanha} lista={lista} resultado={dados.resultado} periodo={periodo} moeda={moeda} />
          <LeituraDosCriativos empresa={empresa} campanha={campanha} nomeDaCampanha={nomeDaCampanha} dados={dados} periodo={periodo} />
        </>
      )}
    </>
  )
}

const unidade = (u: Criativo["numeros"][number]["unidade"]) => u

function cartaoDe(a: Criativo, campanha: string, moeda: string): CartaoDeCriativo {
  const porDia = a.numeros.find((x) => x.id === "inv_dia")?.valor ?? null
  return {
    id: a.id,
    nome: a.nome,
    miniatura: a.miniatura,
    ...(a.formato ? { formato: a.formato } : {}),
    detalhe: a.inicio ? `No ar desde ${rotuloDaCategoria(a.inicio)}${porDia !== null ? ` · ${formatar("brl", porDia, moeda)} por dia` : ""}` : undefined,
    ...(a.avaliacao ? { selo: { tom: a.avaliacao.tom, texto: a.avaliacao.texto } } : {}),
    ...(a.saturacao ? { alerta: { tom: "ruim" as const, texto: a.saturacao.texto } } : {}),
    metricas: a.destaques
      .map((id) => a.numeros.find((x) => x.id === id))
      .filter((x): x is Criativo["numeros"][number] => !!x)
      .map((x) => ({ rotulo: x.rotulo, valor: x.valor, unidade: unidade(x.unidade) })),
    ...(a.ultimos7.length ? { sparkline: a.ultimos7.map((d) => d.resultado) } : {}),
    link: linkDoCriativo(campanha, a.id),
  }
}

function tabelaDe(lista: Criativo[], campanha: string): WidgetDo<"tabela"> {
  const colunas = (lista[0]?.numeros ?? []).filter((x) => !FORA_DA_LISTA.has(x.id))
  return {
    tipo: "tabela",
    titulo: "Anúncios e criativos, para comparar",
    dados: {
      colunas: (
        [
          { id: "nome", rotulo: "Criativo", unidade: "texto" },
          { id: "avaliacao", rotulo: "Avaliação", unidade: "selo" },
          { id: "saturacao", rotulo: "Saturação", unidade: "selo" },
          ...colunas.map((x) => ({ id: x.id, rotulo: x.rotulo.slice(0, 40), unidade: unidade(x.unidade) })),
        ] as WidgetDo<"tabela">["dados"]["colunas"]
      ).slice(0, 14),
      linhas: lista.map((a) => ({
        id: a.id,
        miniatura: a.miniatura,
        ...(a.formato ? { formato: a.formato } : {}),
        link: linkDoCriativo(campanha, a.id),
        celulas: {
          nome: a.nome.slice(0, 300),
          avaliacao: a.avaliacao ? `${a.avaliacao.tom}:${a.avaliacao.texto}` : null,
          saturacao: a.saturacao ? `ruim:${a.saturacao.texto}` : null,
          ...Object.fromEntries(a.numeros.map((x) => [x.id, x.valor])),
        },
      })),
    },
  }
}

const EIXOS: Record<Eixos, { rotulo: string; x: "investimento" | "resultado"; y: "ctr" | "resultado" }> = {
  ctr_inv: { rotulo: "CTR × Investimento", x: "investimento", y: "ctr" },
  ctr_res: { rotulo: "CTR × Resultado", x: "resultado", y: "ctr" },
  res_inv: { rotulo: "Resultado × Investimento", x: "investimento", y: "resultado" },
}

/** A matriz (dispersão) com os três pares de eixos do William; a cor é a avaliação. */
function Matriz({ lista, dados, moeda }: { lista: Criativo[]; dados: CriativosDaCampanha; moeda: string }) {
  const [eixos, setEixos] = usePersistentState<Eixos>("criativos:matriz", "ctr_inv", "pessoa")
  const e = EIXOS[eixos] ?? EIXOS.ctr_inv
  const rotulo = (k: "investimento" | "resultado" | "ctr") => (k === "investimento" ? "Investimento" : k === "ctr" ? "CTR" : dados.resultado.rotulo)
  const un = (k: "investimento" | "resultado" | "ctr") => (k === "investimento" ? "brl" : k === "ctr" ? "pct" : "int") as "brl" | "pct" | "int"
  const pontos = lista
    // Cada ponto com a miniatura do criativo (PD-160): sem ela, o círculo neutro com o formato.
    .map((a) => ({ rotulo: a.nome.slice(0, 200), x: a.eixos[e.x], y: a.eixos[e.y], tom: a.avaliacao?.tom ?? ("neutro" as const), miniatura: a.miniatura, ...(a.formato ? { formato: a.formato } : {}) }))
    .filter((p): p is typeof p & { x: number; y: number } => typeof p.x === "number" && typeof p.y === "number")
    .slice(0, 60)
  const w: WidgetDo<"dispersao"> = {
    tipo: "dispersao",
    titulo: `${e.rotulo} dos criativos`,
    dados: { eixoX: { rotulo: rotulo(e.x), unidade: un(e.x) }, eixoY: { rotulo: rotulo(e.y), unidade: un(e.y) }, pontos, legenda: TEXTO_DO_TOM },
  } as WidgetDo<"dispersao">
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground" id="eixos-da-matriz">
          Eixos
        </span>
        <Select value={eixos} onValueChange={(v) => v && setEixos(v as Eixos)}>
          <SelectTrigger size="sm" aria-labelledby="eixos-da-matriz" className="w-56">
            <SelectValue>{e.rotulo}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(EIXOS) as Eixos[]).map((k) => (
              <SelectItem key={k} value={k}>
                {EIXOS[k].rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {pontos.length ? (
        <Dispersao w={w} cx={{ ...CONTEXTO_PADRAO, moeda }} />
      ) : (
        <p className="text-sm text-muted-foreground">Nenhum criativo com {rotulo(e.y)} e {rotulo(e.x)} no período.</p>
      )}
      <p className="sr-only">Os criativos na matriz: {pontos.map((p) => `${p.rotulo}, ${TEXTO_DO_TOM[p.tom]}`).join("; ")}.</p>
    </div>
  )
}
