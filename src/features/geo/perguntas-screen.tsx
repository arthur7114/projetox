import { ChevronRight, MoreHorizontal } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { Link } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  adicionarPerguntas,
  configurarMonitor,
  excluirMarca,
  excluirPergunta,
  excluirTema,
  lerCsv,
  MOTORES,
  mudarPergunta,
  NOME_DO_MOTOR,
  renomearTema,
  salvarMarca,
  sugerirPerguntas,
  textoDoErro,
  useMonitorDeGeo,
  type Marca,
  type MonitorDeGeo,
  type Motor,
  type Pergunta,
} from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// 17G.1 Perguntas e marcas do Monitor de GEO/AEO (PD-118), como a etapa "Prompts IA para rastrear" do Ubersuggest:
// temas à esquerda e as perguntas do tema à direita, com as sugestões da IA (5 por tema, do dossiê e do site) para
// marcar, a pergunta própria e a importação de CSV; o limite é do espaço de trabalho. Abaixo, as marcas acompanhadas
// (a da empresa e os concorrentes, com apelidos e domínios) e as IAs com a agenda semanal. Brasil e português.

export function PerguntasDoGeoScreen() {
  return empresaAberta ? <PerguntasDaEmpresa empresa={empresaAberta} /> : null
}

const TITULO = "Perguntas e marcas"
const SEM_TEMA = "__sem_tema__"

/** Tema na lista: salvo (com id) ou sugerido pela IA (só o nome, até a pessoa adicionar uma pergunta dele). */
type TemaNaLista = { chave: string; id: string | null; nome: string; sugeridas: string[] }

function PerguntasDaEmpresa({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, carregando, recarregar } = useMonitorDeGeo(empresa.id)
  useAskScreenContext("Monitor de GEO/AEO › Perguntas e marcas", dados ? [`${dados.perguntas.filter((q) => q.ativa).length} perguntas ligadas`] : [])
  if (carregando && !dados)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6" aria-busy="true">
        <h1 className="font-display text-2xl font-semibold">{TITULO}</h1>
        <Skeleton className="h-96" />
      </div>
    )
  if (!dados) return <TelaQueNaoCarregou titulo={TITULO} oque="as perguntas" erro={erro} tentar={recarregar} />
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <nav aria-label="Trilha" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/geo" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Monitor de GEO/AEO
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">
            {TITULO}
          </span>
        </nav>
        <h1 className="font-display text-2xl font-semibold">{TITULO}</h1>
        <p className="text-sm text-muted-foreground">O que o monitor pergunta às IAs toda semana, no Brasil e em português.</p>
      </header>
      <Perguntas empresa={empresa.id} dados={dados} recarregar={recarregar} />
      <Marcas empresa={empresa.id} dados={dados} recarregar={recarregar} />
      <IasEAgenda empresa={empresa.id} dados={dados} recarregar={recarregar} />
    </div>
  )
}

type Props = { empresa: string; dados: MonitorDeGeo; recarregar: () => Promise<void> }

