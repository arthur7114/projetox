import { ArrowDown, ArrowUp } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Link, useSearchParams } from "react-router"

import { SortHeader } from "@/components/domain/data-table"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { MiniLinha } from "@/components/widgets/mini-linha"
import { CabecalhoDoMercado, EstadoDaConsulta, Lacuna, NumeroDoTopo } from "@/features/competitors/componentes"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import {
  caminhoDaUrl,
  conferirPosicoes,
  diaEMes,
  numero,
  removerPalavra,
  salvarPalavras,
  textoDaFalha,
  useMercado,
  usePalavrasAcompanhadas,
  type PalavraAcompanhada,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Concorrentes › Posições (PD-113), o "Rastreio de ranking" do Ubersuggest: as palavras-chave que a empresa
// acompanha (até 50), onde o site aparece no Google Brasil no computador, a variação desde a conferência anterior e o
// histórico. A conferência roda sozinha toda semana (o job diário pega as vencidas há 7 dias); "Conferir agora" pede uma
// fora de hora, que chega em alguns minutos.

const LIMITE = 50
const LINK = "text-link underline-offset-2 hover:underline"

type Coluna = "palavra" | "posicao" | "url" | "volume" | "verificadaEm"
type Dir = "asc" | "desc"

const VALOR: Record<Coluna, (p: PalavraAcompanhada) => number | string | null> = {
  palavra: (p) => p.palavra,
  posicao: (p) => p.posicao,
  url: (p) => (p.url ? caminhoDaUrl(p.url) : null),
  volume: (p) => p.volume,
  verificadaEm: (p) => p.verificadaEm,
}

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

/** As palavras digitadas: uma por linha ou separadas por vírgula, sem repetir. */
function lerPalavras(texto: string): string[] {
  const vistas = new Set<string>()
  return texto
    .split(/[\n,;]/)
    .map((p) => p.trim().replace(/\s+/g, " "))
    .filter((p) => p && p.length <= 120 && !vistas.has(p.toLowerCase()) && Boolean(vistas.add(p.toLowerCase())))
}

/** Quanto a palavra andou desde a conferência anterior: positivo é subir (posição menor). */
const variacao = (p: PalavraAcompanhada) => (p.posicao !== null && p.posicaoAnterior !== null ? p.posicaoAnterior - p.posicao : null)

export function PosicoesScreen() {
  return empresaAberta ? <Posicoes empresa={empresaAberta.id} /> : null
}

function Posicoes({ empresa }: { empresa: string }) {
  const mercado = useMercado(empresa)
  const palavras = usePalavrasAcompanhadas(empresa)
  const dominio = mercado.dados?.projeto?.dominio ?? null
  const lista = palavras.dados?.palavras ?? []

  const top3 = lista.filter((p) => p.posicao !== null && p.posicao <= 3).length
  const top10 = lista.filter((p) => p.posicao !== null && p.posicao <= 10).length
  const subiram = lista.filter((p) => (variacao(p) ?? 0) > 0).length
  const cairam = lista.filter((p) => (variacao(p) ?? 0) < 0).length

  useAskScreenContext(
    "Posições no Google",
    dominio && palavras.dados ? [`Site: ${dominio}`, `${lista.length} palavras acompanhadas`, `No top 3: ${top3}; no top 10: ${top10}`, `Subiram: ${subiram}; caíram: ${cairam}`] : undefined,
  )

  const [conferindo, setConferindo] = useState<"nao" | "enviando" | "pedido">("nao")
  const [falhaDoConferir, setFalhaDoConferir] = useState<string | null>(null)
  const conferir = async () => {
    setConferindo("enviando")
    setFalhaDoConferir(null)
    const r = await conferirPosicoes(empresa)
    if (r.ok) setConferindo("pedido")
    else {
      setConferindo("nao")
      setFalhaDoConferir(textoDaFalha(r.erro))
    }
  }

  const cabecalho = (
    <CabecalhoDoMercado
      titulo="Posições"
      detalhe={dominio ? `${dominio} no Google Brasil, computador` : undefined}
      acoes={
        dominio && lista.length > 0 ? (
          <>
            {falhaDoConferir && (
              <span role="alert" className="text-xs text-bad">
                {falhaDoConferir}
              </span>
            )}
            {conferindo === "pedido" && (
              <span role="status" className="text-xs text-muted-foreground">
                Conferindo. Volte em alguns minutos.
              </span>
            )}
            {conferindo === "pedido" ? (
              <Button variant="outline" size="sm" onClick={() => void palavras.recarregar()}>
                Recarregar
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled={conferindo === "enviando"} aria-busy={conferindo === "enviando"} onClick={() => void conferir()}>
                {conferindo === "enviando" ? "Pedindo…" : "Conferir agora"}
              </Button>
            )}
          </>
        ) : undefined
      }
    />
  )

  if (mercado.erro && !mercado.dados) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        {cabecalho}
        <EstadoDaConsulta erro={mercado.erro} tentar={mercado.recarregar} />
      </div>
    )
  }
  if (!mercado.dados) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8" aria-busy>
        {cabecalho}
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }
  if (!dominio) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        {cabecalho}
        <Lacuna titulo="Falta o site da empresa" acao={<Link to="/competitors/novo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>Cadastrar o site</Link>}>
          As posições são as do site da empresa no Google. Cadastre o site e escolha as palavras-chave para acompanhar.
        </Lacuna>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      {cabecalho}

      {palavras.dados && lista.length > 0 && (
        <Card>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
              <NumeroDoTopo rotulo="Palavras acompanhadas" valor={`${lista.length}`} dica={`Até ${LIMITE} por empresa`} />
              <NumeroDoTopo rotulo="No top 3" valor={top3} />
              <NumeroDoTopo rotulo="No top 10" valor={top10} />
              <NumeroDoTopo rotulo="Subiram" valor={<span className={cn(subiram > 0 && "text-good")}>{subiram}</span>} dica="Desde a conferência anterior" />
              <NumeroDoTopo rotulo="Caíram" valor={<span className={cn(cairam > 0 && "text-bad")}>{cairam}</span>} dica="Desde a conferência anterior" />
            </dl>
          </CardContent>
        </Card>
      )}

      <Adicionar empresa={empresa} existentes={lista.map((p) => p.palavra)} carregando={!palavras.dados} aoSalvar={palavras.recarregar} />

      {palavras.erro && !palavras.dados ? (
        <EstadoDaConsulta erro={palavras.erro} tentar={palavras.recarregar} previa={{ tipo: "numeros", itens: ["Acompanhadas", "Na primeira página", "Subiram", "Caíram"], grafico: "Posição ao longo do tempo" }} />
      ) : !palavras.dados ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : lista.length === 0 ? (
        <Lacuna titulo="Nenhuma palavra-chave acompanhada">Adicione acima as buscas em que o site precisa aparecer. A primeira conferência sai em alguns minutos e, depois, toda semana.</Lacuna>
      ) : (
        <TabelaDePosicoes lista={lista} aoRemover={palavras.recarregar} />
      )}
    </div>
  )
}

