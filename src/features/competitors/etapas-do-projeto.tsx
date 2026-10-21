import { ChevronLeft, Pencil, Plus, X } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { BarrasQueSobem, EstadoDaConsulta } from "@/features/competitors/componentes"
import { useDossie, salvarDossie, TIPOS_DE_NEGOCIO, ERRO_DO_DOSSIE, type Dossie, type TipoDeNegocio } from "@/lib/conta/dossie"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { adicionarPerguntas, lerCsv, textoDoErro, useMonitorDeGeo, type TemaSugerido } from "@/lib/conta/geo"
import {
  adicionarConcorrentes,
  compacto,
  dominioDe,
  lerCsvDeDominios,
  numero,
  salvarAndamento,
  salvarPalavras,
  textoDaFalha,
  usePalavrasSugeridas,
  type Andamento,
  type CampoAvaliado,
  type MercadoDaEmpresa,
  type SiteSemelhante,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// As 4 etapas do Novo projeto do Mercado (PD-110 · PD-159 · contrato 17.1), como as do Ubersuggest: o título no centro,
// o conteúdo e o rodapé fixo "‹ · Pular · Etapa N de 4 · Continuar". Cada etapa diz ao fluxo se foi feita ou pulada; o
// fluxo grava o andamento e a etapa no banco.

const LINK = "font-medium text-link underline-offset-4 hover:underline"
const MAX_CONCORRENTES = 10
const MAX_PALAVRAS = 50
const MAX_TOPICOS = 15

export type Seguir = (estado: "feita" | "pulada") => Promise<void>

// ─── Peças comuns ──────────────────────────────────────────────────────────────────────────────────────────

export function TituloDaEtapa({ titulo, texto }: { titulo: string; texto: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
      <h1 className="font-display text-2xl font-semibold text-balance">{titulo}</h1>
      <p className="text-sm text-pretty text-muted-foreground">{texto}</p>
    </div>
  )
}

/** Rodapé fixo das etapas: voltar, pular, "Etapa N de 4" e continuar. */
export function Rodape({
  etapa,
  voltar,
  pular,
  continuar,
  rotulo = "Continuar",
  ocupado,
  desabilitado,
  aviso,
}: {
  etapa: number
  voltar?: () => void
  pular?: () => void
  continuar: () => void
  rotulo?: string
  ocupado?: boolean
  desabilitado?: boolean
  aviso?: ReactNode
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-(--margem-pagina) mt-2 flex flex-col gap-2 border-t border-border bg-canvas px-(--margem-pagina) py-3">
      {aviso && (
        <div className="text-sm" aria-live="polite">
          {aviso}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {voltar && (
            <Button variant="outline" size="icon-sm" onClick={voltar} aria-label="Etapa anterior" disabled={ocupado}>
              <ChevronLeft />
            </Button>
          )}
          {pular && (
            <Button variant="outline" size="sm" onClick={pular} disabled={ocupado}>
              Pular
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">Etapa {etapa} de 4</span>
          <Button size="sm" onClick={continuar} disabled={ocupado || desabilitado} aria-busy={ocupado}>
            {ocupado ? "Salvando…" : rotulo}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** A linha de adicionar no topo da tabela (como a do Ubersuggest): "+", o campo e Enter. */
function LinhaDeAdicionar({ rotulo, placeholder, onAdicionar, colunas }: { rotulo: string; placeholder: string; onAdicionar: (v: string) => string | null; colunas: number }) {
  const [valor, setValor] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!valor.trim()) return
    const falha = onAdicionar(valor)
    setErro(falha)
    if (!falha) setValor("")
  }
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colunas} className="py-1.5">
        <form onSubmit={enviar} className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Plus aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <Input
              value={valor}
              onChange={(e) => {
                setValor(e.target.value)
                if (erro) setErro(null)
              }}
              placeholder={placeholder}
              aria-label={rotulo}
              aria-invalid={!!erro}
              className="h-8 border-transparent bg-transparent shadow-none focus-visible:border-ring"
            />
          </div>
          {erro && (
            <p role="alert" className="pl-6 text-xs text-destructive">
              {erro}
            </p>
          )}
        </form>
      </TableCell>
    </TableRow>
  )
}

function Contador({ n, max, rotulo, passou }: { n: number; max: number; rotulo: string; passou?: boolean }) {
  return (
    <span className={cn("text-sm tabular-nums", passou ? "font-medium text-destructive" : "text-muted-foreground")} aria-live="polite">
      {n}/{max} {rotulo}
    </span>
  )
}

function BotaoDeCsv({ onArquivo }: { onArquivo: (f: File) => void }) {
  const arquivo = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => arquivo.current?.click()}>
        Importar CSV
      </Button>
      <input
        ref={arquivo}
        type="file"
        accept=".csv,text/csv,text/plain"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onArquivo(f)
          e.target.value = ""
        }}
      />
    </>
  )
}

const MINHAS = "Minhas perguntas"
const chave = (tema: string, texto: string) => `${tema}\u0000${texto}`

/** Uma linha que entra como achado: sobe e aparece, em sequência curta (no máximo 10 passos de 40 ms). */
const entrada = (i: number) => ({ className: "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 fill-mode-both duration-300", style: { animationDelay: `${Math.min(i, 10) * 40}ms` } })

// ─── 1 · Resumo do negócio ─────────────────────────────────────────────────────────────────────────────────