function Perguntas({ empresa, dados, recarregar }: Props) {
  const [sugeridos, setSugeridos] = useState<TemaNaLista[]>([])
  const [aberto, setAberto] = useState<string | null>(null)
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set())
  const [sugerindo, setSugerindo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<{ tom: "erro" | "ok"; texto: string } | null>(null)
  const [salvando, setSalvando] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)

  // Temas salvos (com as sugestões que a IA trouxe para eles) e os sugeridos ainda não salvos.
  const temas: TemaNaLista[] = useMemo(() => {
    const salvos = dados.temas.map((t) => ({ chave: t.id, id: t.id, nome: t.nome, sugeridas: sugeridos.find((s) => s.nome.toLowerCase() === t.nome.toLowerCase())?.sugeridas ?? [] }))
    const novos = sugeridos.filter((s) => !dados.temas.some((t) => t.nome.toLowerCase() === s.nome.toLowerCase()))
    // Sem tema nenhum, "Sem tema" abre: a pergunta própria entra mesmo antes de existir um tema.
    const vazio = !dados.temas.length && !novos.length
    const semTema = vazio || dados.perguntas.some((q) => !q.tema) ? [{ chave: SEM_TEMA, id: null, nome: "Sem tema", sugeridas: [] }] : []
    return [...salvos, ...novos, ...semTema]
  }, [dados.temas, dados.perguntas, sugeridos])
  const atual = temas.find((t) => t.chave === aberto) ?? temas[0] ?? null
  const existentes = new Set(dados.perguntas.map((q) => q.texto.toLowerCase().trim()))
  const restam = dados.limite.limite - dados.limite.usadas
  const passou = marcadas.size > restam

  const doTema = (t: TemaNaLista | null): Pergunta[] => (t ? dados.perguntas.filter((q) => (t.id ? q.tema === t.id : t.chave === SEM_TEMA && !q.tema)) : [])
  const chaveDe = (tema: string, texto: string) => `${tema}\u0000${texto}`

  const sugerir = async (tema?: string) => {
    setSugerindo(tema ?? "todos")
    setAviso(null)
    const r = await sugerirPerguntas(empresa, tema)
    setSugerindo(null)
    if (!r.ok) {
      setAviso({ tom: "erro", texto: textoDoErro(r.erro) })
      return
    }
    const novos = r.dados.temas.map((t) => ({ chave: `novo:${t.nome.toLowerCase()}`, id: null, nome: t.nome, sugeridas: t.perguntas.filter((q) => !existentes.has(q.toLowerCase().trim())) }))
    setSugeridos((antes) => [...antes.filter((a) => !novos.some((n) => n.nome.toLowerCase() === a.nome.toLowerCase())), ...novos])
    if (!tema && novos[0]) {
      const salvo = dados.temas.find((t) => t.nome.toLowerCase() === novos[0].nome.toLowerCase())
      setAberto(salvo?.id ?? novos[0].chave)
    }
  }

  const adicionar = async (itens: { texto: string; tema: string | null; origem: Pergunta["origem"] }[]) => {
    setSalvando(true)
    setAviso(null)
    const r = await adicionarPerguntas(empresa, itens)
    setSalvando(false)
    if (!r.ok) {
      setAviso({ tom: "erro", texto: textoDoErro(r.erro) })
      return false
    }
    const { adicionadas, repetidas } = r.dados
    setAviso({ tom: "ok", texto: `${adicionadas} ${adicionadas === 1 ? "pergunta adicionada" : "perguntas adicionadas"}${repetidas ? `, ${repetidas} já existiam` : ""}.` })
    await recarregar()
    return true
  }

  const adicionarMarcadas = async () => {
    const itens = [...marcadas].map((k) => {
      const [tema, texto] = k.split("\u0000")
      return { texto, tema, origem: "sugerida" as const }
    })
    if (await adicionar(itens)) {
      setSugeridos((s) => s.map((t) => ({ ...t, sugeridas: t.sugeridas.filter((q) => !marcadas.has(chaveDe(t.nome, q))) })))
      setMarcadas(new Set())
    }
  }

  const propria = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const campo = e.currentTarget.elements.namedItem("pergunta") as HTMLInputElement
    const texto = campo.value.replace(/\s+/g, " ").trim()
    if (texto.length < 5) return
    if (await adicionar([{ texto, tema: atual && atual.chave !== SEM_TEMA ? atual.nome : null, origem: "propria" }])) campo.value = ""
  }

  const novoTema = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const campo = e.currentTarget.elements.namedItem("tema") as HTMLInputElement
    const nome = campo.value.replace(/\s+/g, " ").trim().slice(0, 80)
    if (!nome) return
    const chave = dados.temas.find((t) => t.nome.toLowerCase() === nome.toLowerCase())?.id ?? `novo:${nome.toLowerCase()}`
    if (!temas.some((t) => t.chave === chave)) setSugeridos((s) => [...s, { chave, id: null, nome, sugeridas: [] }])
    setAberto(chave)
    campo.value = ""
    void sugerir(nome)
  }

  const importar = async (f: File | undefined) => {
    if (!f) return
    const itens = lerCsv(await f.text())
    if (arquivo.current) arquivo.current.value = ""
    if (!itens.length) {
      setAviso({ tom: "erro", texto: "O arquivo não tem perguntas: uma por linha, ou tema e pergunta em duas colunas." })
      return
    }
    await adicionar(itens.map((i) => ({ ...i, origem: "csv" as const })))
  }

  return (
    <Panel
      title="Perguntas"
      titleId="perguntas"
      meta={
        <span className={cn("tabular-nums", (passou || dados.limite.usadas > dados.limite.limite) && "font-medium text-destructive")}>
          {dados.limite.usadas + marcadas.size} de {dados.limite.limite} ligadas no espaço de trabalho
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => void sugerir()} disabled={!!sugerindo || !dados.ia} aria-busy={sugerindo === "todos"}>
            {sugerindo === "todos" ? "Sugerindo…" : dados.temas.length ? "Sugerir mais temas" : "Sugerir temas e perguntas"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => arquivo.current?.click()} disabled={salvando}>
            Importar CSV
          </Button>
          <input ref={arquivo} type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void importar(e.target.files?.[0])} />
          {!dados.ia && <span className="text-xs text-muted-foreground">Sugestões pedem a IA do espaço (Integrações › Inteligência artificial).</span>}
        </div>
        {aviso && (
          <p role={aviso.tom === "erro" ? "alert" : "status"} className={cn("text-sm", aviso.tom === "erro" ? "text-destructive" : "text-emerald-700")}>
            {aviso.texto}
          </p>
        )}
        {passou && (
          <Alert>
            <AlertDescription>
              Limite de perguntas excedido: cabem mais {Math.max(0, restam)}. Desmarque sugestões ou desligue perguntas antes de adicionar.
            </AlertDescription>
          </Alert>
        )}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-4">
            <h3 className="text-sm font-semibold">Temas</h3>
            {temas.every((t) => t.chave === SEM_TEMA) && <p className="text-sm text-muted-foreground">Nenhum tema ainda. Peça à IA ou crie o primeiro.</p>}
            {temas.length > 0 && (
              <ul className="flex flex-col gap-1" role="list">
                {temas.map((t) => {
                  const ligadas = doTema(t).filter((q) => q.ativa).length
                  const marcadasAqui = t.sugeridas.filter((q) => marcadas.has(chaveDe(t.nome, q))).length
                  return (
                    <li key={t.chave}>
                      <button
                        type="button"
                        onClick={() => setAberto(t.chave)}
                        aria-current={atual?.chave === t.chave ? "true" : undefined}
                        className={cn("flex w-full items-center justify-between gap-2 rounded-[5.2px] px-2.5 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", atual?.chave === t.chave ? "bg-muted font-medium" : "hover:bg-muted/60")}
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate">{t.nome}</span>
                          <span className="text-xs font-normal text-muted-foreground">
                            {t.id || t.chave === SEM_TEMA ? `${ligadas} ${ligadas === 1 ? "ligada" : "ligadas"}` : "sugerido"}
                            {marcadasAqui ? ` · ${marcadasAqui} ${marcadasAqui === 1 ? "marcada" : "marcadas"}` : ""}
                          </span>
                        </span>
                        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            <form onSubmit={novoTema} className="flex gap-2">
              <Label htmlFor="novo-tema" className="sr-only">
                Novo tema
              </Label>
              <Input id="novo-tema" name="tema" placeholder="Novo tema" maxLength={80} className="h-8" />
              <Button type="submit" size="sm" variant="outline">
                Adicionar
              </Button>
            </form>
          </div>
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-8">
            {atual ? (
              <TemaAberto
                tema={atual}
                perguntas={doTema(atual)}
                marcadas={marcadas}
                chaveDe={chaveDe}
                alternar={(k) => setMarcadas((m) => (m.has(k) ? new Set([...m].filter((x) => x !== k)) : new Set([...m, k])))}
                sugerindo={sugerindo === atual.nome}
                podeSugerir={dados.ia && !sugerindo}
                sugerir={() => void sugerir(atual.nome)}
                propria={propria}
                temas={dados.temas}
                recarregar={recarregar}
                salvando={salvando}
                falhar={(t) => setAviso({ tom: "erro", texto: t })}
                aoExcluirTema={() => setAberto(null)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">Escolha um tema para ver as perguntas.</p>
            )}
          </div>
        </div>
        {marcadas.size > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-3">
            <span className="text-sm text-muted-foreground">
              {marcadas.size} {marcadas.size === 1 ? "sugestão marcada" : "sugestões marcadas"}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setMarcadas(new Set())}>
              Desmarcar
            </Button>
            <Button size="sm" onClick={() => void adicionarMarcadas()} disabled={passou || salvando} aria-busy={salvando}>
              {salvando ? "Adicionando…" : `Adicionar ${marcadas.size}`}
            </Button>
          </div>
        )}
      </div>
    </Panel>
  )
}

function TemaAberto(p: {
  tema: TemaNaLista
  perguntas: Pergunta[]
  marcadas: Set<string>
  chaveDe: (tema: string, texto: string) => string
  alternar: (k: string) => void
  sugerindo: boolean
  podeSugerir: boolean
  sugerir: () => void
  propria: (e: FormEvent<HTMLFormElement>) => void
  temas: { id: string; nome: string }[]
  recarregar: () => Promise<void>
  salvando: boolean
  falhar: (t: string) => void
  aoExcluirTema: () => void
}) {
  const [renomeando, setRenomeando] = useState(false)
  const t = p.tema
  const ligar = async (q: Pergunta, ativa: boolean) => {
    const r = await mudarPergunta(q.id, ativa, q.tema)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    await p.recarregar()
  }
  const mover = async (q: Pergunta, tema: string | null) => {
    const r = await mudarPergunta(q.id, q.ativa, tema)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    await p.recarregar()
  }
  const excluir = async (q: Pergunta) => {
    const r = await excluirPergunta(q.id)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    await p.recarregar()
  }
  const renomear = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nome = ((e.currentTarget.elements.namedItem("nome") as HTMLInputElement).value ?? "").trim()
    if (!t.id || !nome) return
    const r = await renomearTema(t.id, nome)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    setRenomeando(false)
    await p.recarregar()
  }
  const apagarTema = async () => {
    if (!t.id) return
    const r = await excluirTema(t.id)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    p.aoExcluirTema()
    await p.recarregar()
  }
  const sugeridas = t.sugeridas
  const todasMarcadas = sugeridas.length > 0 && sugeridas.every((q) => p.marcadas.has(p.chaveDe(t.nome, q)))

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {renomeando ? (
          <form onSubmit={renomear} className="flex gap-2">
            <Label htmlFor="renomear-tema" className="sr-only">
              Nome do tema
            </Label>
            <Input id="renomear-tema" name="nome" defaultValue={t.nome} maxLength={80} className="h-8" autoFocus />
            <Button type="submit" size="sm">
              Salvar
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setRenomeando(false)}>
              Cancelar
            </Button>
          </form>
        ) : (
          <h3 className="text-sm font-semibold">{t.chave === SEM_TEMA ? "Perguntas sem tema" : `Perguntas de “${t.nome}”`}</h3>
        )}
        <div className="flex items-center gap-1">
          {t.chave !== SEM_TEMA && (
            <Button size="sm" variant="outline" onClick={p.sugerir} disabled={!p.podeSugerir} aria-busy={p.sugerindo}>
              {p.sugerindo ? "Sugerindo…" : "Sugerir 5 perguntas"}
            </Button>
          )}
          {t.id && (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`Mais ações do tema ${t.nome}`} />}>
                <MoreHorizontal aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setRenomeando(true)}>Renomear</DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => void apagarTema()}>
                  Excluir o tema e as perguntas dele
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
      <form onSubmit={p.propria} className="flex gap-2">
        <Label htmlFor="pergunta-propria" className="sr-only">
          Escreva uma pergunta
        </Label>
        <Input id="pergunta-propria" name="pergunta" placeholder="Escreva uma pergunta como o cliente faria e aperte Enter" minLength={5} maxLength={300} />
        <Button type="submit" size="default" variant="outline" disabled={p.salvando}>
          Adicionar
        </Button>
      </form>
      {p.perguntas.length > 0 && (
        <ul className="flex flex-col divide-y" aria-label="Perguntas acompanhadas">
          {p.perguntas.map((q) => (
            <li key={q.id} className="flex items-center gap-3 py-2 text-sm">
              <Switch size="sm" checked={q.ativa} onCheckedChange={(v) => void ligar(q, Boolean(v))} aria-label={`${q.ativa ? "Desligar" : "Ligar"}: ${q.texto}`} />
              <span className={cn("min-w-0 flex-1", !q.ativa && "text-muted-foreground")}>{q.texto}</span>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button size="icon-xs" variant="ghost" aria-label={`Mais ações: ${q.texto}`} />}>
                  <MoreHorizontal aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {p.temas
                    .filter((x) => x.id !== q.tema)
                    .slice(0, 8)
                    .map((x) => (
                      <DropdownMenuItem key={x.id} onClick={() => void mover(q, x.id)}>
                        Mover para {x.nome}
                      </DropdownMenuItem>
                    ))}
                  {q.tema && <DropdownMenuItem onClick={() => void mover(q, null)}>Tirar do tema</DropdownMenuItem>}
                  <DropdownMenuItem variant="destructive" onClick={() => void excluir(q)}>
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}
      {sugeridas.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Sugestões da IA</span>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={todasMarcadas}
                onCheckedChange={() => sugeridas.forEach((q) => (todasMarcadas || !p.marcadas.has(p.chaveDe(t.nome, q))) && p.alternar(p.chaveDe(t.nome, q)))}
              />
              Marcar todas
            </label>
          </div>
          <ul className="flex flex-col gap-2">
            {sugeridas.map((q) => {
              const k = p.chaveDe(t.nome, q)
              return (
                <li key={q}>
                  <label className="flex items-start gap-2.5 text-sm">
                    <Checkbox className="mt-0.5" checked={p.marcadas.has(k)} onCheckedChange={() => p.alternar(k)} />
                    <span>{q}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {p.perguntas.length === 0 && sugeridas.length === 0 && !p.sugerindo && <p className="text-sm text-muted-foreground">Nenhuma pergunta neste tema.</p>}
      {p.sugerindo && <Skeleton className="h-32" />}
    </>
  )
}

type Edicao = { marca: Marca | null; nome: string; apelidos: string; dominios: string }

function Marcas({ empresa, dados, recarregar }: Props) {
  const [edicao, setEdicao] = useState<Edicao | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const propria = dados.marcas.find((m) => m.tipo === "propria")
  const concorrentes = dados.marcas.filter((m) => m.tipo === "concorrente")
  useEffect(() => {
    if (window.location.hash === "#marcas") document.getElementById("marcas")?.scrollIntoView()
  }, [])

  const abrir = (m: Marca | null) => {
    setErro(null)
    setEdicao({ marca: m, nome: m?.nome ?? "", apelidos: m?.apelidos.join(", ") ?? "", dominios: m?.dominios.join(", ") ?? "" })
  }
  const lista = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)
  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    if (!edicao) return
    setSalvando(true)
    const r = await salvarMarca(empresa, edicao.marca?.id ?? null, { nome: edicao.nome, apelidos: lista(edicao.apelidos), dominios: lista(edicao.dominios) })
    setSalvando(false)
    if (!r.ok) {
      setErro(r.erro === "dados_invalidos" ? "Confira o nome e os domínios (como marca.com.br)." : textoDoErro(r.erro))
      return
    }
    setEdicao(null)
    await recarregar()
  }
  const tirar = async (m: Marca) => {
    const r = await excluirMarca(m.id)
    if (!r.ok) setErro(textoDoErro(r.erro))
    await recarregar()
  }
  const linha = (m: Marca) => (
    <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">
          {m.nome}
          {m.tipo === "propria" && <span className="ml-2 text-xs font-normal text-muted-foreground">sua marca</span>}
        </span>
        <span className="truncate text-xs text-muted-foreground">{[m.dominios.join(", "), m.apelidos.length ? `também: ${m.apelidos.join(", ")}` : ""].filter(Boolean).join(" · ") || "sem domínio"}</span>
      </span>
      <Button size="xs" variant="ghost" onClick={() => abrir(m)}>
        Editar
      </Button>
      {m.tipo === "concorrente" && (
        <Button size="xs" variant="ghost" onClick={() => void tirar(m)}>
          Tirar
        </Button>
      )}
    </li>
  )

  return (
    <Panel title="Marcas acompanhadas" titleId="marcas" meta={`${concorrentes.length} de 10 concorrentes`}>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">O monitor acha cada marca na resposta pelo nome, pelos outros jeitos de escrever e pelo domínio. Quando a IA cita uma página do domínio, a marca é a fonte.</p>
        <ul className="flex flex-col divide-y">
          {propria && linha(propria)}
          {concorrentes.map(linha)}
        </ul>
        <div>
          <Button size="sm" variant="outline" onClick={() => abrir(null)} disabled={concorrentes.length >= 10}>
            Adicionar concorrente
          </Button>
        </div>
        {erro && !edicao && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
      </div>
      <Dialog open={!!edicao} onOpenChange={(v) => !v && setEdicao(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{edicao?.marca?.tipo === "propria" ? "Sua marca" : edicao?.marca ? "Editar concorrente" : "Novo concorrente"}</DialogTitle>
            <DialogDescription>Separe os apelidos e os domínios por vírgula.</DialogDescription>
          </DialogHeader>
          {edicao && (
            <form onSubmit={salvar} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-nome">Nome</Label>
                <Input id="marca-nome" value={edicao.nome} maxLength={80} required onChange={(e) => setEdicao({ ...edicao, nome: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-apelidos">Outros jeitos de escrever</Label>
                <Input id="marca-apelidos" value={edicao.apelidos} placeholder="Escale, Escale Biz" onChange={(e) => setEdicao({ ...edicao, apelidos: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-dominios">Domínios</Label>
                <Input id="marca-dominios" value={edicao.dominios} placeholder="marca.com.br" onChange={(e) => setEdicao({ ...edicao, dominios: e.target.value })} />
              </div>
              {erro && (
                <p role="alert" className="text-sm text-destructive">
                  {erro}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEdicao(null)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={salvando || !edicao.nome.trim()} aria-busy={salvando}>
                  {salvando ? "Salvando…" : "Salvar"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  )
}

function IasEAgenda({ empresa, dados, recarregar }: Props) {
  const [erro, setErro] = useState<string | null>(null)
  const salvar = async (ativo: boolean, motores: Motor[]) => {
    setErro(null)
    const r = await configurarMonitor(empresa, ativo, motores)
    if (!r.ok) setErro(textoDoErro(r.erro))
    await recarregar()
  }
  const m = dados.monitor
  const alternar = (x: Motor) => {
    const novos = m.motores.includes(x) ? m.motores.filter((y) => y !== x) : [...m.motores, x]
    if (novos.length) void salvar(m.ativo, novos)
  }
  return (
    <Panel title="IAs e agenda" titleId="ias">
      <div className="flex flex-col gap-4 text-sm">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Onde perguntar</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {MOTORES.map((x) => (
              <label key={x} className="flex items-center gap-2">
                <Checkbox checked={m.motores.includes(x)} disabled={m.motores.length === 1 && m.motores.includes(x)} onCheckedChange={() => alternar(x)} />
                {NOME_DO_MOTOR[x]}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">As respostas vêm dos apps, como a pessoa vê, sem login e sem histórico.</p>
        </fieldset>
        <div className="flex items-center gap-3">
          <Switch id="agenda" checked={m.ativo} onCheckedChange={(v) => void salvar(Boolean(v), m.motores)} />
          <Label htmlFor="agenda" className="font-normal">
            Coletar toda segunda-feira às 8h
          </Label>
        </div>
        {erro && (
          <p role="alert" className="text-destructive">
            {erro}
          </p>
        )}
      </div>
    </Panel>
  )
}