function Adicionar({ empresa, existentes, carregando, aoSalvar }: { empresa: string; existentes: string[]; carregando: boolean; aoSalvar: () => Promise<void> }) {
  const [texto, setTexto] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const ja = new Set(existentes.map((p) => p.toLowerCase()))
  const novas = lerPalavras(texto).filter((p) => !ja.has(p.toLowerCase()))
  const cabem = Math.max(0, LIMITE - existentes.length)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setAviso(null)
    if (!novas.length) return setErro(texto.trim() ? "Essas palavras já estão na lista." : "Digite pelo menos uma palavra-chave.")
    if (novas.length > cabem) return setErro(`Cabem ${LIMITE} palavras-chave por empresa. Ainda dá para adicionar ${cabem}.`)
    setErro(null)
    setSalvando(true)
    const r = await salvarPalavras(empresa, novas)
    setSalvando(false)
    if (!r.ok) return setErro(textoDaFalha(r.erro))
    setTexto("")
    const n = r.dados.adicionadas
    setAviso(n === 1 ? "1 palavra adicionada. A posição dela sai em alguns minutos." : `${n} palavras adicionadas. As posições saem em alguns minutos.`)
    await aoSalvar()
  }

  return (
    <Card size="sm">
      <CardContent>
        <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Label htmlFor="novas-palavras">Adicionar palavras-chave</Label>
            <span className="text-xs text-muted-foreground tabular-nums">
              {carregando ? String.fromCharCode(160) :`${existentes.length} de ${LIMITE}`}
            </span>
          </div>
          <Textarea
            id="novas-palavras"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={"Uma por linha ou separadas por vírgula\nex.: consultoria de marketing, agência de tráfego pago"}
            rows={3}
            aria-invalid={!!erro}
            aria-describedby={erro ? "erro-das-palavras" : undefined}
            disabled={carregando || cabem === 0}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={salvando || carregando || cabem === 0} aria-busy={salvando}>
              {salvando ? "Adicionando…" : novas.length > 1 ? `Adicionar ${novas.length}` : "Adicionar"}
            </Button>
            {erro && (
              <p id="erro-das-palavras" role="alert" className="text-xs text-bad">
                {erro}
              </p>
            )}
            {!erro && cabem === 0 && !carregando && <p className="text-xs text-muted-foreground">A lista está cheia. Remova uma palavra para pôr outra.</p>}
            <p role="status" className="text-xs text-muted-foreground">
              {aviso ?? ""}
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function Posicao({ p }: { p: PalavraAcompanhada }) {
  if (p.posicao === null) return <span className="text-muted-foreground">{p.verificadaEm ? "fora dos 100" : "—"}</span>
  const v = variacao(p)
  return (
    <span className="inline-flex items-baseline justify-end gap-2">
      <span className="font-medium">{p.posicao}</span>
      {v !== null && v !== 0 && (
        <span className={cn("inline-flex items-center gap-0.5 text-xs", v > 0 ? "text-good" : "text-bad")}>
          {v > 0 ? <ArrowUp aria-hidden className="size-3" /> : <ArrowDown aria-hidden className="size-3" />}
          {Math.abs(v)}
          <span className="sr-only">{v > 0 ? " posições acima" : " posições abaixo"}</span>
        </span>
      )}
    </span>
  )
}

function Historico({ p }: { p: PalavraAcompanhada }) {
  const pontos = p.historico.filter((h) => h.posicao !== null)
  if (pontos.length < 2) return <span className="text-muted-foreground">—</span>
  const primeiro = pontos[0]
  const ultimo = pontos.at(-1)!
  return (
    <span className="ml-auto block w-20" role="img" aria-label={`Posição de ${diaEMes(primeiro.dia)} a ${diaEMes(ultimo.dia)}: de ${primeiro.posicao} a ${ultimo.posicao}`}>
      {/* Posição invertida: 1 fica no topo. */}
      <MiniLinha valores={p.historico.map((h) => (h.posicao === null ? null : -h.posicao))} className="h-5" />
    </span>
  )
}

function TabelaDePosicoes({ lista, aoRemover }: { lista: PalavraAcompanhada[]; aoRemover: () => Promise<void> }) {
  const [params, setParams] = useSearchParams()
  const col = (["palavra", "posicao", "url", "volume", "verificadaEm"] as const).find((c) => c === params.get("ordem")) ?? "posicao"
  const dir: Dir = params.get("dir") === "desc" ? "desc" : params.get("dir") === "asc" ? "asc" : col === "volume" || col === "verificadaEm" ? "desc" : "asc"
  const linhas = ordenar(lista, VALOR[col], dir)
  const alternar = (c: Coluna) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        const novoDir = c === col ? (dir === "asc" ? "desc" : "asc") : c === "volume" || c === "verificadaEm" ? "desc" : "asc"
        n.set("ordem", c)
        n.set("dir", novoDir)
        return n
      },
      { replace: true },
    )

  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [removendo, setRemovendo] = useState<string | null>(null)
  const [falha, setFalha] = useState<{ id: string; texto: string } | null>(null)
  const remover = async (id: string) => {
    setRemovendo(id)
    setFalha(null)
    const r = await removerPalavra(id)
    setRemovendo(null)
    setConfirmando(null)
    if (!r.ok) return setFalha({ id, texto: textoDaFalha(r.erro) })
    await aoRemover()
  }

  const cabeca = (c: Coluna, rotulo: string, direita = false) => (
    <TableHead scope="col" aria-sort={col === c ? (dir === "asc" ? "ascending" : "descending") : "none"} className={cn("h-9 text-xs", direita && "text-right")}>
      <div className={cn("flex", direita && "justify-end")}>
        <SortHeader label={rotulo} sorted={col === c ? dir : false} onClick={() => alternar(c)} />
      </div>
    </TableHead>
  )

  return (
    <Card className="min-w-0 gap-0 py-0">
      <Table className="text-sm" aria-label="Palavras-chave acompanhadas">
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            {cabeca("palavra", "Palavra-chave")}
            {cabeca("posicao", "Posição", true)}
            {cabeca("url", "Página")}
            {cabeca("volume", "Volume", true)}
            <TableHead scope="col" className="h-9 text-right text-xs">
              Histórico
            </TableHead>
            {cabeca("verificadaEm", "Conferida em", true)}
            <TableHead scope="col" className="h-9 text-xs">
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {linhas.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="max-w-64 min-w-40 font-medium whitespace-normal">{p.palavra}</TableCell>
              <TableCell className="text-right tabular-nums">
                <Posicao p={p} />
              </TableCell>
              <TableCell className="max-w-56">
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noreferrer" className={cn(LINK, "block truncate")}>
                    {caminhoDaUrl(p.url)}
                  </a>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{numero(p.volume)}</TableCell>
              <TableCell className="text-right">
                <Historico p={p} />
              </TableCell>
              <TableCell className={cn("text-right tabular-nums", !p.verificadaEm && "text-muted-foreground")}>{p.verificadaEm ? diaEMes(p.verificadaEm) : "na fila"}</TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  {falha?.id === p.id && (
                    <span role="alert" className="text-xs text-bad">
                      {falha.texto}
                    </span>
                  )}
                  {confirmando === p.id ? (
                    <>
                      <Button variant="destructive" size="xs" disabled={removendo === p.id} aria-busy={removendo === p.id} onClick={() => void remover(p.id)}>
                        {removendo === p.id ? "Removendo…" : "Remover"}
                      </Button>
                      <Button variant="ghost" size="xs" disabled={removendo === p.id} onClick={() => setConfirmando(null)}>
                        Cancelar
                      </Button>
                    </>
                  ) : (
                    <Button variant="ghost" size="xs" aria-label={`Remover ${p.palavra}`} onClick={() => setConfirmando(p.id)}>
                      Remover
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
