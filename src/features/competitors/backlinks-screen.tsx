import { useState } from "react"
import { Link, useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { SortHeader } from "@/components/domain/data-table"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao } from "@/components/widgets/widget"
import { CabecalhoDoMercado, EstadoDaConsulta, FaixaDeBusca, Lacuna, NumeroDoTopo } from "@/features/competitors/componentes"
import { widgetDeBarras, widgetMensal } from "@/features/competitors/widgets"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import {
  caminhoDaUrl,
  compacto,
  dominioDe,
  mesCurto,
  numero,
  useBacklinks,
  useMercado,
  useOportunidades,
  type Backlink,
  type Oportunidade,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Concorrentes › Backlinks (PD-113), o "Backlinks" e as "Oportunidades de backlink" do Ubersuggest: quem liga
// para um domínio (autoridade, novos e perdidos, a lista das páginas de origem) e os sites que ligam para os
// concorrentes e ainda não ligam para o site da empresa. Dado da DataForSEO pela API; o domínio padrão é o do projeto.

const LINK = "text-link underline-offset-2 hover:underline"
const MAX_CONCORRENTES = 5
const LINHAS = 50

type Aba = "visao" | "oportunidades"
type Dir = "asc" | "desc"
type Ordem<K extends string> = { col: K; dir: Dir }

/** Ordena com os vazios sempre no fim. */
function ordenar<T>(lista: T[], valor: (x: T) => number | string | null, dir: Dir): T[] {
  return [...lista].sort((a, b) => {
    const va = valor(a)
    const vb = valor(b)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "pt-BR")
    return dir === "asc" ? c : -c
  })
}

const ariaSort = (ativo: boolean, dir: Dir) => (ativo ? (dir === "asc" ? "ascending" : "descending") : "none")
const dataCurta = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "—")

/** Baixa um CSV (ponto e vírgula, como o Excel em português abre). */
function baixarCsv(nome: string, linhas: (string | number | null)[][]) {
  const celula = (v: string | number | null) => {
    const s = v === null ? "" : String(v)
    return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const texto = `${String.fromCharCode(0xfeff)}${linhas.map((l) => l.map(celula).join(";")).join("\r\n")}`
  const url = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function BacklinksScreen() {
  return empresaAberta ? <Backlinks empresa={empresaAberta.id} /> : null
}

function Backlinks({ empresa }: { empresa: string }) {
  const [params, setParams] = useSearchParams()
  const mercado = useMercado(empresa)
  const projeto = mercado.dados?.projeto?.dominio ?? null
  const dominio = dominioDe(params.get("dominio") ?? "") ?? projeto
  const aba: Aba = params.get("aba") === "oportunidades" ? "oportunidades" : "visao"

  useAskScreenContext("Backlinks", dominio ? [`Domínio: ${dominio}`, aba === "visao" ? "Aba: visão geral dos backlinks" : "Aba: oportunidades de backlink"] : undefined)

  const comAba = (a: Aba) => {
    const n = new URLSearchParams(params)
    if (a === "visao") n.delete("aba")
    else n.set("aba", a)
    return `?${n.toString()}`
  }
  const buscar = (d: string) =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.set("dominio", d)
      return n
    })

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDoMercado titulo="Backlinks" detalhe={dominio ? `para ${dominio}` : undefined} />
      <FaixaDeBusca
        key={dominio ?? ""}
        rotulo="Domínio"
        inicial={dominio ?? ""}
        placeholder="exemplo.com.br"
        validar={dominioDe}
        invalido="Use um domínio, como exemplo.com.br."
        onBuscar={buscar}
      />
      <ExplorerSubNav label="Backlinks">
        <Link to={comAba("visao")} className={aba === "visao" ? SUBNAV_ACTIVE : SUBNAV_ITEM} aria-current={aba === "visao" ? "page" : undefined}>
          Visão geral
        </Link>
        <Link to={comAba("oportunidades")} className={aba === "oportunidades" ? SUBNAV_ACTIVE : SUBNAV_ITEM} aria-current={aba === "oportunidades" ? "page" : undefined}>
          Oportunidades
        </Link>
      </ExplorerSubNav>

      {aba === "visao" ? (
        dominio ? (
          <VisaoGeral empresa={empresa} dominio={dominio} />
        ) : mercado.erro ? (
          <EstadoDaConsulta erro={mercado.erro} tentar={mercado.recarregar} />
        ) : mercado.carregando || !mercado.dados ? (
          <EsqueletoDaVisao />
        ) : (
          <Lacuna titulo="Busque um domínio" acao={<Link to="/competitors/novo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>Cadastrar o site da empresa</Link>}>
            Digite um domínio acima para ver quem liga para ele. Com o site da empresa cadastrado, ele abre aqui sozinho.
          </Lacuna>
        )
      ) : mercado.erro ? (
        <EstadoDaConsulta erro={mercado.erro} tentar={mercado.recarregar} />
      ) : !mercado.dados ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : !projeto ? (
        <Lacuna titulo="Falta o site da empresa" acao={<Link to="/competitors/novo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>Cadastrar o site</Link>}>
          As oportunidades comparam o site da empresa com os concorrentes. Comece pelo site.
        </Lacuna>
      ) : (
        <Oportunidades key={projeto} empresa={empresa} projeto={projeto} concorrentes={mercado.dados.concorrentes.map((c) => c.dominio).filter((d) => d !== projeto)} />
      )}
    </div>
  )
}

function EsqueletoDaVisao() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  )
}

