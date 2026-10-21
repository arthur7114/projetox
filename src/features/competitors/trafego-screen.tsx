import { Check } from "lucide-react"
import { Fragment, useMemo, useRef, useState, type ReactNode } from "react"
import { Link, useSearchParams } from "react-router"

import { ExplorerControl, ExplorerSubNav } from "@/components/domain/explorer-controls"
import { SortHeader, type SortState } from "@/components/domain/data-table"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CorpoDoWidget, WidgetCartao } from "@/components/widgets/widget"
import { CabecalhoDoMercado, Dificuldade, EstadoDaConsulta, FaixaDeBusca, FaixaDeNumeros, Intencoes, Lacuna, NumeroDaFaixa } from "@/features/competitors/componentes"
import { widgetDeFaixas, widgetMensal } from "@/features/competitors/widgets"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  adicionarConcorrentes,
  caminhoDaUrl,
  compacto,
  cpcEmTexto,
  dominioDe,
  numero,
  reais,
  salvarPalavras,
  textoDaFalha,
  useMercado,
  usePaginasDoDominio,
  usePalavrasDoDominio,
  useSitesSemelhantes,
  useVisaoDoDominio,
  type Intencao,
  type PalavraDoDominio,
  type VisaoDoDominio,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Tráfego (PD-113): a visão de SEO de qualquer domínio, como o Tráfego do Ubersuggest. Visão geral (números,
// histórico, faixas de posição, principais páginas e palavras), Palavras-chave (as que trazem visita, com filtros),
// Páginas mais visitadas (com as palavras de cada uma) e Sites semelhantes. O domínio padrão é o do projeto; o estado
// fica no endereço (?dominio=, ?aba=). Dado da DataForSEO, Google Brasil; nunca exemplo.

export function TrafegoScreen() {
  return empresaAberta ? <Trafego empresa={empresaAberta} /> : null
}

type Aba = "visao" | "palavras" | "paginas" | "semelhantes"
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "visao", rotulo: "Visão geral" },
  { id: "palavras", rotulo: "Palavras-chave" },
  { id: "paginas", rotulo: "Páginas mais visitadas" },
  { id: "semelhantes", rotulo: "Sites semelhantes" },
]

type Mudar = (m: Record<string, string | null>) => void
type Avisos = { avisar: (t: string) => void; falhar: (t: string) => void }

function Trafego({ empresa }: { empresa: EmpresaReal }) {
  const [params, setParams] = useSearchParams()
  const mercado = useMercado(empresa.id)
  const dominioDaUrl = dominioDe(params.get("dominio") ?? "")
  const dominio = dominioDaUrl ?? mercado.dados?.projeto?.dominio ?? null
  const aba: Aba = ABAS.find((a) => a.id === params.get("aba"))?.id ?? "visao"
  const { aviso, falha, avisos } = useAvisos()

  const mudar: Mudar = (m) =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      for (const [k, v] of Object.entries(m)) {
        if (v) n.set(k, v)
        else n.delete(k)
      }
      return n
    })

  const esperandoProjeto = !dominioDaUrl && mercado.carregando

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="relative">
        <CabecalhoDoMercado titulo="Tráfego" detalhe={dominio ? `para ${dominio}` : undefined} />
        <StatusNote message={aviso} />
      </div>

      <FaixaDeBusca
        key={dominio ?? ""}
        rotulo="Domínio"
        inicial={dominio ?? ""}
        placeholder="exemplo.com.br"
        validar={dominioDe}
        invalido="Use um domínio, como exemplo.com.br."
        onBuscar={(v) => mudar({ dominio: v })}
      />

      {falha && (
        <p role="alert" className="text-sm text-bad">
          {falha}
        </p>
      )}

      {esperandoProjeto ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : !dominio ? (
        <>
          <Contexto escopo="Tráfego" detalhes={["Nenhum domínio buscado ainda"]} />
          {mercado.erro ? (
            <EstadoDaConsulta erro={mercado.erro} tentar={mercado.recarregar} />
          ) : (
            <Lacuna
              titulo="Busque um domínio"
              acao={
                <Link to="/competitors" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                  Cadastrar o site da empresa
                </Link>
              }
            >
              Tráfego orgânico e pago, palavras-chave, autoridade, backlinks, páginas mais visitadas e sites semelhantes de qualquer site no Google Brasil.
              Com o site da empresa cadastrado em Concorrentes, ele abre aqui sozinho.
            </Lacuna>
          )}
        </>
      ) : (
        <>
          <ExplorerSubNav label="Tráfego">
            {ABAS.map((a) => (
              <button key={a.id} type="button" onClick={() => mudar({ aba: a.id === "visao" ? null : a.id })} aria-pressed={aba === a.id} className={aba === a.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
                {a.rotulo}
              </button>
            ))}
          </ExplorerSubNav>

          {aba === "visao" && <VisaoGeral empresa={empresa} dominio={dominio} mudar={mudar} />}
          {aba === "palavras" && <PalavrasDoDominioAba empresa={empresa} dominio={dominio} avisos={avisos} />}
          {aba === "paginas" && <PaginasMaisVisitadas empresa={empresa} dominio={dominio} />}
          {aba === "semelhantes" && (
            <SitesSemelhantes
              empresa={empresa}
              dominio={dominio}
              concorrentes={mercado.dados?.concorrentes.map((c) => c.dominio) ?? []}
              proprio={mercado.dados?.projeto?.dominio ?? null}
              recarregarMercado={mercado.recarregar}
              mudar={mudar}
              avisos={avisos}
            />
          )}
        </>
      )}
    </div>
  )
}