export type GeracaoDoResumo = { estado: "parada" | "andando" | "pronta" | "falhou"; dossie: Dossie | null; erro: string | null }

export function EtapaDoResumo(p: {
  empresa: EmpresaReal
  dominio: string
  para: "marca" | "clientes" | undefined
  geracao: GeracaoDoResumo
  lerSite: () => void
  avaliacoes: Andamento["avaliacoes"]
  voltar: () => void
  seguir: Seguir
}) {
  const salvo = useDossie(p.empresa.id)
  const titulo = p.para === "clientes" ? "Resumo do negócio do cliente" : "Resumo do seu negócio"
  if (salvo.erro && !salvo.dados) return <EstadoDaConsulta erro={salvo.erro} tentar={salvo.recarregar} />
  if (!salvo.dados) return <Skeleton className="h-96 w-full rounded-xl" />
  const temSalvo = Boolean(salvo.dados.sobre || salvo.dados.produtos || salvo.dados.topicos.length)
  const daIa = p.geracao.estado === "pronta" ? p.geracao.dossie : null
  // Sem nada salvo e sem leitura do site em curso: começa pela leitura (ou à mão).
  if (!daIa && !temSalvo && p.geracao.estado === "parada") {
    return (
      <div className="flex flex-col gap-8">
        <TituloDaEtapa titulo={titulo} texto={`O resumo de ${p.dominio} ainda não foi gerado.`} />
        <div className="mx-auto flex flex-wrap justify-center gap-2">
          <Button onClick={p.lerSite}>Ler o site com a IA</Button>
        </div>
        <FormularioDoResumo key="vazio" {...p} titulo={null} inicial={salvo.dados} administrador={salvo.dados.administrador} falhaDaIa={null} daIa={false} />
      </div>
    )
  }
  return <FormularioDoResumo key={daIa ? "ia" : "salvo"} {...p} titulo={titulo} inicial={{ ...salvo.dados, ...(daIa ?? {}) }} administrador={salvo.dados.administrador} falhaDaIa={p.geracao.estado === "falhou" ? p.geracao.erro : null} daIa={!!daIa} />
}

type CampoLongo = "sobre" | "produtos" | "vantagem" | "clientesAlvo"

