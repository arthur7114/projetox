import { Check } from "lucide-react"
import { useMemo, useRef, useState, type ReactNode } from "react"
import { Link, useSearchParams } from "react-router"

import { SortHeader, type SortState } from "@/components/domain/data-table"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WidgetCartao } from "@/components/widgets/widget"
import { CabecalhoDoMercado, Dificuldade, EstadoDaConsulta, FaixaDeBusca, Intencoes, Lacuna, MiniTendencia, NumeroDoTopo } from "@/features/competitors/componentes"
import { widgetDeBarras } from "@/features/competitors/widgets"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  cpcEmTexto,
  mesCurto,
  numero,
  salvarPalavras,
  textoDaFalha,
  TIPOS_DE_IDEIA,
  useIdeiasDeConteudo,
  useIdeiasDePalavras,
  useVisaoDaPalavra,
  type IdeiaDeConteudo,
  type Intencao,
  type Palavra,
  type TipoDeIdeia,
  type VisaoDaPalavra,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Palavras-chave (PD-113): a visão geral de uma palavra (volume, dificuldade, CPC, buscas por mês, intenção,
// ideias e quem aparece no Google), as ideias de palavras-chave nas cinco abas do Ubersuggest e as ideias de conteúdo.
// O estado fica no endereço (?termo=, ?aba=, ?tipo=). Dado da DataForSEO, Google Brasil; nunca exemplo.

export function PalavrasScreen() {
  return empresaAberta ? <Palavras empresa={empresaAberta} /> : null
}

type Aba = "visao" | "ideias" | "conteudo"
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "visao", rotulo: "Visão geral" },
  { id: "ideias", rotulo: "Ideias de palavras-chave" },
  { id: "conteudo", rotulo: "Ideias de conteúdo" },
]

type Mudar = (m: Record<string, string | null>) => void
type Avisos = { avisar: (t: string) => void; falhar: (t: string) => void }

/** O termo como o servidor guarda: sem espaço sobrando, em minúsculas, de 1 a 80 caracteres. */
function termoDe(v: string): string | null {
  const t = v.trim().replace(/\s+/g, " ").toLowerCase()
  return t.length >= 1 && t.length <= 80 ? t : null
}

const linkDoTermo = (t: string) => `/competitors/palavras?termo=${encodeURIComponent(t)}`

function Palavras({ empresa }: { empresa: EmpresaReal }) {
  const [params, setParams] = useSearchParams()
  const termo = termoDe(params.get("termo") ?? "")
  const aba: Aba = ABAS.find((a) => a.id === params.get("aba"))?.id ?? "visao"
  const tipo: TipoDeIdeia = TIPOS_DE_IDEIA.find((t) => t.id === params.get("tipo"))?.id ?? "sugestoes"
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

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="relative">
        <CabecalhoDoMercado titulo="Palavras-chave" detalhe={termo ? `para "${termo}"` : undefined} />
        <StatusNote message={aviso} />
      </div>

      <FaixaDeBusca
        key={termo ?? ""}
        rotulo="Palavra-chave"
        inicial={termo ?? ""}
        placeholder="marketing digital"
        validar={termoDe}
        invalido="Digite uma palavra-chave de até 80 caracteres."
        onBuscar={(v) => mudar({ termo: v })}
      />

      {falha && (
        <p role="alert" className="text-sm text-bad">
          {falha}
        </p>
      )}

      {!termo ? (
        <>
          <Contexto escopo="Palavras-chave" detalhes={["Nenhuma palavra-chave buscada ainda"]} />
          <Lacuna titulo="Busque uma palavra-chave">Volume, dificuldade, CPC e quem aparece no Google; ideias e conteúdo sobre a palavra.</Lacuna>
        </>
      ) : (
        <>
          <ExplorerSubNav label="Palavras-chave">
            {ABAS.map((a) => (
              <button key={a.id} type="button" onClick={() => mudar({ aba: a.id === "visao" ? null : a.id })} aria-pressed={aba === a.id} className={aba === a.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
                {a.rotulo}
              </button>
            ))}
          </ExplorerSubNav>

          {aba === "visao" && <VisaoGeral empresa={empresa} termo={termo} mudar={mudar} />}
          {aba === "ideias" && <IdeiasDePalavras empresa={empresa} termo={termo} tipo={tipo} mudar={mudar} avisos={avisos} />}
          {aba === "conteudo" && <IdeiasDeConteudo empresa={empresa} termo={termo} />}
        </>
      )}
    </div>
  )
}