// ─── Visão geral ─────────────────────────────────────────────────────────────────────────────────────────────

function VisaoGeral({ empresa, dominio }: { empresa: string; dominio: string }) {
  const { dados, erro, recarregar } = useBacklinks(empresa, dominio)
  if (erro && !dados) return <EstadoDaConsulta erro={erro} tentar={recarregar} previa={{ tipo: "numeros", itens: ["Backlinks", "Domínios que linkam", "Autoridade", "Seguidos"], grafico: "Novos e perdidos por mês" }} />
  if (!dados) return <EsqueletoDaVisao />

  const h = dados.historico
  const ultimo = h.at(-1)
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
            <NumeroDoTopo rotulo="Autoridade do domínio" valor={dados.autoridade ?? "—"} dica="De 0 a 100: o peso dos links que apontam para o domínio." />
            <NumeroDoTopo rotulo="Domínios que apontam" valor={compacto(dados.dominiosReferentes)} />
            <NumeroDoTopo
              rotulo="Backlinks"
              valor={compacto(dados.backlinks)}
              variacao={ultimo && ultimo.novos > 0 ? `+${numero(ultimo.novos)} em ${mesCurto(ultimo.mes)}` : undefined}
            />
            <NumeroDoTopo rotulo="Seguidos" valor={compacto(dados.seguidos)} dica="Links sem nofollow: os que passam autoridade." />
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <WidgetCartao
          w={widgetDeBarras(
            "Novos e perdidos por mês",
            h.map((x) => mesCurto(x.mes)),
            [
              { rotulo: "Novos", valores: h.map((x) => x.novos) },
              { rotulo: "Perdidos", valores: h.map((x) => x.perdidos) },
            ],
            "Backlinks que apareceram e que sumiram",
          )}
        />
        <WidgetCartao w={widgetMensal("Backlinks ao longo do tempo", "Backlinks", h.map((x) => ({ mes: x.mes, valor: x.backlinks })), "int", "Total de links ativos no fim de cada mês")} />
      </div>

      <TabelaDeBacklinks lista={dados.lista} dominio={dominio} total={dados.backlinks} />
    </div>
  )
}

type ColunaDoBacklink = "origem" | "autoridadeDominio" | "autoridadePagina" | "ancora" | "seguido" | "vistoEm" | "destino"

const VALOR_DO_BACKLINK: Record<ColunaDoBacklink, (b: Backlink) => number | string | null> = {
  origem: (b) => b.titulo ?? b.origem,
  autoridadeDominio: (b) => b.autoridadeDominio,
  autoridadePagina: (b) => b.autoridadePagina,
  ancora: (b) => b.ancora,
  seguido: (b) => (b.seguido ? 1 : 0),
  vistoEm: (b) => b.vistoEm,
  destino: (b) => caminhoDaUrl(b.destino),
}