function FormularioDoResumo({
  empresa,
  dominio,
  titulo,
  inicial,
  administrador,
  falhaDaIa,
  daIa,
  avaliacoes,
  voltar,
  seguir,
}: {
  empresa: EmpresaReal
  dominio: string
  titulo: string | null
  inicial: Dossie
  administrador: boolean
  falhaDaIa: string | null
  daIa: boolean
  avaliacoes: Andamento["avaliacoes"]
  voltar: () => void
  seguir: Seguir
}) {
  const [d, setD] = useState<Dossie>({ ...inicial, marca: inicial.marca ?? empresa.nome, dominio: inicial.dominio ?? dominio })
  const [editando, setEditando] = useState<Set<string>>(() => new Set())
  const [polegar, setPolegar] = useState(avaliacoes)
  const [topico, setTopico] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const muda = <K extends keyof Dossie>(k: K, v: Dossie[K]) => setD((x) => ({ ...x, [k]: v }))
  const editar = (campo: string, sim = true) =>
    setEditando((e) => {
      const n = new Set(e)
      if (sim) n.add(campo)
      else n.delete(campo)
      return n
    })
  const avaliar = (campo: CampoAvaliado, v: "util" | "nao_util" | undefined) => {
    setPolegar((x) => ({ ...x, [campo]: v }))
    void salvarAndamento(empresa.id, { avaliacoes: { [campo]: v ?? null } })
    // "Não útil" abre o campo para corrigir (quem pode salvar).
    if (v === "nao_util" && administrador && campo !== "topicos") editar(campo)
  }
  const continuar = async () => {
    setFalha(null)
    setOcupado(true)
    if (administrador) {
      const r = await salvarDossie(empresa.id, { ...d, origem: daIa ? "site" : "manual" })
      if (!r.ok) {
        setOcupado(false)
        return setFalha(ERRO_DO_DOSSIE[r.erro] ?? textoDaFalha(r.erro))
      }
    }
    await seguir("feita")
    setOcupado(false)
  }

  const cartao = (campo: CampoLongo, rotulo: string, lista: boolean) => (
    <CartaoDoResumo
      titulo={rotulo}
      avaliacao={polegar[campo]}
      avaliar={d[campo] ? (v) => avaliar(campo, v) : undefined}
      podeEditar={administrador}
      editando={editando.has(campo)}
      editar={() => editar(campo, !editando.has(campo))}
    >
      {editando.has(campo) ? (
        <Textarea value={d[campo] ?? ""} onChange={(e) => muda(campo, e.target.value || null)} rows={5} aria-label={rotulo} autoFocus />
      ) : (
        <TextoDoResumo texto={d[campo]} lista={lista} />
      )}
    </CartaoDoResumo>
  )

  return (
    <div className="flex flex-col gap-6">
      {titulo && <TituloDaEtapa titulo={titulo} texto="Revise o que a IA encontrou no site. O resumo vira o contexto da empresa para os agentes, o Perguntar à IA e as sugestões das próximas etapas." />}
      {falhaDaIa && (
        <p role="status" className="mx-auto max-w-prose text-center text-sm text-muted-foreground">
          {falhaDaIa === "site_inacessivel"
            ? "Não consegui abrir o site. Ele pode estar fora do ar ou bloquear a leitura automática. Preencha à mão abaixo."
            : (ERRO_DO_DOSSIE[falhaDaIa] ?? "A IA não conseguiu ler o site agora. Preencha à mão ou tente mais tarde.")}{" "}
          {(falhaDaIa === "ia_sem_configuracao" || falhaDaIa === "ia_limite_da_reserva") && (
            <Link to="/integrations?categoria=ia" className={LINK}>
              Conectar a IA
            </Link>
          )}
        </p>
      )}
      {!administrador && <p className="text-center text-sm text-muted-foreground">Só o Administrador da empresa salva o resumo. Você pode seguir para as próximas etapas.</p>}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <CartaoDoResumo titulo="Marca" podeEditar={administrador} editando={editando.has("marca")} editar={() => editar("marca", !editando.has("marca"))}>
            {editando.has("marca") ? (
              <div className="flex flex-col gap-3">
                <Input value={d.marca ?? ""} onChange={(e) => muda("marca", e.target.value || null)} aria-label="Marca" autoFocus />
                <Select value={d.tipoDeNegocio ?? ""} onValueChange={(v) => muda("tipoDeNegocio", (v as TipoDeNegocio) || null)}>
                  <SelectTrigger aria-label="Tipo de negócio" className="w-full">
                    <SelectValue>{TIPOS_DE_NEGOCIO.find((t) => t.id === d.tipoDeNegocio)?.nome ?? "Tipo de negócio"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_DE_NEGOCIO.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input value={d.segmento ?? ""} onChange={(e) => muda("segmento", e.target.value || null)} aria-label="Segmento" placeholder="Segmento" />
              </div>
            ) : (
              <dl className="flex flex-col gap-3">
                <dd className="text-lg font-semibold">{d.marca || "Sem nome"}</dd>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted-foreground">Domínio do site</dt>
                  <dd>{dominio}</dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted-foreground">Tipo de negócio</dt>
                  <dd>{[TIPOS_DE_NEGOCIO.find((t) => t.id === d.tipoDeNegocio)?.nome, d.segmento].filter(Boolean).join(", ") || <span className="text-muted-foreground">Não informado</span>}</dd>
                </div>
              </dl>
            )}
          </CartaoDoResumo>
          <CartaoDoResumo titulo="Idioma e localização" podeEditar={administrador} editando={editando.has("local")} editar={() => editar("local", !editando.has("local"))}>
            {editando.has("local") ? (
              <Input value={d.local ?? ""} onChange={(e) => muda("local", e.target.value || null)} aria-label="Onde vende" placeholder="Brasil" autoFocus />
            ) : (
              <p>
                <span className="font-medium">Português</span> <span className="text-muted-foreground">{d.local || "Brasil"}</span>
              </p>
            )}
          </CartaoDoResumo>
          {cartao("sobre", "Sobre o negócio", false)}
          {cartao("produtos", "Principais produtos ou recursos", true)}
        </div>
        <div className="flex flex-col gap-4">
          <CartaoDoResumo
            titulo="Tópicos sugeridos"
            meta={`${d.topicos.length}/${MAX_TOPICOS} tópicos`}
            avaliacao={polegar.topicos}
            avaliar={(v) => avaliar("topicos", v)}
          >
            <div className="flex flex-col gap-3 rounded-md border border-input p-2">
              {d.topicos.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5" aria-label="Tópicos">
                  {d.topicos.map((t) => (
                    <li key={t} className="flex items-center gap-1 rounded-sm bg-muted py-0.5 pr-1 pl-2 text-xs">
                      {t}
                      {administrador && (
                        <button type="button" aria-label={`Tirar ${t}`} className="rounded-sm p-0.5 hover:bg-background" onClick={() => muda("topicos", d.topicos.filter((x) => x !== t))}>
                          <X className="size-3" aria-hidden />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-1 text-xs text-muted-foreground">Os assuntos que o público pesquisa e em que a marca quer ser lembrada.</p>
              )}
              {administrador && d.topicos.length < MAX_TOPICOS && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const t = topico.trim().toLowerCase()
                    if (t && !d.topicos.includes(t)) muda("topicos", [...d.topicos, t.slice(0, 60)])
                    setTopico("")
                  }}
                >
                  <Input value={topico} onChange={(e) => setTopico(e.target.value)} placeholder="Digite um tópico e aperte Enter" aria-label="Adicionar tópico" className="h-8 border-transparent shadow-none" />
                </form>
              )}
            </div>
          </CartaoDoResumo>
          {cartao("vantagem", "Vantagem competitiva", false)}
          {cartao("clientesAlvo", "Clientes-alvo", true)}
        </div>
      </div>
      <Rodape
        etapa={1}
        voltar={voltar}
        pular={() => void seguir("pulada")}
        continuar={() => void continuar()}
        ocupado={ocupado}
        aviso={
          falha ? (
            <span role="alert" className="text-destructive">
              {falha}
            </span>
          ) : (
            <span className="text-muted-foreground">Você pode mudar depois em Configurações › Contexto da empresa.</span>
          )
        }
      />
    </div>
  )
}

function CartaoDoResumo({
  titulo,
  meta,
  avaliacao,
  avaliar,
  podeEditar,
  editando,
  editar,
  children,
}: {
  titulo: string
  meta?: string
  avaliacao?: "util" | "nao_util"
  avaliar?: (v: "util" | "nao_util" | undefined) => void
  podeEditar?: boolean
  editando?: boolean
  editar?: () => void
  children: ReactNode
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="font-semibold">{titulo}</CardTitle>
        <CardAction className="flex items-center gap-2">
          {meta && <span className="text-xs text-muted-foreground tabular-nums">{meta}</span>}
          {avaliar && <AnswerFeedback label={`Avaliar: ${titulo}`} value={avaliacao === "nao_util" ? "nao-util" : avaliacao} onChange={(v) => avaliar(v === "nao-util" ? "nao_util" : v)} />}
          {podeEditar && editar && (
            <Button variant={editando ? "secondary" : "ghost"} size={editando ? "xs" : "icon-xs"} onClick={editar} aria-label={editando ? undefined : `Editar ${titulo.toLowerCase()}`}>
              {editando ? "Pronto" : <Pencil />}
            </Button>
          )}
        </CardAction>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** O texto do dossiê como o Ubersuggest mostra: em lista quando vem em linhas (ou separado por vírgula). */
function TextoDoResumo({ texto, lista }: { texto: string | null; lista: boolean }) {
  if (!texto) return <p className="text-muted-foreground">Não informado.</p>
  const linhas = texto
    .split(/\n+/)
    .map((l) => l.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean)
  const itens = lista && linhas.length === 1 && linhas[0].includes(", ") ? linhas[0].split(/,\s+(?:e\s+)?/) : linhas
  if (itens.length > 1) {
    return (
      <ul className="flex list-disc flex-col gap-1 pl-5 marker:text-muted-foreground">
        {itens.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    )
  }
  return <p className="max-w-prose">{itens[0]}</p>
}

// ─── 2 · Concorrentes ──────────────────────────────────────────────────────────────────────────────────────

type Escolha = { dominio: string; nome: string | null; origem: "sugerido" | "manual" | "csv"; palavrasEmComum?: number; trafego?: number }
export type SugestoesDeConcorrentes = { estado: "andando" | "pronta" | "falhou" | "sem_fonte"; lista: SiteSemelhante[]; erro: string | null }

export function EtapaDosConcorrentes({
  empresa,
  mercado,
  sugestoes,
  tentarDeNovo,
  voltar,
  seguir,
}: {
  empresa: EmpresaReal
  mercado: MercadoDaEmpresa
  sugestoes: SugestoesDeConcorrentes
  tentarDeNovo: () => void
  voltar: () => void
  seguir: Seguir
}) {
  const ja = mercado.concorrentes
  const jaDominios = new Set(ja.map((c) => c.dominio))
  const [extras, setExtras] = useState<Escolha[]>([])
  const [escolha, setEscolha] = useState<{ ligados: Set<string>; desligados: Set<string> }>({ ligados: new Set(), desligados: new Set() })
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const linhas: Escolha[] = [
    ...extras,
    ...sugestoes.lista.filter((s) => !jaDominios.has(s.dominio) && s.dominio !== mercado.projeto?.dominio && !extras.some((e) => e.dominio === s.dominio)).map((s) => ({ dominio: s.dominio, nome: null, origem: "sugerido" as const, palavrasEmComum: s.palavrasEmComum, trafego: s.trafego })),
  ]
  // Como o Ubersuggest: os mais parecidos já vêm marcados (os 3 primeiros, quando ainda não há concorrente).
  const sugeridos = linhas.filter((l) => l.origem === "sugerido").map((l) => l.dominio)
  const padrao = new Set(ja.length ? [] : sugeridos.slice(0, 3))
  const marcado = (d: string) => escolha.ligados.has(d) || (padrao.has(d) && !escolha.desligados.has(d))
  const marcados = linhas.filter((l) => marcado(l.dominio))

  const total = ja.length + marcados.length
  const passou = total > MAX_CONCORRENTES
  const marcar = (dominios: string[], v: boolean) =>
    setEscolha(({ ligados, desligados }) => {
      const l = new Set(ligados)
      const d = new Set(desligados)
      for (const x of dominios) {
        if (v) {
          l.add(x)
          d.delete(x)
        } else {
          l.delete(x)
          d.add(x)
        }
      }
      return { ligados: l, desligados: d }
    })
  const alternar = (d: string, v: boolean) => marcar([d], v)
  const todos = linhas.length > 0 && linhas.every((l) => marcado(l.dominio))
  const adicionar = (url: string) => {
    const d = dominioDe(url)
    if (!d) return "Endereço inválido. Use o domínio, como concorrente.com.br."
    if (d === mercado.projeto?.dominio) return "Esse é o seu site."
    if (jaDominios.has(d)) return "Esse concorrente já está na lista."
    setExtras((x) => (x.some((y) => y.dominio === d) ? x : [{ dominio: d, nome: null, origem: "manual" }, ...x]))
    alternar(d, true)
    return null
  }
  const importar = async (f: File) => {
    const lidos = lerCsvDeDominios(await f.text()).filter((l) => !jaDominios.has(l.dominio) && l.dominio !== mercado.projeto?.dominio)
    if (!lidos.length) return setFalha("Nenhum domínio novo no arquivo. Uma coluna com os endereços basta.")
    setFalha(null)
    setExtras((x) => [...lidos.map((l) => ({ dominio: l.dominio, nome: l.nome, origem: "csv" as const })).filter((l) => !x.some((y) => y.dominio === l.dominio)), ...x])
    marcar(
      lidos.map((l) => l.dominio),
      true,
    )
  }
  const continuar = async () => {
    const lista = marcados
    setFalha(null)
    setOcupado(true)
    for (const origem of ["sugerido", "manual", "csv"] as const) {
      const deste = lista.filter((l) => l.origem === origem)
      if (!deste.length) continue
      const r = await adicionarConcorrentes(
        empresa.id,
        deste.map((l) => l.dominio),
        origem,
        deste.map((l) => l.nome),
      )
      if (!r.ok) {
        setOcupado(false)
        return setFalha(textoDaFalha(r.erro))
      }
    }
    await seguir(lista.length || ja.length ? "feita" : "pulada")
    setOcupado(false)
  }

  const COLUNAS = 4
  return (
    <div className="flex flex-col gap-6">
      <TituloDaEtapa titulo="Sites concorrentes" texto="Os sites que disputam as mesmas buscas que o seu no Google. Marque os que importam, digite outros ou importe um CSV." />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Contador n={total} max={MAX_CONCORRENTES} rotulo="concorrentes selecionados" passou={passou} />
          <BotaoDeCsv onArquivo={(f) => void importar(f)} />
        </div>
        {sugestoes.estado === "sem_fonte" && <EstadoDaConsulta erro="mercado_sem_configuracao" enquantoIsso="Enquanto isso, digite os concorrentes que você conhece ou importe um CSV." />}
        {sugestoes.estado === "falhou" && <EstadoDaConsulta erro={sugestoes.erro} tentar={tentarDeNovo} enquantoIsso="Você pode digitar os concorrentes que conhece." />}
        <Card size="sm" className="py-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10">
                  <Checkbox
                    checked={todos}
                    disabled={!linhas.length}
                    onCheckedChange={(v) =>
                      marcar(
                        linhas.map((l) => l.dominio),
                        v === true,
                      )
                    }
                    aria-label="Selecionar todos"
                  />
                </TableHead>
                <TableHead>Concorrente</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Palavras em comum</TableHead>
                <TableHead className="text-right">Tráfego orgânico</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <LinhaDeAdicionar rotulo="Endereço de um concorrente" placeholder="Digite o endereço e aperte Enter" onAdicionar={adicionar} colunas={COLUNAS} />
              {ja.map((c) => (
                <TableRow key={c.id} className="hover:bg-transparent">
                  <TableCell>
                    <Checkbox checked disabled aria-label={`${c.dominio} já acompanhado`} />
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-col">
                      <span className="font-medium">{c.dominio}</span>
                      <span className="text-xs text-muted-foreground">já acompanhado</span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground sm:table-cell">—</TableCell>
                  <TableCell className="text-right text-muted-foreground">—</TableCell>
                </TableRow>
              ))}
              {linhas.map((l, i) => {
                const e = l.origem === "sugerido" ? entrada(i) : null
                return (
                  <TableRow key={l.dominio} className={e?.className} style={e?.style}>
                    <TableCell>
                      <Checkbox checked={marcado(l.dominio)} onCheckedChange={(v) => alternar(l.dominio, v === true)} aria-label={`Selecionar ${l.dominio}`} />
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-col">
                        <a href={`https://${l.dominio}`} target="_blank" rel="noreferrer" className="font-medium break-all hover:underline">
                          {l.dominio}
                        </a>
                        {l.origem !== "sugerido" && <span className="text-xs text-muted-foreground">{l.origem === "csv" ? "do CSV" : "digitado"}</span>}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{l.palavrasEmComum === undefined ? "—" : numero(l.palavrasEmComum)}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.trafego === undefined ? "—" : compacto(l.trafego)}</TableCell>
                  </TableRow>
                )
              })}
              {sugestoes.estado === "andando" && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUNAS}>
                    <span className="flex items-center gap-2 text-muted-foreground" role="status">
                      <BarrasQueSobem />
                      Encontrando os concorrentes certos para o seu negócio…
                    </span>
                  </TableCell>
                </TableRow>
              )}
              {sugestoes.estado === "pronta" && !sugeridos.length && !extras.length && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUNAS} className="text-muted-foreground">
                    O Google ainda não mostra sites disputando as mesmas buscas. Digite os concorrentes que você conhece.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
        {falha && (
          <p role="alert" className="text-sm text-destructive">
            {falha}
          </p>
        )}
      </div>
      <Rodape
        etapa={2}
        voltar={voltar}
        pular={() => void seguir("pulada")}
        continuar={() => void continuar()}
        ocupado={ocupado}
        desabilitado={passou}
        aviso={passou ? <span className="text-destructive">Cabem {MAX_CONCORRENTES} concorrentes por empresa. Desmarque {total - MAX_CONCORRENTES}.</span> : undefined}
      />
    </div>
  )
}

// ─── 3 · Prompts de IA ─────────────────────────────────────────────────────────────────────────────────────

export type SugestoesDePrompts = { estado: "parada" | "andando" | "pronta" | "falhou"; temas: TemaSugerido[]; erro: string | null }

export function EtapaDosPrompts({
  empresa,
  sugestoes,
  sugerir,
  voltar,
  seguir,
  aoAdicionar,
}: {
  empresa: EmpresaReal
  sugestoes: SugestoesDePrompts
  sugerir: () => void
  voltar: () => void
  seguir: Seguir
  aoAdicionar: (n: number) => void
}) {
  const geo = useMonitorDeGeo(empresa.id)
  // O que a pessoa acrescentou (tema novo, pergunta digitada ou do CSV), por cima das sugestões da IA.
  const [acrescimos, setAcrescimos] = useState<TemaSugerido[]>([])
  const [aberto, setAberto] = useState(0)
  const [escolha, setEscolha] = useState<{ ligadas: Set<string>; desligadas: Set<string> }>({ ligadas: new Set(), desligadas: new Set() })
  const [novoTema, setNovoTema] = useState<string | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (sugestoes.estado === "parada") sugerir()
  }, [sugestoes.estado, sugerir])
  const restam = geo.dados ? Math.max(0, geo.dados.limite.limite - geo.dados.limite.usadas) : null

  const temas: TemaSugerido[] = [...sugestoes.temas]
  for (const a of acrescimos) {
    const i = temas.findIndex((t) => t.nome.toLowerCase() === a.nome.toLowerCase())
    if (i < 0) temas.push(a)
    else temas[i] = { ...temas[i], perguntas: [...a.perguntas.filter((q) => !temas[i].perguntas.includes(q)), ...temas[i].perguntas] }
  }
  // Como no Ubersuggest, 2 perguntas sugeridas por tema já vêm marcadas, até o limite que resta no espaço.
  const padrao = new Set(sugestoes.temas.flatMap((t) => t.perguntas.slice(0, 2).map((q) => chave(t.nome, q))).slice(0, restam ?? 0))
  const marcada = (k: string) => escolha.ligadas.has(k) || (padrao.has(k) && !escolha.desligadas.has(k))
  const marcadas = temas.flatMap((t) => t.perguntas.filter((q) => marcada(chave(t.nome, q))).map((q) => ({ tema: t.nome, texto: q })))
  const atual = temas[aberto] ?? null
  const passou = restam !== null && marcadas.length > restam
  const doTema = (t: TemaSugerido) => t.perguntas.filter((q) => marcada(chave(t.nome, q))).length
  const marcar = (ks: string[], v: boolean) =>
    setEscolha(({ ligadas, desligadas }) => {
      const l = new Set(ligadas)
      const d = new Set(desligadas)
      for (const k of ks) {
        if (v) {
          l.add(k)
          d.delete(k)
        } else {
          l.delete(k)
          d.add(k)
        }
      }
      return { ligadas: l, desligadas: d }
    })
  const juntarAoTema = (nome: string, perguntas: string[]) =>
    setAcrescimos((as) => {
      const i = as.findIndex((t) => t.nome.toLowerCase() === nome.toLowerCase())
      if (i < 0) return [...as, { nome, perguntas }]
      return as.map((t, j) => (j === i ? { ...t, perguntas: [...perguntas.filter((q) => !t.perguntas.includes(q)), ...t.perguntas] } : t))
    })
  const indiceDe = (nome: string) => {
    const i = temas.findIndex((t) => t.nome.toLowerCase() === nome.toLowerCase())
    return i < 0 ? temas.length : i
  }
  const adicionarPergunta = (texto: string) => {
    const q = texto.replace(/\s+/g, " ").trim()
    if (q.length < 5) return "Escreva a pergunta inteira."
    const nome = atual?.nome ?? MINHAS
    juntarAoTema(nome, [q])
    if (!atual) setAberto(indiceDe(nome))
    marcar([chave(nome, q)], true)
    return null
  }
  const importar = async (f: File) => {
    const lidas = lerCsv(await f.text())
    if (!lidas.length) return setFalha("Nenhuma pergunta no arquivo. Uma pergunta por linha basta.")
    setFalha(null)
    const porTema = new Map<string, string[]>()
    for (const l of lidas) {
      const nome = l.tema ?? atual?.nome ?? MINHAS
      porTema.set(nome, [...(porTema.get(nome) ?? []), l.texto])
    }
    for (const [nome, qs] of porTema) juntarAoTema(nome, qs)
    marcar(
      [...porTema].flatMap(([nome, qs]) => qs.map((q) => chave(nome, q))),
      true,
    )
  }
  const continuar = async () => {
    const daIa = (m: { tema: string; texto: string }) => sugestoes.temas.some((t) => t.nome === m.tema && t.perguntas.includes(m.texto))
    const itens = marcadas.map((m) => ({ texto: m.texto, tema: m.tema === MINHAS ? null : m.tema, origem: daIa(m) ? ("sugerida" as const) : ("propria" as const) }))
    setFalha(null)
    if (!itens.length) return seguir("pulada")
    setOcupado(true)
    const r = await adicionarPerguntas(empresa.id, itens)
    if (!r.ok) {
      setOcupado(false)
      return setFalha(textoDoErro(r.erro))
    }
    aoAdicionar(r.dados.adicionadas)
    await seguir("feita")
    setOcupado(false)
  }

  const semIa = sugestoes.estado === "falhou" && (sugestoes.erro === "ia_sem_configuracao" || sugestoes.erro === "ia_limite_da_reserva")
  return (
    <div className="flex flex-col gap-6">
      <TituloDaEtapa titulo="Prompts de IA para acompanhar" texto="As perguntas que o seu público faz ao ChatGPT, ao Gemini e ao Google. O Monitor de GEO mostra quando a sua marca aparece nas respostas." />
      {sugestoes.estado === "falhou" && (
        <p role="status" className="mx-auto max-w-prose text-center text-sm text-muted-foreground">
          {textoDoErro(sugestoes.erro ?? "")}{" "}
          {semIa ? (
            <Link to="/integrations?categoria=ia" className={LINK}>
              Conectar a IA
            </Link>
          ) : (
            <button type="button" className={LINK} onClick={sugerir}>
              Tentar de novo
            </button>
          )}{" "}
          Você também pode escrever as suas perguntas.
        </p>
      )}
      {geo.dados && geo.dados.perguntas.length > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          {geo.dados.perguntas.length} {geo.dados.perguntas.length === 1 ? "pergunta já acompanhada" : "perguntas já acompanhadas"} no Monitor de GEO.
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="temas-do-projeto" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="temas-do-projeto" className="text-base font-semibold">
              Temas
            </h2>
            <button type="button" className={cn("text-sm", LINK)} onClick={() => setNovoTema("")}>
              Adicionar tema
            </button>
          </div>
          {novoTema !== null && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const nome = novoTema.replace(/\s+/g, " ").trim().slice(0, 80)
                if (nome) {
                  juntarAoTema(nome, [])
                  setAberto(indiceDe(nome))
                }
                setNovoTema(null)
              }}
            >
              <Input value={novoTema} onChange={(e) => setNovoTema(e.target.value)} placeholder="Nome do tema" aria-label="Nome do tema" autoFocus className="h-8" />
              <Button type="submit" size="sm" variant="outline">
                Adicionar
              </Button>
            </form>
          )}
          {sugestoes.estado === "andando" && !temas.length ? (
            <div className="flex flex-col gap-2" role="status">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <BarrasQueSobem />
                Sugerindo temas e perguntas pelo resumo do negócio…
              </span>
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : temas.length ? (
            <ul className="flex flex-col overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10">
              {temas.map((t, i) => (
                <li key={t.nome} className={cn("border-b border-border last:border-0", entrada(i).className)} style={entrada(i).style}>
                  <button
                    type="button"
                    aria-pressed={i === aberto}
                    onClick={() => setAberto(i)}
                    className={cn("flex w-full items-center justify-between gap-3 px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", i === aberto && "bg-muted")}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm font-medium">{t.nome}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {doTema(t)} de {t.perguntas.length} selecionadas
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section aria-labelledby="perguntas-do-projeto" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="perguntas-do-projeto" className="text-base font-semibold">
              Perguntas{atual && <span className="font-normal text-muted-foreground"> de {atual.nome}</span>}
            </h2>
            <BotaoDeCsv onArquivo={(f) => void importar(f)} />
          </div>
          <Card size="sm" className="py-0">
            <Table>
              <TableBody>
                <LinhaDeAdicionar rotulo="Escreva uma pergunta" placeholder="Digite uma pergunta e aperte Enter" onAdicionar={adicionarPergunta} colunas={2} />
                {atual && atual.perguntas.length > 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell className="w-10">
                      <Checkbox
                        checked={atual.perguntas.every((q) => marcada(chave(atual.nome, q)))}
                        onCheckedChange={(v) =>
                          marcar(
                            atual.perguntas.map((q) => chave(atual.nome, q)),
                            v === true,
                          )
                        }
                        aria-label={`Selecionar todas de ${atual.nome}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">Selecionar todas</TableCell>
                  </TableRow>
                )}
                {atual?.perguntas.map((q, i) => (
                  <TableRow key={q} {...entrada(i)}>
                    <TableCell className="w-10 align-top">
                      <Checkbox checked={marcada(chave(atual.nome, q))} onCheckedChange={(v) => marcar([chave(atual.nome, q)], v === true)} aria-label={q} />
                    </TableCell>
                    <TableCell className="whitespace-normal">{q}</TableCell>
                  </TableRow>
                ))}
                {!atual && sugestoes.estado !== "andando" && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={2} className="whitespace-normal text-muted-foreground">
                      Escreva as perguntas que o seu público faria a uma IA sobre o seu mercado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </section>
      </div>
      {falha && (
        <p role="alert" className="text-sm text-destructive">
          {falha}
        </p>
      )}
      <Rodape
        etapa={3}
        voltar={voltar}
        pular={() => void seguir("pulada")}
        continuar={() => void continuar()}
        ocupado={ocupado}
        desabilitado={passou}
        aviso={
          restam !== null ? (
            <span className={passou ? "text-destructive" : "text-muted-foreground"}>
              {marcadas.length} {marcadas.length === 1 ? "pergunta selecionada" : "perguntas selecionadas"}. {passou ? `Passa do limite: cabem mais ${restam} no espaço de trabalho.` : `Cabem mais ${restam} no espaço de trabalho.`}
            </span>
          ) : undefined
        }
      />
    </div>
  )
}

// ─── 4 · Palavras-chave ────────────────────────────────────────────────────────────────────────────────────

export function EtapaDasPalavras({ empresa, seoLigado, voltar, seguir }: { empresa: EmpresaReal; seoLigado: boolean; voltar: () => void; seguir: Seguir }) {
  const sugeridas = usePalavrasSugeridas(empresa.id, seoLigado)
  const [manuais, setManuais] = useState<string[]>([])
  const [desmarcadas, setDesmarcadas] = useState<Set<string>>(new Set())
  const [extras, setExtras] = useState<Set<string>>(new Set())
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const sugestoes = sugeridas.dados?.sugestoes ?? []
  // Por padrão vão as 25 de maior volume (como o Ubersuggest), mais as digitadas.
  const padrao = new Set(sugestoes.slice(0, 25).map((s) => s.palavra))
  const linhas = [...manuais.map((p) => ({ palavra: p, volume: null as number | null, posicao: null as number | null, origem: "digitada" })), ...sugestoes.filter((s) => !manuais.includes(s.palavra))]
  const marcada = (p: string) => !desmarcadas.has(p) && (manuais.includes(p) || padrao.has(p) || extras.has(p))
  const alternar = (p: string, v: boolean) => {
    setDesmarcadas((d) => {
      const n = new Set(d)
      if (v) n.delete(p)
      else n.add(p)
      return n
    })
    setExtras((d) => {
      const n = new Set(d)
      if (v) n.add(p)
      else n.delete(p)
      return n
    })
  }
  const escolhidas = linhas.filter((l) => marcada(l.palavra)).map((l) => l.palavra)
  const passou = escolhidas.length > MAX_PALAVRAS
  const todas = linhas.length > 0 && linhas.every((l) => marcada(l.palavra))
  const adicionar = (texto: string) => {
    const p = texto.trim().toLowerCase().replace(/\s+/g, " ")
    if (p.length > 120) return "Use até 120 letras."
    if (!manuais.includes(p)) setManuais((m) => [p, ...m])
    alternar(p, true)
    return null
  }
  const importar = async (f: File) => {
    const lidas = (await f.text())
      .split(/\r?\n/)
      .map((l) => l.split(/[;,\t]/)[0].trim().replace(/^"|"$/g, "").toLowerCase())
      .filter((l) => l && l.length <= 120 && !/^(palavra|keyword)/i.test(l))
    if (!lidas.length) return setFalha("Nenhuma palavra no arquivo. Uma por linha basta.")
    setFalha(null)
    setManuais((m) => [...new Set([...lidas, ...m])])
  }
  const continuar = async () => {
    setFalha(null)
    if (!escolhidas.length) return seguir("pulada")
    setOcupado(true)
    const r = await salvarPalavras(empresa.id, escolhidas)
    if (!r.ok) {
      setOcupado(false)
      return setFalha(textoDaFalha(r.erro))
    }
    await seguir("feita")
    setOcupado(false)
  }
  const COLUNAS = 5
  return (
    <div className="flex flex-col gap-6">
      <TituloDaEtapa titulo="Palavras-chave para acompanhar" texto="Revise as palavras em que o seu site aparece e as que trazem visita aos concorrentes. Conferimos a posição do seu site para cada uma, toda semana." />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Contador n={escolhidas.length} max={MAX_PALAVRAS} rotulo="palavras-chave selecionadas" passou={passou} />
          <BotaoDeCsv onArquivo={(f) => void importar(f)} />
        </div>
        {!seoLigado ? (
          <EstadoDaConsulta erro="mercado_sem_configuracao" enquantoIsso="Enquanto isso, digite as palavras que importam para o seu negócio." />
        ) : sugeridas.erro && !sugeridas.dados ? (
          <EstadoDaConsulta erro={sugeridas.erro} tentar={sugeridas.recarregar} enquantoIsso="Você pode digitar as palavras que importam." />
        ) : null}
        <Card size="sm" className="py-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10">
                  <Checkbox
                    checked={todas}
                    disabled={!linhas.length}
                    onCheckedChange={(v) => {
                      if (v === true) {
                        setDesmarcadas(new Set())
                        setExtras(new Set(linhas.map((l) => l.palavra)))
                      } else {
                        setDesmarcadas(new Set(linhas.map((l) => l.palavra)))
                        setExtras(new Set())
                      }
                    }}
                    aria-label="Selecionar todas"
                  />
                </TableHead>
                <TableHead>Palavra-chave</TableHead>
                <TableHead className="text-right">Volume</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Sua posição</TableHead>
                <TableHead className="hidden sm:table-cell">De onde veio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <LinhaDeAdicionar rotulo="Palavra-chave" placeholder="Digite uma palavra-chave e aperte Enter" onAdicionar={adicionar} colunas={COLUNAS} />
              {linhas.map((l, i) => (
                <TableRow key={l.palavra} {...(l.origem === "digitada" ? {} : entrada(i))}>
                  <TableCell>
                    <Checkbox checked={marcada(l.palavra)} onCheckedChange={(v) => alternar(l.palavra, v === true)} aria-label={`Selecionar ${l.palavra}`} />
                  </TableCell>
                  <TableCell className="font-medium whitespace-normal">{l.palavra}</TableCell>
                  <TableCell className="text-right tabular-nums">{numero(l.volume)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">{l.posicao ?? "—"}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{l.origem}</TableCell>
                </TableRow>
              ))}
              {seoLigado && !sugeridas.dados && !sugeridas.erro && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUNAS}>
                    <span className="flex items-center gap-2 text-muted-foreground" role="status">
                      <BarrasQueSobem />
                      Buscando as palavras do seu site e dos concorrentes…
                    </span>
                  </TableCell>
                </TableRow>
              )}
              {sugeridas.dados && linhas.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUNAS} className="whitespace-normal text-muted-foreground">
                    Ainda não achamos palavras para o site. Digite as que importam.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
        {falha && (
          <p role="alert" className="text-sm text-destructive">
            {falha}
          </p>
        )}
      </div>
      <Rodape
        etapa={4}
        voltar={voltar}
        pular={() => void seguir("pulada")}
        continuar={() => void continuar()}
        rotulo="Concluir"
        ocupado={ocupado}
        desabilitado={passou}
        aviso={passou ? <span className="text-destructive">Cabem {MAX_PALAVRAS} palavras por empresa.</span> : undefined}
      />
    </div>
  )
}