// ─── Visão geral ─────────────────────────────────────────────────────────────────────────────────────────────

const NIVEL = (d: number) => (d < 30 ? "Fácil" : d < 60 ? "Médio" : "Difícil")

const SOBRE_A_INTENCAO: Record<Intencao, string> = {
  informacional: "Informacional: quem busca quer aprender ou entender algo.",
  navegacional: "Navegacional: quem busca quer chegar a um site ou marca.",
  comercial: "Comercial: quem busca está comparando opções antes de comprar.",
  transacional: "Transacional: quem busca está pronto para comprar ou contratar.",
}

function VisaoGeral({ empresa, termo, mudar }: { empresa: EmpresaReal; termo: string; mudar: Mudar }) {
  const { dados, erro, recarregar } = useVisaoDaPalavra(empresa.id, termo)
  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} previa={{ tipo: "numeros", itens: ["Volume de busca", "Dificuldade", "CPC", "Intenção"], grafico: "Buscas nos últimos 12 meses" }} />
  if (!dados)
    return (
      <div className="flex flex-col gap-6" aria-busy>
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    )
  return <VisaoCarregada termo={termo} v={dados} mudar={mudar} />
}

function VisaoCarregada({ termo, v, mudar }: { termo: string; v: VisaoDaPalavra; mudar: Mudar }) {
  const meses = v.tendencia.slice(-12)
  const principal = v.intencao[0]

  return (
    <>
      <Contexto
        escopo={`Palavra-chave "${termo}"`}
        detalhes={[
          `Palavra-chave: ${termo} (Google Brasil)`,
          `Volume de busca por mês: ${numero(v.volume)}; CPC: ${cpcEmTexto(v)}`,
          `Dificuldade SEO: ${v.dificuldade ?? "sem dado"}; dificuldade paga: ${v.dificuldadePaga ?? "sem dado"}`,
          `Intenção: ${v.intencao.join(", ") || "sem dado"}`,
          `Buscas por mês: ${meses.map((m) => `${mesCurto(m.mes)} ${numero(m.volume)}`).join("; ") || "sem dado"}`,
          `Quem aparece no Google: ${v.serp.slice(0, 10).map((r) => `${r.posicao}º ${r.dominio}`).join("; ") || "sem dado"}`,
          `Ideias: ${v.ideias.slice(0, 10).map((i) => `${i.palavra} (${numero(i.volume)})`).join("; ") || "nenhuma"}`,
        ]}
      />

      <Card>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
            <NumeroDoTopo rotulo="Volume de busca" valor={numero(v.volume)} dica="Buscas por mês no Google Brasil" />
            <NumeroDoTopo
              rotulo="Dificuldade SEO"
              dica="De 0 a 100: quanto custa aparecer entre os 10 primeiros sem pagar"
              valor={
                v.dificuldade === null ? (
                  "—"
                ) : (
                  <>
                    {v.dificuldade}
                    <span className="font-sans text-xs font-medium text-muted-foreground">{NIVEL(v.dificuldade)}</span>
                  </>
                )
              }
            />
            <NumeroDoTopo rotulo="Dificuldade paga" valor={v.dificuldadePaga ?? "—"} dica="De 0 a 100: a disputa pelos anúncios no Google Ads" />
            <NumeroDoTopo rotulo="CPC" valor={cpcEmTexto(v)} dica="Custo médio por clique no Google Ads" />
            <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-1">
              <dt className="text-xs text-muted-foreground">Intenção</dt>
              <dd className="flex flex-col gap-1.5">
                <Intencoes lista={v.intencao} />
                {principal && <span className="text-xs text-muted-foreground">{SOBRE_A_INTENCAO[principal]}</span>}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <WidgetCartao
          w={widgetDeBarras(
            "Buscas por mês",
            meses.map((m) => mesCurto(m.mes)),
            [{ rotulo: "Buscas", valores: meses.map((m) => m.volume) }],
            meses.length ? `Últimos ${meses.length} meses` : "Sem histórico de buscas",
          )}
        />

        <CartaoDeTabela
          titulo="Ideias de palavras-chave"
          acoes={
            <Button variant="ghost" size="xs" onClick={() => mudar({ aba: "ideias" })}>
              Ver todas
            </Button>
          }
        >
          {v.ideias.length === 0 ? (
            <Vazio>Nenhuma ideia com volume registrado para esta palavra.</Vazio>
          ) : (
            <Table className={TABELA}>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-9 text-xs">Palavra-chave</TableHead>
                  <TableHead className="h-9 text-right text-xs">Volume</TableHead>
                  <TableHead className="h-9 text-right text-xs">CPC</TableHead>
                  <TableHead className="h-9 text-right text-xs">Dificuldade SEO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {v.ideias.slice(0, 10).map((i) => (
                  <TableRow key={i.palavra}>
                    <TableCell className="max-w-64 truncate">
                      <LinkDaPalavra palavra={i.palavra} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{numero(i.volume)}</TableCell>
                    <TableCell className="text-right whitespace-nowrap tabular-nums">{cpcEmTexto(i)}</TableCell>
                    <TableCell className="text-right">
                      <Dificuldade valor={i.dificuldade} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CartaoDeTabela>
      </div>

      <CartaoDeTabela titulo="Quem aparece no Google" acoes={<span className="text-xs text-muted-foreground">Os primeiros resultados orgânicos no Google Brasil</span>}>
        {v.serp.length === 0 ? (
          <Vazio>Sem resultados orgânicos registrados para esta palavra.</Vazio>
        ) : (
          <Table className={TABELA}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-9 w-16 text-right text-xs">Posição</TableHead>
                <TableHead className="h-9 text-xs">Página</TableHead>
                <TableHead className="h-9 text-right text-xs">Visitas est.</TableHead>
                <TableHead className="h-9 text-right text-xs">Autoridade do domínio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {v.serp.map((r) => (
                <TableRow key={`${r.posicao}|${r.url}`}>
                  <TableCell className="text-right tabular-nums">{r.posicao}</TableCell>
                  <TableCell className="max-w-[32rem] min-w-60">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate">
                        <LinkExterno href={r.url}>{r.titulo ?? r.url}</LinkExterno>
                      </span>
                      <span className="truncate text-xs text-muted-foreground">{r.dominio}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{numero(r.visitas)}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.autoridade ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CartaoDeTabela>
    </>
  )
}

// ─── Ideias de palavras-chave ────────────────────────────────────────────────────────────────────────────────

type ColunaDaIdeia = "palavra" | "volume" | "cpc" | "dificuldadePaga" | "dificuldade"

function IdeiasDePalavras({ empresa, termo, tipo, mudar, avisos }: { empresa: EmpresaReal; termo: string; tipo: TipoDeIdeia; mudar: Mudar; avisos: Avisos }) {
  const rotuloDoTipo = TIPOS_DE_IDEIA.find((t) => t.id === tipo)!.rotulo
  return (
    <Tabs value={tipo} onValueChange={(t) => mudar({ tipo: t === "sugestoes" ? null : String(t) })} className="gap-4">
      <TabsList aria-label="Tipo de ideia" className="max-w-full justify-start overflow-x-auto">
        {TIPOS_DE_IDEIA.map((t) => (
          <TabsTrigger key={t.id} value={t.id} className="flex-none">
            {t.rotulo}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={tipo}>
        <ListaDeIdeias key={tipo} empresa={empresa} termo={termo} tipo={tipo} rotuloDoTipo={rotuloDoTipo} avisos={avisos} />
      </TabsContent>
    </Tabs>
  )
}

function ListaDeIdeias({ empresa, termo, tipo, rotuloDoTipo, avisos }: { empresa: EmpresaReal; termo: string; tipo: TipoDeIdeia; rotuloDoTipo: string; avisos: Avisos }) {
  const { dados, erro, recarregar } = useIdeiasDePalavras(empresa.id, termo, tipo)
  const [texto, setTexto] = useState("")
  const [volumeMin, setVolumeMin] = useState("")
  const { ordem, alternar, estado } = useOrdem<ColunaDaIdeia>({ col: "volume", dir: "desc" }, ["palavra"])
  const acompanhar = useAcompanhar(empresa.id, avisos)

  const linhas = useMemo(() => {
    const t = texto.trim().toLowerCase()
    const vmin = Number(volumeMin) || 0
    const filtradas = (dados?.palavras ?? []).filter((p) => (!t || p.palavra.toLowerCase().includes(t)) && (vmin === 0 || (p.volume ?? 0) >= vmin))
    const valor: Record<ColunaDaIdeia, (p: Palavra) => number | string | null> = {
      palavra: (p) => p.palavra,
      volume: (p) => p.volume,
      cpc: (p) => p.cpc ?? p.cpcUsd,
      dificuldadePaga: (p) => p.dificuldadePaga,
      dificuldade: (p) => p.dificuldade,
    }
    return ordenar(filtradas, valor[ordem.col], ordem.dir)
  }, [dados, texto, volumeMin, ordem])

  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados) return <EsqueletoDeTabela />

  const total = dados.palavras.length
  const filtrando = texto !== "" || volumeMin !== ""
  const limpar = () => {
    setTexto("")
    setVolumeMin("")
  }
  const exportar = () =>
    baixarCsv(
      `ideias-${tipo}-${termo.replace(/\s+/g, "-")}.csv`,
      ["Palavra-chave", "Volume", "CPC (R$)", "Dificuldade paga", "Dificuldade SEO", "Intenção"],
      linhas.map((p) => [p.palavra, p.volume, p.cpc, p.dificuldadePaga, p.dificuldade, p.intencao.join(", ")]),
    )

  return (
    <>
      <Contexto
        escopo={`Ideias para "${termo}"`}
        detalhes={[
          `Palavra-chave: ${termo} (Google Brasil); aba ${rotuloDoTipo}`,
          `${numero(total)} ideias; ${numero(linhas.length)} com os filtros da tela`,
          ...linhas.slice(0, 10).map((p) => `${p.palavra}: volume ${numero(p.volume)}, CPC ${cpcEmTexto(p)}, dificuldade ${p.dificuldade ?? "—"}`),
        ]}
      />
      <CartaoDeTabela
        topo={
          <div className="flex flex-col gap-3 border-b px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Contém o texto" aria-label="Filtrar ideias pelo texto" className="h-8 w-44" />
              <Input type="number" inputMode="numeric" min={0} value={volumeMin} onChange={(e) => setVolumeMin(e.target.value)} placeholder="Volume mínimo" aria-label="Volume mínimo" className="h-8 w-36" />
              {filtrando && (
                <Button variant="ghost" size="sm" onClick={limpar}>
                  Limpar filtros
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
                Mostrando {numero(linhas.length)} de {numero(total)}
              </p>
              <Button variant="outline" size="sm" onClick={exportar} disabled={linhas.length === 0}>
                Exportar CSV
              </Button>
            </div>
          </div>
        }
      >
        {total === 0 ? (
          <Vazio>Nenhuma ideia em {rotuloDoTipo.toLowerCase()} para "{termo}" no Google Brasil.</Vazio>
        ) : linhas.length === 0 ? (
          <Vazio>
            Nenhuma ideia com esses filtros.{" "}
            <Button variant="outline" size="xs" onClick={limpar}>
              Limpar filtros
            </Button>
          </Vazio>
        ) : (
          <Table className={TABELA}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <Coluna rotulo="Palavra-chave" estado={estado("palavra")} onClick={() => alternar("palavra")} />
                <TableHead className="h-9 text-xs">Tendência</TableHead>
                <Coluna rotulo="Volume" estado={estado("volume")} onClick={() => alternar("volume")} numerica />
                <Coluna rotulo="CPC" estado={estado("cpc")} onClick={() => alternar("cpc")} numerica />
                <Coluna rotulo="Dificuldade paga" estado={estado("dificuldadePaga")} onClick={() => alternar("dificuldadePaga")} numerica />
                <Coluna rotulo="Dificuldade SEO" estado={estado("dificuldade")} onClick={() => alternar("dificuldade")} numerica />
                <TableHead className="h-9 text-xs">Intenção</TableHead>
                <TableHead className="h-9 text-xs">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((p) => (
                <TableRow key={p.palavra}>
                  <TableCell className="max-w-80 min-w-48 truncate">
                    <LinkDaPalavra palavra={p.palavra} />
                  </TableCell>
                  <TableCell>
                    <MiniTendencia serie={p.tendencia.slice(-12)} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{numero(p.volume)}</TableCell>
                  <TableCell className="text-right whitespace-nowrap tabular-nums">{cpcEmTexto(p)}</TableCell>
                  <TableCell className="text-right">
                    <Dificuldade valor={p.dificuldadePaga} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Dificuldade valor={p.dificuldade} />
                  </TableCell>
                  <TableCell>
                    <Intencoes lista={p.intencao} />
                  </TableCell>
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

// ─── Ideias de conteúdo ──────────────────────────────────────────────────────────────────────────────────────

type ColunaDoConteudo = "titulo" | "data" | "autoridade" | "curtidas"

const dataCompleta = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "—")

function IdeiasDeConteudo({ empresa, termo }: { empresa: EmpresaReal; termo: string }) {
  const { dados, erro, recarregar } = useIdeiasDeConteudo(empresa.id, termo)
  const { ordem, alternar, estado } = useOrdem<ColunaDoConteudo>({ col: "autoridade", dir: "desc" }, ["titulo"])

  const linhas = useMemo(() => {
    const valor: Record<ColunaDoConteudo, (i: IdeiaDeConteudo) => number | string | null> = {
      titulo: (i) => i.titulo,
      data: (i) => i.data,
      autoridade: (i) => i.autoridade,
      curtidas: (i) => i.curtidas,
    }
    return ordenar(dados?.ideias ?? [], valor[ordem.col], ordem.dir)
  }, [dados, ordem])

  if (erro) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados) return <EsqueletoDeTabela />

  const comCurtidas = linhas.some((i) => i.curtidas !== null)
  const exportar = () =>
    baixarCsv(
      `conteudo-${termo.replace(/\s+/g, "-")}.csv`,
      ["Título", "URL", "Domínio", "Publicado em", "Autoridade do domínio", ...(comCurtidas ? ["Curtidas"] : [])],
      linhas.map((i) => [i.titulo, i.url, i.dominio, i.data ? i.data.slice(0, 10) : null, i.autoridade, ...(comCurtidas ? [i.curtidas] : [])]),
    )

  return (
    <>
      <Contexto
        escopo={`Conteúdo sobre "${termo}"`}
        detalhes={[
          `Palavra-chave: ${termo} (Google Brasil)`,
          `${numero(linhas.length)} conteúdos publicados sobre o tema`,
          ...linhas.slice(0, 10).map((i) => `${i.titulo} (${i.dominio}, ${dataCompleta(i.data)})`),
        ]}
      />
      <CartaoDeTabela
        titulo="Ideias de conteúdo"
        acoes={
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">{numero(linhas.length)} conteúdos</span>
            <Button variant="outline" size="sm" onClick={exportar} disabled={linhas.length === 0}>
              Exportar CSV
            </Button>
          </div>
        }
      >
        {linhas.length === 0 ? (
          <Vazio>Nenhum conteúdo publicado sobre "{termo}" foi encontrado.</Vazio>
        ) : (
          <Table className={TABELA}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <Coluna rotulo="Título" estado={estado("titulo")} onClick={() => alternar("titulo")} />
                <Coluna rotulo="Publicado em" estado={estado("data")} onClick={() => alternar("data")} numerica />
                <Coluna rotulo="Autoridade do domínio" estado={estado("autoridade")} onClick={() => alternar("autoridade")} numerica />
                {comCurtidas && <Coluna rotulo="Curtidas" estado={estado("curtidas")} onClick={() => alternar("curtidas")} numerica />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((i) => (
                <TableRow key={i.url}>
                  <TableCell className="max-w-[36rem] min-w-64">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate">
                        <LinkExterno href={i.url}>{i.titulo}</LinkExterno>
                      </span>
                      <span className="truncate text-xs text-muted-foreground">{i.dominio}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap tabular-nums">{dataCompleta(i.data)}</TableCell>
                  <TableCell className="text-right tabular-nums">{i.autoridade ?? "—"}</TableCell>
                  {comCurtidas && <TableCell className="text-right tabular-nums">{numero(i.curtidas)}</TableCell>}
                </TableRow>
              ))}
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

/** A palavra leva à visão geral dela. */
function LinkDaPalavra({ palavra }: { palavra: string }) {
  return (
    <Link to={linkDoTermo(palavra)} className="text-link underline-offset-2 hover:underline">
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

/** Ordenação no cliente: a coluna de novo inverte; coluna nova começa decrescente (texto, crescente). */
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