function TabelaDeBacklinks({ lista, dominio, total }: { lista: Backlink[]; dominio: string; total: number }) {
  const [ordem, setOrdem] = useState<Ordem<ColunaDoBacklink>>({ col: "autoridadeDominio", dir: "desc" })
  const [todas, setTodas] = useState(false)
  const linhas = ordenar(lista, VALOR_DO_BACKLINK[ordem.col], ordem.dir)
  const visiveis = todas ? linhas : linhas.slice(0, LINHAS)
  const alternar = (col: ColunaDoBacklink) =>
    setOrdem((o) => (o.col === col ? { col, dir: o.dir === "asc" ? "desc" : "asc" } : { col, dir: ["origem", "ancora", "destino"].includes(col) ? "asc" : "desc" }))
  const cabeca = (col: ColunaDoBacklink, rotulo: string, direita = false) => (
    <TableHead scope="col" aria-sort={ariaSort(ordem.col === col, ordem.dir)} className={cn("h-9 text-xs", direita && "text-right")}>
      <div className={cn("flex", direita && "justify-end")}>
        <SortHeader label={rotulo} sorted={ordem.col === col ? ordem.dir : false} onClick={() => alternar(col)} />
      </div>
    </TableHead>
  )
  const exportar = () =>
    baixarCsv(`backlinks-${dominio}.csv`, [
      ["Título da página de origem", "Página de origem", "Autoridade do domínio", "Autoridade da página", "Texto âncora", "Seguido", "Visto pela primeira vez", "Destino"],
      ...linhas.map((b) => [b.titulo, b.origem, b.autoridadeDominio, b.autoridadePagina, b.ancora, b.seguido ? "sim" : "não", b.vistoEm, b.destino]),
    ])

  return (
    <section aria-labelledby="lista-de-backlinks" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="lista-de-backlinks" className="font-heading text-base font-semibold tracking-tight">
            Páginas que ligam para {dominio}
          </h2>
          <p className="text-xs text-muted-foreground">
            Um link por domínio, dos de maior autoridade · {numero(lista.length)} de {numero(total)} backlinks
          </p>
        </div>
        {lista.length > 0 && (
          <Button variant="outline" size="sm" onClick={exportar}>
            Exportar CSV
          </Button>
        )}
      </div>
      {lista.length === 0 ? (
        <Lacuna titulo="Nenhum backlink encontrado">A fonte não achou links ativos apontando para {dominio}.</Lacuna>
      ) : (
        <Card className="min-w-0 gap-0 py-0">
          <Table className="text-sm" aria-label={`Backlinks de ${dominio}`}>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                {cabeca("origem", "Página de origem")}
                {cabeca("autoridadeDominio", "Autoridade do domínio", true)}
                {cabeca("autoridadePagina", "Autoridade da página", true)}
                {cabeca("ancora", "Texto âncora")}
                {cabeca("seguido", "Tipo")}
                {cabeca("vistoEm", "Visto pela primeira vez", true)}
                {cabeca("destino", "Destino")}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visiveis.map((b, i) => (
                <TableRow key={`${b.origem}-${i}`}>
                  <TableCell className="max-w-80 min-w-56 py-2 whitespace-normal">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="line-clamp-2 font-medium">{b.titulo ?? caminhoDaUrl(b.origem)}</span>
                      <a href={b.origem} target="_blank" rel="noreferrer" className={cn(LINK, "truncate text-xs")}>
                        {b.origem.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{b.autoridadeDominio ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{b.autoridadePagina ?? "—"}</TableCell>
                  <TableCell className="max-w-56 min-w-32 whitespace-normal">
                    {b.ancora ? <span className="line-clamp-2">{b.ancora}</span> : <span className="text-muted-foreground">sem texto</span>}
                  </TableCell>
                  <TableCell className={cn(!b.seguido && "text-muted-foreground")}>{b.seguido ? "Seguido" : "Não seguido"}</TableCell>
                  <TableCell className="text-right tabular-nums">{dataCurta(b.vistoEm)}</TableCell>
                  <TableCell className="max-w-48">
                    <a href={b.destino} target="_blank" rel="noreferrer" className={cn(LINK, "block truncate")}>
                      {caminhoDaUrl(b.destino)}
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {linhas.length > LINHAS && (
            <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Mostrando {numero(visiveis.length)} de {numero(linhas.length)}
              </span>
              <Button variant="ghost" size="xs" onClick={() => setTodas((t) => !t)}>
                {todas ? "Mostrar menos" : "Mostrar todos"}
              </Button>
            </div>
          )}
        </Card>
      )}
    </section>
  )
}

// ─── Oportunidades ───────────────────────────────────────────────────────────────────────────────────────────

function Oportunidades({ empresa, projeto, concorrentes }: { empresa: string; projeto: string; concorrentes: string[] }) {
  const [params, setParams] = useSearchParams()
  const naUrl = (params.get("concorrentes") ?? "")
    .split(",")
    .map((d) => dominioDe(d))
    .filter((d): d is string => !!d && d !== projeto)
  const aplicados = naUrl.length ? naUrl.slice(0, MAX_CONCORRENTES) : concorrentes.slice(0, MAX_CONCORRENTES)
  const [escolhidos, setEscolhidos] = useState<string[]>(aplicados)
  const opcoes = [...new Set([...concorrentes, ...aplicados])]
  const mudou = escolhidos.length !== aplicados.length || escolhidos.some((d) => !aplicados.includes(d))

  const consulta = useOportunidades(empresa, opcoes.length ? projeto : null, aplicados)

  if (!opcoes.length) {
    return (
      <Lacuna titulo="Nenhum concorrente cadastrado" acao={<Link to="/competitors" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>Adicionar concorrentes</Link>}>
        As oportunidades saem dos sites que ligam para os concorrentes. Cadastre pelo menos um.
      </Lacuna>
    )
  }

  const alternar = (d: string, marcado: boolean) => setEscolhidos((e) => (marcado ? (e.includes(d) || e.length >= MAX_CONCORRENTES ? e : [...e, d]) : e.filter((x) => x !== d)))
  const aplicar = () =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.set("concorrentes", escolhidos.join(","))
      return n
    })

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Sites que ligam para os concorrentes e ainda não ligam para você ({projeto}).</p>
      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 flex w-full flex-wrap items-baseline justify-between gap-2 text-sm font-medium">
              Concorrentes na comparação
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {escolhidos.length} de {MAX_CONCORRENTES}
              </span>
            </legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2.5">
              {opcoes.map((d) => {
                const marcado = escolhidos.includes(d)
                return (
                  <label key={d} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={marcado} disabled={!marcado && escolhidos.length >= MAX_CONCORRENTES} onCheckedChange={(v) => alternar(d, v === true)} />
                    {d}
                  </label>
                )
              })}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={!mudou || escolhidos.length === 0} onClick={aplicar}>
              Ver oportunidades
            </Button>
            {escolhidos.length === 0 && <span className="text-xs text-muted-foreground">Escolha pelo menos um concorrente.</span>}
          </div>
        </CardContent>
      </Card>

      {consulta.erro && !consulta.dados ? (
        <EstadoDaConsulta erro={consulta.erro} tentar={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Skeleton className="h-80 w-full rounded-xl" />
      ) : consulta.dados.oportunidades.length === 0 ? (
        <Lacuna titulo="Nenhuma oportunidade com esses concorrentes">Todo site que liga para eles já liga para {projeto}, ou eles ainda têm poucos links. Tente outros concorrentes.</Lacuna>
      ) : (
        <TabelaDeOportunidades lista={consulta.dados.oportunidades} />
      )}
    </div>
  )
}

type ColunaDaOportunidade = "dominio" | "autoridade" | "linkaPara"

function TabelaDeOportunidades({ lista }: { lista: Oportunidade[] }) {
  const [ordem, setOrdem] = useState<Ordem<ColunaDaOportunidade>>({ col: "autoridade", dir: "desc" })
  const valor: Record<ColunaDaOportunidade, (o: Oportunidade) => number | string | null> = {
    dominio: (o) => o.dominio,
    autoridade: (o) => o.autoridade,
    linkaPara: (o) => o.linkaPara.length,
  }
  const linhas = ordenar(lista, valor[ordem.col], ordem.dir)
  const alternar = (col: ColunaDaOportunidade) => setOrdem((o) => (o.col === col ? { col, dir: o.dir === "asc" ? "desc" : "asc" } : { col, dir: col === "dominio" ? "asc" : "desc" }))
  const cabeca = (col: ColunaDaOportunidade, rotulo: string, direita = false) => (
    <TableHead scope="col" aria-sort={ariaSort(ordem.col === col, ordem.dir)} className={cn("h-9 text-xs", direita && "text-right")}>
      <div className={cn("flex", direita && "justify-end")}>
        <SortHeader label={rotulo} sorted={ordem.col === col ? ordem.dir : false} onClick={() => alternar(col)} />
      </div>
    </TableHead>
  )
  return (
    <Card className="min-w-0 gap-0 py-0">
      <Table className="text-sm" aria-label="Oportunidades de backlink">
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            {cabeca("dominio", "Domínio")}
            {cabeca("autoridade", "Autoridade", true)}
            {cabeca("linkaPara", "Liga para")}
          </TableRow>
        </TableHeader>
        <TableBody>
          {linhas.map((o) => (
            <TableRow key={o.dominio}>
              <TableCell>
                <a href={`https://${o.dominio}`} target="_blank" rel="noreferrer" className={LINK}>
                  {o.dominio}
                </a>
              </TableCell>
              <TableCell className="text-right tabular-nums">{o.autoridade ?? "—"}</TableCell>
              <TableCell className="whitespace-normal">
                <span className="text-muted-foreground">{o.linkaPara.join(", ")}</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground tabular-nums">{numero(lista.length)} domínios</p>
    </Card>
  )
}