// ─── Visão geral ─────────────────────────────────────────────────────────────────────────────────────────────

type Serie = "organico" | "autoridade" | "backlinks"

function VisaoGeral({ empresa, dominio, mudar }: { empresa: EmpresaReal; dominio: string; mudar: Mudar }) {
  const { dados, erro, recarregar } = useVisaoDoDominio(empresa.id, dominio)
  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados) return <EsqueletoDaVisao />
  return <VisaoCarregada v={dados} mudar={mudar} />
}

function VisaoCarregada({ v, mudar }: { v: VisaoDoDominio; mudar: Mudar }) {
  const [serie, setSerie] = useState<Serie>("organico")
  const widgets: Record<Serie, ReturnType<typeof widgetMensal>> = {
    organico: widgetMensal("Tráfego orgânico mensal", "Visitas orgânicas", v.historico.map((h) => ({ mes: h.mes, valor: h.organico })), "int", `${numero(v.trafegoOrganico)} visitas orgânicas por mês`),
    autoridade: widgetMensal("Autoridade do domínio", "Autoridade", v.historicoBacklinks.map((h) => ({ mes: h.mes, valor: h.autoridade })), "int", "De 0 a 100, pela força dos backlinks"),
    backlinks: widgetMensal("Backlinks", "Backlinks", v.historicoBacklinks.map((h) => ({ mes: h.mes, valor: h.backlinks })), "int", `${numero(v.backlinks)} backlinks hoje`),
  }
  const w = widgets[serie]

  return (
    <>
      <Contexto
        escopo={`Tráfego de ${v.dominio}`}
        detalhes={[
          `Domínio: ${v.dominio} (Google Brasil)`,
          `Tráfego orgânico por mês: ${numero(v.trafegoOrganico)}; pago: ${numero(v.trafegoPago)}`,
          `Palavras-chave orgânicas: ${numero(v.palavrasOrganicas)} (${numero(v.palavrasNovas)} novas)`,
          `Autoridade do domínio: ${v.autoridade ?? "sem dado"}; backlinks: ${numero(v.backlinks)}`,
          `Valor do tráfego por mês: ${reais(v.valorDoTrafego)}`,
          `Principais palavras: ${v.principaisPalavras.slice(0, 8).map((p) => `${p.palavra} (posição ${p.posicao ?? "—"}, ${numero(p.visitas)} visitas)`).join("; ") || "nenhuma"}`,
          `Principais páginas: ${v.principaisPaginas.slice(0, 5).map((p) => `${caminhoDaUrl(p.url)} (${numero(p.visitas)} visitas)`).join("; ") || "nenhuma"}`,
        ]}
      />

      <FaixaDeNumeros rotulo={`Tráfego de ${v.dominio}`}>
        <NumeroDaFaixa rotulo="Tráfego orgânico" valor={compacto(v.trafegoOrganico)} detalhe="visitas por mês" dica="Visitas estimadas do Google por mês" />
        <NumeroDaFaixa rotulo="Tráfego pago" valor={compacto(v.trafegoPago)} detalhe="visitas por mês" dica="Visitas estimadas de anúncios no Google por mês" />
        <NumeroDaFaixa rotulo="Palavras-chave" valor={compacto(v.palavrasOrganicas)} variacao={v.palavrasNovas > 0 ? numero(v.palavrasNovas) : undefined} detalhe="orgânicas" />
        <NumeroDaFaixa rotulo="Autoridade" valor={v.autoridade === null ? "—" : String(v.autoridade)} detalhe="de 0 a 100" dica="Autoridade do domínio, de 0 a 100, pela força dos backlinks" />
        <NumeroDaFaixa rotulo="Backlinks" valor={compacto(v.backlinks)} variacao={v.backlinksNovos && v.backlinksNovos > 0 ? numero(v.backlinksNovos) : undefined} detalhe={v.dominiosReferentes !== null ? `de ${compacto(v.dominiosReferentes)} domínios` : undefined} />
        <NumeroDaFaixa rotulo="Valor do tráfego" valor={reaisCurto(v.valorDoTrafego)} detalhe="por mês, em anúncio" dica="Quanto o tráfego orgânico custaria em anúncios por mês" />
      </FaixaDeNumeros>

      <Card className="min-w-0 gap-4" data-slot="widget">
        <Tabs value={serie} onValueChange={(s) => setSerie(s as Serie)} className="gap-4">
          <div className="flex flex-col gap-3 px-(--card-spacing)">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="font-heading text-base font-semibold tracking-tight">{w.titulo}</h2>
              {w.subtitulo && <p className="text-sm text-muted-foreground">{w.subtitulo}</p>}
            </div>
            <TabsList variant="line" aria-label="Série do gráfico" className="max-w-full justify-start overflow-x-auto">
              <TabsTrigger value="organico">Tráfego orgânico</TabsTrigger>
              <TabsTrigger value="autoridade">Autoridade</TabsTrigger>
              <TabsTrigger value="backlinks">Backlinks</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value={serie} className="@container flex flex-col gap-3 px-(--card-spacing)">
            <CorpoDoWidget w={w} />
            <p className="text-xs text-muted-foreground">{w.fonte}</p>
          </TabsContent>
        </Tabs>
      </Card>

      <WidgetCartao w={widgetDeFaixas(v.historico)} extra={`${numero(v.palavrasOrganicas)} palavras-chave`} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <CartaoDeTabela
          titulo="Principais páginas"
          acoes={
            <Button variant="ghost" size="xs" onClick={() => mudar({ aba: "paginas" })}>
              Ver todas
            </Button>
          }
        >
          {v.principaisPaginas.length === 0 ? (
            <Vazio>Nenhuma página com visita orgânica estimada.</Vazio>
          ) : (
            <Table className={TABELA}>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-9 text-xs">URL</TableHead>
                  <TableHead className="h-9 text-right text-xs">Visitas est.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {v.principaisPaginas.slice(0, 8).map((p) => (
                  <TableRow key={p.url}>
                    <TableCell className="max-w-80">
                      <LinkExterno href={p.url}>{caminhoDaUrl(p.url)}</LinkExterno>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{numero(p.visitas)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CartaoDeTabela>

        <CartaoDeTabela
          titulo="Principais palavras-chave"
          acoes={
            <Button variant="ghost" size="xs" onClick={() => mudar({ aba: "palavras" })}>
              Ver todas
            </Button>
          }
        >
          {v.principaisPalavras.length === 0 ? (
            <Vazio>Nenhuma palavra-chave entre os 100 primeiros do Google.</Vazio>
          ) : (
            <Table className={TABELA}>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-9 text-xs">Palavra-chave</TableHead>
                  <TableHead className="h-9 text-right text-xs">Volume</TableHead>
                  <TableHead className="h-9 text-right text-xs">Posição</TableHead>
                  <TableHead className="h-9 text-right text-xs">Visitas est.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {v.principaisPalavras.slice(0, 8).map((p) => (
                  <TableRow key={p.palavra}>
                    <TableCell className="max-w-64 truncate">
                      <LinkDaPalavra palavra={p.palavra} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{numero(p.volume)}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.posicao ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{numero(p.visitas)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CartaoDeTabela>
      </div>
    </>
  )
}

function EsqueletoDaVisao() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-80 w-full rounded-xl" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  )
}

// ─── Palavras-chave ──────────────────────────────────────────────────────────────────────────────────────────

type FaixaDePosicao = "todas" | "1-3" | "4-10" | "11-50" | "51-100"
const FAIXAS: { id: FaixaDePosicao; rotulo: string; de: number; ate: number }[] = [
  { id: "todas", rotulo: "Todas", de: 0, ate: Infinity },
  { id: "1-3", rotulo: "1 a 3", de: 1, ate: 3 },
  { id: "4-10", rotulo: "4 a 10", de: 4, ate: 10 },
  { id: "11-50", rotulo: "11 a 50", de: 11, ate: 50 },
  { id: "51-100", rotulo: "51 a 100", de: 51, ate: 100 },
]
const DIFICULDADES: { id: string; rotulo: string; max: number }[] = [
  { id: "todas", rotulo: "Qualquer", max: 100 },
  { id: "29", rotulo: "Até 29 (fácil)", max: 29 },
  { id: "59", rotulo: "Até 59 (médio)", max: 59 },
  { id: "79", rotulo: "Até 79", max: 79 },
]
const INTENCOES: { id: Intencao | "todas"; rotulo: string }[] = [
  { id: "todas", rotulo: "Todas" },
  { id: "informacional", rotulo: "Informacional" },
  { id: "navegacional", rotulo: "Navegacional" },
  { id: "comercial", rotulo: "Comercial" },
  { id: "transacional", rotulo: "Transacional" },
]

type ColunaDaPalavra = "palavra" | "posicao" | "visitas" | "volume" | "dificuldade" | "cpc"

function PalavrasDoDominioAba({ empresa, dominio, avisos }: { empresa: EmpresaReal; dominio: string; avisos: Avisos }) {
  const { dados, erro, recarregar } = usePalavrasDoDominio(empresa.id, dominio)
  const [faixa, setFaixa] = useState<FaixaDePosicao>("todas")
  const [volumeMin, setVolumeMin] = useState("")
  const [dificuldade, setDificuldade] = useState("todas")
  const [intencao, setIntencao] = useState<Intencao | "todas">("todas")
  const [incluir, setIncluir] = useState("")
  const [excluir, setExcluir] = useState("")
  const { ordem, alternar, estado } = useOrdem<ColunaDaPalavra>({ col: "visitas", dir: "desc" }, ["palavra", "posicao"])
  const acompanhar = useAcompanhar(empresa.id, avisos)

  const linhas = useMemo(() => {
    const todas = dados?.palavras ?? []
    const f = FAIXAS.find((x) => x.id === faixa)!
    const vmin = Number(volumeMin) || 0
    const dmax = DIFICULDADES.find((d) => d.id === dificuldade)?.max ?? 100
    const inc = incluir.trim().toLowerCase()
    const exc = excluir.trim().toLowerCase()
    const filtradas = todas.filter(
      (p) =>
        (faixa === "todas" || (p.posicao !== null && p.posicao >= f.de && p.posicao <= f.ate)) &&
        (vmin === 0 || (p.volume ?? 0) >= vmin) &&
        (dificuldade === "todas" || (p.dificuldade !== null && p.dificuldade <= dmax)) &&
        (intencao === "todas" || p.intencao.includes(intencao)) &&
        (!inc || p.palavra.toLowerCase().includes(inc) || (p.url ?? "").toLowerCase().includes(inc)) &&
        (!exc || !p.palavra.toLowerCase().includes(exc)),
    )
    const valor: Record<ColunaDaPalavra, (p: PalavraDoDominio) => number | string | null> = {
      palavra: (p) => p.palavra,
      posicao: (p) => p.posicao,
      visitas: (p) => p.visitas,
      volume: (p) => p.volume,
      dificuldade: (p) => p.dificuldade,
      cpc: (p) => p.cpc ?? p.cpcUsd,
    }
    return ordenar(filtradas, valor[ordem.col], ordem.dir)
  }, [dados, faixa, volumeMin, dificuldade, intencao, incluir, excluir, ordem])

  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados) return <EsqueletoDeTabela />

  const filtrando = faixa !== "todas" || volumeMin !== "" || dificuldade !== "todas" || intencao !== "todas" || incluir !== "" || excluir !== ""
  const limpar = () => {
    setFaixa("todas")
    setVolumeMin("")
    setDificuldade("todas")
    setIntencao("todas")
    setIncluir("")
    setExcluir("")
  }
  const exportar = () =>
    baixarCsv(
      `palavras-${dominio}.csv`,
      ["Palavra-chave", "URL", "Intenção", "Posição", "Posição anterior", "Visitas est.", "Volume", "Dificuldade SEO", "CPC (R$)"],
      linhas.map((p) => [p.palavra, p.url, p.intencao.join(", "), p.posicao, p.posicaoAnterior, p.visitas, p.volume, p.dificuldade, p.cpc]),
    )

  return (
    <>
      <Contexto
        escopo={`Palavras-chave de ${dominio}`}
        detalhes={[
          `Domínio: ${dominio} (Google Brasil)`,
          `${numero(dados.total)} palavras-chave; ${numero(linhas.length)} com os filtros da tela`,
          ...linhas.slice(0, 10).map((p) => `${p.palavra}: posição ${p.posicao ?? "—"}, volume ${numero(p.volume)}, ${numero(p.visitas)} visitas, dificuldade ${p.dificuldade ?? "—"}`),
        ]}
      />
      <CartaoDeTabela
        topo={
          <div className="flex flex-col gap-3 border-b px-4 py-3">
            <div className="flex flex-wrap items-center gap-1">
              <ExplorerControl label="Posição" value={FAIXAS.find((f) => f.id === faixa)!.rotulo}>
                <DropdownMenuRadioGroup value={faixa} onValueChange={(v) => setFaixa(v as FaixaDePosicao)}>
                  {FAIXAS.map((f) => (
                    <DropdownMenuRadioItem key={f.id} value={f.id}>
                      {f.rotulo}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </ExplorerControl>
              <ExplorerControl label="Dificuldade" value={DIFICULDADES.find((d) => d.id === dificuldade)!.rotulo}>
                <DropdownMenuRadioGroup value={dificuldade} onValueChange={(v) => setDificuldade(String(v))}>
                  {DIFICULDADES.map((d) => (
                    <DropdownMenuRadioItem key={d.id} value={d.id}>
                      {d.rotulo}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </ExplorerControl>
              <ExplorerControl label="Intenção" value={INTENCOES.find((i) => i.id === intencao)!.rotulo}>
                <DropdownMenuRadioGroup value={intencao} onValueChange={(v) => setIntencao(v as Intencao | "todas")}>
                  {INTENCOES.map((i) => (
                    <DropdownMenuRadioItem key={i.id} value={i.id}>
                      {i.rotulo}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </ExplorerControl>
              <Input type="number" inputMode="numeric" min={0} value={volumeMin} onChange={(e) => setVolumeMin(e.target.value)} placeholder="Volume mínimo" aria-label="Volume mínimo" className="h-8 w-36" />
              <Input value={incluir} onChange={(e) => setIncluir(e.target.value)} placeholder="Incluir texto" aria-label="Incluir palavras ou URLs com o texto" className="h-8 w-36" />
              <Input value={excluir} onChange={(e) => setExcluir(e.target.value)} placeholder="Excluir texto" aria-label="Excluir palavras com o texto" className="h-8 w-36" />
              {filtrando && (
                <Button variant="ghost" size="sm" onClick={limpar}>
                  Limpar filtros
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
                Mostrando {numero(linhas.length)} de {numero(dados.total)}
              </p>
              <Button variant="outline" size="sm" onClick={exportar} disabled={linhas.length === 0}>
                Exportar CSV
              </Button>
            </div>
          </div>
        }
      >
        {dados.palavras.length === 0 ? (
          <Vazio>Nenhuma palavra-chave deste domínio entre os 100 primeiros do Google Brasil.</Vazio>
        ) : linhas.length === 0 ? (
          <Vazio>
            Nenhuma palavra-chave com esses filtros.{" "}
            <Button variant="outline" size="xs" onClick={limpar}>
              Limpar filtros
            </Button>
          </Vazio>
        ) : (
          <Table className={TABELA}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <Coluna rotulo="Palavra-chave" estado={estado("palavra")} onClick={() => alternar("palavra")} />
                <TableHead className="h-9 text-xs">Intenção</TableHead>
                <Coluna rotulo="Posição" estado={estado("posicao")} onClick={() => alternar("posicao")} numerica />
                <Coluna rotulo="Visitas est." estado={estado("visitas")} onClick={() => alternar("visitas")} numerica />
                <Coluna rotulo="Volume" estado={estado("volume")} onClick={() => alternar("volume")} numerica />
                <Coluna rotulo="Dificuldade SEO" estado={estado("dificuldade")} onClick={() => alternar("dificuldade")} numerica />
                <Coluna rotulo="CPC" estado={estado("cpc")} onClick={() => alternar("cpc")} numerica />
                <TableHead className="h-9 text-xs">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((p) => (
                <TableRow key={`${p.palavra}|${p.url ?? ""}`}>
                  <TableCell className="max-w-80 min-w-48">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate">
                        <LinkDaPalavra palavra={p.palavra} />
                      </span>
                      {p.url && (
                        <span className="truncate text-xs text-muted-foreground" title={p.url}>
                          {caminhoDaUrl(p.url)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Intencoes lista={p.intencao} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap tabular-nums">
                    <Posicao p={p} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{numero(p.visitas)}</TableCell>
                  <TableCell className="text-right tabular-nums">{numero(p.volume)}</TableCell>
                  <TableCell className="text-right">
                    <Dificuldade valor={p.dificuldade} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap tabular-nums">{cpcEmTexto(p)}</TableCell>
                  <TableCell className="text-right">
                    <BotaoAcompanhar palavra={p.palavra} acompanhar={acompanhar} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CartaoDeTabela>
    </>
  )
}

/** A posição com a mudança desde a leitura anterior: ↑ subiu, ↓ caiu, "nova" quando entrou agora. */
function Posicao({ p }: { p: Pick<PalavraDoDominio, "posicao" | "posicaoAnterior" | "nova"> }) {
  if (p.posicao === null) return <span className="text-muted-foreground">—</span>
  const dif = p.posicaoAnterior !== null ? p.posicaoAnterior - p.posicao : 0
  return (
    <span className="inline-flex items-baseline justify-end gap-1.5">
      {p.posicao}
      {p.nova ? (
        <span className="text-xs text-good">nova</span>
      ) : dif > 0 ? (
        <span className="text-xs text-good">
          <span aria-hidden>↑{dif}</span>
          <span className="sr-only">subiu {dif}</span>
        </span>
      ) : dif < 0 ? (
        <span className="text-xs text-bad">
          <span aria-hidden>↓{-dif}</span>
          <span className="sr-only">caiu {-dif}</span>
        </span>
      ) : null}
    </span>
  )
}

// ─── Páginas mais visitadas ──────────────────────────────────────────────────────────────────────────────────

type ColunaDaPagina = "url" | "visitas" | "palavras" | "backlinks"

function PaginasMaisVisitadas({ empresa, dominio }: { empresa: EmpresaReal; dominio: string }) {
  const { dados, erro, recarregar } = usePaginasDoDominio(empresa.id, dominio)
  const { ordem, alternar, estado } = useOrdem<ColunaDaPagina>({ col: "visitas", dir: "desc" }, ["url"])
  const [aberta, setAberta] = useState<string | null>(null)

  const linhas = useMemo(() => {
    const valor: Record<ColunaDaPagina, (p: { url: string; visitas: number; palavras: number; backlinks: number | null }) => number | string | null> = {
      url: (p) => p.url,
      visitas: (p) => p.visitas,
      palavras: (p) => p.palavras,
      backlinks: (p) => p.backlinks,
    }
    return ordenar(dados?.paginas ?? [], valor[ordem.col], ordem.dir)
  }, [dados, ordem])

  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados) return <EsqueletoDeTabela />

  const exportar = () =>
    baixarCsv(
      `paginas-${dominio}.csv`,
      ["URL", "Visitas est.", "Palavras-chave", "Backlinks"],
      linhas.map((p) => [p.url, p.visitas, p.palavras, p.backlinks]),
    )

  return (
    <>
      <Contexto
        escopo={`Páginas de ${dominio}`}
        detalhes={[
          `Domínio: ${dominio} (Google Brasil)`,
          `${numero(linhas.length)} páginas com visita orgânica estimada`,
          ...linhas.slice(0, 10).map((p) => `${caminhoDaUrl(p.url)}: ${numero(p.visitas)} visitas, ${numero(p.palavras)} palavras-chave, ${numero(p.backlinks)} backlinks`),
        ]}
      />
      <CartaoDeTabela
        titulo="Páginas mais visitadas"
        acoes={
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">{numero(linhas.length)} páginas</span>
            <Button variant="outline" size="sm" onClick={exportar} disabled={linhas.length === 0}>
              Exportar CSV
            </Button>
          </div>
        }
      >
        {linhas.length === 0 ? (
          <Vazio>Nenhuma página deste domínio com visita orgânica estimada.</Vazio>
        ) : (
          <Table className={TABELA}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <Coluna rotulo="URL" estado={estado("url")} onClick={() => alternar("url")} />
                <Coluna rotulo="Visitas est." estado={estado("visitas")} onClick={() => alternar("visitas")} numerica />
                <Coluna rotulo="Palavras-chave" estado={estado("palavras")} onClick={() => alternar("palavras")} numerica />
                <Coluna rotulo="Backlinks" estado={estado("backlinks")} onClick={() => alternar("backlinks")} numerica />
                <TableHead className="h-9 text-xs">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((p) => {
                const aqui = aberta === p.url
                const idDoDetalhe = `palavras-da-pagina-${encodeURIComponent(p.url)}`
                return (
                  <Fragment key={p.url}>
                    <TableRow data-state={aqui ? "selected" : undefined}>
                      <TableCell className="max-w-96 min-w-56">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate">
                            <LinkExterno href={p.url}>{caminhoDaUrl(p.url)}</LinkExterno>
                          </span>
                          <span className="truncate text-xs text-muted-foreground">{p.url}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{numero(p.visitas)}</TableCell>
                      <TableCell className="text-right tabular-nums">{numero(p.palavras)}</TableCell>
                      <TableCell className="text-right tabular-nums">{numero(p.backlinks)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="xs" aria-expanded={aqui} aria-controls={aqui ? idDoDetalhe : undefined} onClick={() => setAberta(aqui ? null : p.url)}>
                          {aqui ? "Esconder palavras" : "Ver palavras"}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {aqui && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell colSpan={5} className="p-0" id={idDoDetalhe}>
                          <PalavrasDaPagina empresa={empresa} dominio={dominio} url={p.url} />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CartaoDeTabela>
    </>
  )
}

/** As palavras de uma página, lidas só quando a linha abre. */
function PalavrasDaPagina({ empresa, dominio, url }: { empresa: EmpresaReal; dominio: string; url: string }) {
  const { dados, erro, recarregar } = usePalavrasDoDominio(empresa.id, dominio, url)
  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} className="m-4 w-auto" compacto />
  if (!dados)
    return (
      <div className="flex flex-col gap-2 p-4" aria-busy>
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
      </div>
    )
  if (dados.palavras.length === 0) return <p className="px-4 py-4 text-sm text-muted-foreground">Nenhuma palavra-chave desta página entre os 100 primeiros do Google.</p>
  return (
    <div className="flex flex-col gap-2 py-3">
      <p className="px-4 text-sm text-muted-foreground">
        As palavras-chave que trazem visita para esta página ({numero(dados.total)}).
      </p>
      <Table className={TABELA}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-8 text-xs">Palavra-chave</TableHead>
            <TableHead className="h-8 text-right text-xs">Volume</TableHead>
            <TableHead className="h-8 text-right text-xs">Posição</TableHead>
            <TableHead className="h-8 text-right text-xs">Visitas est.</TableHead>
            <TableHead className="h-8 text-right text-xs">CPC</TableHead>
            <TableHead className="h-8 text-right text-xs">Dificuldade SEO</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dados.palavras.slice(0, 50).map((p) => (
            <TableRow key={p.palavra} className="hover:bg-transparent">
              <TableCell className="max-w-72 truncate">
                <LinkDaPalavra palavra={p.palavra} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{numero(p.volume)}</TableCell>
              <TableCell className="text-right whitespace-nowrap tabular-nums">
                <Posicao p={p} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{numero(p.visitas)}</TableCell>
              <TableCell className="text-right whitespace-nowrap tabular-nums">{cpcEmTexto(p)}</TableCell>
              <TableCell className="text-right">
                <Dificuldade valor={p.dificuldade} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

// ─── Sites semelhantes ───────────────────────────────────────────────────────────────────────────────────────

type ColunaDoSite = "dominio" | "palavrasEmComum" | "trafego" | "palavras" | "posicaoMedia"

function SitesSemelhantes({
  empresa,
  dominio,
  concorrentes,
  proprio,
  recarregarMercado,
  mudar,
  avisos,
}: {
  empresa: EmpresaReal
  dominio: string
  concorrentes: string[]
  proprio: string | null
  recarregarMercado: () => Promise<void>
  mudar: Mudar
  avisos: Avisos
}) {
  const { dados, erro, recarregar } = useSitesSemelhantes(empresa.id, dominio)
  const { ordem, alternar, estado } = useOrdem<ColunaDoSite>({ col: "palavrasEmComum", dir: "desc" }, ["dominio", "posicaoMedia"])
  const [adicionando, setAdicionando] = useState<string | null>(null)

  const linhas = useMemo(() => {
    const valor: Record<ColunaDoSite, (s: { dominio: string; palavrasEmComum: number; trafego: number; palavras: number; posicaoMedia: number | null }) => number | string | null> = {
      dominio: (s) => s.dominio,
      palavrasEmComum: (s) => s.palavrasEmComum,
      trafego: (s) => s.trafego,
      palavras: (s) => s.palavras,
      posicaoMedia: (s) => s.posicaoMedia,
    }
    return ordenar(dados?.sites ?? [], valor[ordem.col], ordem.dir)
  }, [dados, ordem])

  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados) return <EsqueletoDeTabela />

  const adicionar = async (d: string) => {
    setAdicionando(d)
    const r = await adicionarConcorrentes(empresa.id, [d], "manual")
    if (r.ok) {
      await recarregarMercado()
      avisos.avisar(`${d} entrou nos concorrentes`)
    } else avisos.falhar(textoDaFalha(r.erro))
    setAdicionando(null)
  }

  return (
    <>
      <Contexto
        escopo={`Sites semelhantes a ${dominio}`}
        detalhes={[
          `Domínio: ${dominio} (Google Brasil)`,
          `Concorrentes já cadastrados: ${concorrentes.join(", ") || "nenhum"}`,
          ...linhas.slice(0, 10).map((s) => `${s.dominio}: ${numero(s.palavrasEmComum)} palavras em comum, ${numero(s.trafego)} visitas orgânicas, ${numero(s.palavras)} palavras-chave`),
        ]}
      />
      <CartaoDeTabela titulo="Sites semelhantes" acoes={<span className="text-xs text-muted-foreground">Quem disputa as mesmas palavras-chave no Google</span>}>
        {linhas.length === 0 ? (
          <Vazio>Nenhum site disputa as mesmas palavras-chave que {dominio} no Google Brasil.</Vazio>
        ) : (
          <Table className={TABELA}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <Coluna rotulo="Domínio" estado={estado("dominio")} onClick={() => alternar("dominio")} />
                <Coluna rotulo="Palavras em comum" estado={estado("palavrasEmComum")} onClick={() => alternar("palavrasEmComum")} numerica />
                <Coluna rotulo="Tráfego orgânico" estado={estado("trafego")} onClick={() => alternar("trafego")} numerica />
                <Coluna rotulo="Palavras-chave" estado={estado("palavras")} onClick={() => alternar("palavras")} numerica />
                <Coluna rotulo="Posição média" estado={estado("posicaoMedia")} onClick={() => alternar("posicaoMedia")} numerica />
                <TableHead className="h-9 text-xs">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((s) => {
                const jaE = concorrentes.includes(s.dominio)
                const eOProprio = proprio === s.dominio
                return (
                  <TableRow key={s.dominio}>
                    <TableCell className="min-w-44">
                      <LinkExterno href={`https://${s.dominio}`}>{s.dominio}</LinkExterno>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{numero(s.palavrasEmComum)}</TableCell>
                    <TableCell className="text-right tabular-nums">{numero(s.trafego)}</TableCell>
                    <TableCell className="text-right tabular-nums">{numero(s.palavras)}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.posicaoMedia === null ? "—" : s.posicaoMedia.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                        <Button variant="ghost" size="xs" onClick={() => mudar({ dominio: s.dominio, aba: null })}>
                          Ver tráfego
                        </Button>
                        {eOProprio ? (
                          <span className="px-2 text-xs text-muted-foreground">Seu site</span>
                        ) : jaE ? (
                          <span className="inline-flex items-center gap-1 px-2 text-xs text-muted-foreground">
                            <Check aria-hidden className="size-3 text-good" />
                            Concorrente
                          </span>
                        ) : (
                          <Button variant="outline" size="xs" disabled={adicionando !== null} aria-busy={adicionando === s.dominio} onClick={() => void adicionar(s.dominio)}>
                            {adicionando === s.dominio ? "Adicionando…" : "Adicionar como concorrente"}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CartaoDeTabela>
    </>
  )
}

// ─── Peças desta tela ────────────────────────────────────────────────────────────────────────────────────────

/** Padding lateral das tabelas dentro do cartão (a primeira e a última coluna alinham com o título). */
const TABELA = "[&_td:first-child]:pl-4 [&_th:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:last-child]:pr-4"

function Contexto({ escopo, detalhes }: { escopo: string; detalhes: string[] }) {
  useAskScreenContext(escopo, detalhes)
  return null
}

function CartaoDeTabela({ titulo, acoes, topo, children }: { titulo?: string; acoes?: ReactNode; topo?: ReactNode; children: ReactNode }) {
  return (
    <Card className="min-w-0 gap-0 py-0">
      {(titulo || acoes) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
          {titulo && <h2 className="font-heading text-base font-semibold tracking-tight">{titulo}</h2>}
          {acoes}
        </div>
      )}
      {topo}
      {children}
    </Card>
  )
}

function Vazio({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 px-4 py-8 text-sm text-muted-foreground">{children}</div>
}

function EsqueletoDeTabela() {
  return (
    <Card className="gap-3 p-4" aria-busy>
      <Skeleton className="h-8 w-2/3" />
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-6 w-full" />
      ))}
    </Card>
  )
}

function LinkExterno({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" title={href} className="font-medium text-link underline-offset-2 hover:underline">
      {children}
    </a>
  )
}

function LinkDaPalavra({ palavra }: { palavra: string }) {
  return (
    <Link to={`/competitors/palavras?termo=${encodeURIComponent(palavra)}`} className="text-link underline-offset-2 hover:underline">
      {palavra}
    </Link>
  )
}

function Coluna({ rotulo, estado, onClick, numerica }: { rotulo: string; estado: SortState; onClick: () => void; numerica?: boolean }) {
  return (
    <TableHead scope="col" aria-sort={estado === "asc" ? "ascending" : estado === "desc" ? "descending" : "none"} className={cn("h-9 text-xs whitespace-nowrap", numerica && "text-right")}>
      <SortHeader label={rotulo} sorted={estado} onClick={onClick} />
    </TableHead>
  )
}

type Ordem<C extends string> = { col: C; dir: "asc" | "desc" }

/** Ordenação no cliente: a coluna de novo inverte; coluna nova começa decrescente (texto e posição, crescente). */
function useOrdem<C extends string>(inicial: Ordem<C>, crescentes: C[]) {
  const [ordem, setOrdem] = useState(inicial)
  const alternar = (col: C) => setOrdem((o) => (o.col === col ? { col, dir: o.dir === "asc" ? "desc" : "asc" } : { col, dir: crescentes.includes(col) ? "asc" : "desc" }))
  const estado = (col: C): SortState => (ordem.col === col ? ordem.dir : false)
  return { ordem, alternar, estado }
}

/** Nulo vai sempre para o fim. */
function ordenar<T>(linhas: T[], valor: (x: T) => number | string | null, dir: "asc" | "desc"): T[] {
  return [...linhas].sort((a, b) => {
    const va = valor(a)
    const vb = valor(b)
    if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1
    const c = typeof va === "string" || typeof vb === "string" ? String(va).localeCompare(String(vb), "pt-BR") : va - vb
    return dir === "asc" ? c : -c
  })
}

/** Aviso curto de sucesso (no cabeçalho, some sozinho) e falha de uma mudança (fica até a próxima ação). */
function useAvisos() {
  const [aviso, setAviso] = useState<string | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const avisos: Avisos = {
    avisar: (t) => {
      setFalha(null)
      setAviso(t)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setAviso(null), 4000)
    },
    falhar: (t) => {
      setAviso(null)
      setFalha(t)
    },
  }
  return { aviso, falha, avisos }
}

type Acompanhar = { feitas: Set<string>; pendente: string | null; acompanhar: (palavra: string) => Promise<void> }

/** "Acompanhar": a palavra vai para Posições (salvarPalavras). */
function useAcompanhar(empresa: string, avisos: Avisos): Acompanhar {
  const [feitas, setFeitas] = useState<Set<string>>(() => new Set())
  const [pendente, setPendente] = useState<string | null>(null)
  const acompanhar = async (palavra: string) => {
    setPendente(palavra)
    const r = await salvarPalavras(empresa, [palavra])
    setPendente(null)
    if (r.ok) {
      setFeitas((s) => new Set(s).add(palavra))
      avisos.avisar("Adicionada a Posições")
    } else avisos.falhar(textoDaFalha(r.erro))
  }
  return { feitas, pendente, acompanhar }
}

function BotaoAcompanhar({ palavra, acompanhar: a }: { palavra: string; acompanhar: Acompanhar }) {
  if (a.feitas.has(palavra))
    return (
      <span className="inline-flex items-center gap-1 px-2 text-xs whitespace-nowrap text-muted-foreground">
        <Check aria-hidden className="size-3 text-good" />
        Em Posições
      </span>
    )
  return (
    <Button variant="ghost" size="xs" disabled={a.pendente !== null} aria-busy={a.pendente === palavra} onClick={() => void a.acompanhar(palavra)} aria-label={`Acompanhar a posição de ${palavra}`}>
      {a.pendente === palavra ? "Salvando…" : "Acompanhar"}
    </Button>
  )
}

/** R$ com casas até 10 mil; acima, compacto ("R$ 12,3 mil"), para caber na faixa de números. */
function reaisCurto(n: number | null) {
  return n === null ? "—" : n < 10_000 ? reais(n) : `R$\u00a0${compacto(n)}`
}

/** CSV com ";" e vírgula decimal, como o Excel em português abre. */
function baixarCsv(nome: string, cabecalho: string[], linhas: (string | number | null)[][]) {
  const celula = (v: string | number | null) =>
    v === null ? "" : typeof v === "number" ? String(v).replace(".", ",") : /[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  const texto = [cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n")
  const url = URL.createObjectURL(new Blob([`${String.fromCharCode(0xfeff)}${texto}`], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = nome
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
