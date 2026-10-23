import { ChevronRight, MoreHorizontal } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { Link } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  adicionarPerguntas,
  configurarMonitor,
  diaDaSemana,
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
  voltarPerguntas,
  type Marca,
  type MonitorDeGeo,
  type Motor,
  type Pergunta,
} from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// 17G.1 Perguntas e marcas do Monitor de GEO/AEO (PD-118 · PD-222), como a etapa "Prompts IA para rastrear" do
// Ubersuggest: temas à esquerda e as perguntas do tema à direita, com as sugestões da IA (5 por tema, do dossiê e do site)
// para marcar, a pergunta própria e a importação de CSV. Abaixo, as marcas acompanhadas (a da empresa, com o domínio do
// site, e os concorrentes, que vêm do Mercado sozinhos) e as IAs com a agenda semanal. Toda escrita confirma na
// StatusNote do cabeçalho; excluir não pergunta e oferece Desfazer por 8 s (DESIGN.md › Row actions). O contador fala da
// empresa; o limite do espaço de trabalho só aparece perto de acabar.

export function PerguntasDoGeoScreen() {
  return empresaAberta ? <PerguntasDaEmpresa empresa={empresaAberta} /> : null
}

const TITULO = "Perguntas e marcas"
const CAMINHO = [{ rotulo: "Monitor de GEO/AEO", para: "/geo" }]
const SEM_TEMA = "__sem_tema__"

/** Tema na lista: salvo (com id) ou sugerido pela IA (só o nome, até a pessoa adicionar uma pergunta dele). */
type TemaNaLista = { chave: string; id: string | null; nome: string; sugeridas: string[] }

/** A confirmação da escrita, com o Desfazer quando há o que desfazer. */
type Nota = { texto: string; desfazer?: () => Promise<void> }
type Avisar = (texto: string, desfazer?: () => Promise<void>) => void

function useNota() {
  const [nota, setNota] = useState<Nota | null>(null)
  const relogio = useRef<number | undefined>(undefined)
  const avisar = useCallback<Avisar>((texto, desfazer) => {
    window.clearTimeout(relogio.current)
    setNota({ texto, desfazer })
    relogio.current = window.setTimeout(() => setNota(null), desfazer ? 8000 : 4000)
  }, [])
  useEffect(() => () => window.clearTimeout(relogio.current), [])
  const limpar = useCallback(() => {
    window.clearTimeout(relogio.current)
    setNota(null)
  }, [])
  return { nota, avisar, limpar }
}

function PerguntasDaEmpresa({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, carregando, recarregar } = useMonitorDeGeo(empresa.id)
  const { nota, avisar, limpar } = useNota()
  const ligadas = dados ? dados.perguntas.filter((q) => q.ativa).length : 0
  useAskScreenContext("Monitor de GEO/AEO › Perguntas e marcas", dados ? [`${ligadas} perguntas ligadas`] : [])
  if (carregando && !dados)
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8" aria-busy="true">
        <CabecalhoDaPagina caminho={CAMINHO} titulo={TITULO} resumo={<Skeleton className="h-4 w-72" />} />
        <Skeleton className="h-96" />
      </div>
    )
  if (!dados) return <TelaQueNaoCarregou titulo={TITULO} oque="as perguntas" erro={erro} tentar={recarregar} />
  const concorrentes = dados.marcas.filter((m) => m.tipo === "concorrente").length
  const resumo = [
    `${ligadas} ${ligadas === 1 ? "pergunta ligada" : "perguntas ligadas"} nesta empresa`,
    `${concorrentes} ${concorrentes === 1 ? "concorrente" : "concorrentes"}`,
    dados.monitor.ativo && dados.monitor.proximaEm ? `próxima coleta ${diaDaSemana(dados.monitor.proximaEm)}` : "agenda desligada",
  ].join(" · ")
  const desfazer = nota?.desfazer
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDaPagina
        className="relative"
        caminho={CAMINHO}
        titulo={TITULO}
        resumo={resumo}
        acoes={
          <StatusNote
            className={cn("max-sm:static max-sm:mt-0 max-sm:w-full max-sm:justify-start", !nota && "max-sm:hidden")}
            message={nota?.texto}
            action={
              desfazer
                ? {
                    label: "Desfazer",
                    onClick: () => {
                      limpar()
                      void desfazer()
                    },
                  }
                : null
            }
          />
        }
      />
      <Perguntas empresa={empresa.id} dados={dados} recarregar={recarregar} avisar={avisar} />
      <Marcas empresa={empresa} dados={dados} recarregar={recarregar} avisar={avisar} />
      <IasEAgenda empresa={empresa.id} dados={dados} recarregar={recarregar} avisar={avisar} />
    </div>
  )
}

type Props = { empresa: string; dados: MonitorDeGeo; recarregar: () => Promise<void>; avisar: Avisar }

function Perguntas({ empresa, dados, recarregar, avisar }: Props) {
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
  const ligadasAqui = dados.perguntas.filter((q) => q.ativa).length
  // O limite é do espaço de trabalho (as empresas somam): só aparece perto de acabar, ou quando a marcação passa.
  const pertoDoLimite = dados.limite.limite > 0 && (dados.limite.usadas + marcadas.size) / dados.limite.limite >= 0.8

  const doTema = (t: TemaNaLista | null): Pergunta[] => (t ? dados.perguntas.filter((q) => (t.id ? q.tema === t.id : t.chave === SEM_TEMA && !q.tema)) : [])
  const chaveDe = (tema: string, texto: string) => `${tema}\u0000${texto}`

  const abrirTema = (chave: string) => {
    setAberto(chave)
    // No celular as perguntas ficam abaixo da lista: sem rolar até elas, o toque no tema parece não fazer nada.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => {
        const alvo = document.getElementById("tema-aberto")
        alvo?.scrollIntoView({ block: "start", behavior: "smooth" })
        alvo?.focus({ preventScroll: true })
      })
    }
  }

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
    abrirTema(chave)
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
        <span className={cn("tabular-nums", (passou || dados.limite.usadas > dados.limite.limite) && "font-medium text-bad")}>
          {ligadasAqui + marcadas.size} {ligadasAqui + marcadas.size === 1 ? "ligada" : "ligadas"} nesta empresa
          {pertoDoLimite && `, cabem mais ${Math.max(0, restam - marcadas.size)} no plano`}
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
          <p role={aviso.tom === "erro" ? "alert" : "status"} className={cn("text-sm", aviso.tom === "erro" ? "text-bad" : "text-good")}>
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
                        onClick={() => abrirTema(t.chave)}
                        aria-current={atual?.chave === t.chave ? "true" : undefined}
                        title={t.nome}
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
                empresa={empresa}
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
                avisar={avisar}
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
  empresa: string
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
  avisar: Avisar
  aoExcluirTema: () => void
}) {
  const [renomeando, setRenomeando] = useState(false)
  const t = p.tema
  const nomeDoTema = (id: string | null) => p.temas.find((x) => x.id === id)?.nome ?? null
  const voltar = async (itens: Pergunta[]) => {
    const r = await voltarPerguntas(p.empresa, itens.map((q) => ({ texto: q.texto, tema: nomeDoTema(q.tema), origem: q.origem, ativa: q.ativa })))
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    await p.recarregar()
  }
  const ligar = async (q: Pergunta, ativa: boolean) => {
    const r = await mudarPergunta(q.id, ativa, q.tema)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    else p.avisar(ativa ? "Pergunta ligada." : "Pergunta desligada.")
    await p.recarregar()
  }
  const mover = async (q: Pergunta, tema: string | null) => {
    const r = await mudarPergunta(q.id, q.ativa, tema)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    else p.avisar(tema ? `Pergunta movida para “${nomeDoTema(tema)}”.` : "Pergunta tirada do tema.")
    await p.recarregar()
  }
  const excluir = async (q: Pergunta) => {
    const r = await excluirPergunta(q.id)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    else p.avisar("Pergunta excluída.", () => voltar([q]))
    await p.recarregar()
  }
  const renomear = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nome = ((e.currentTarget.elements.namedItem("nome") as HTMLInputElement).value ?? "").trim()
    if (!t.id || !nome) return
    const r = await renomearTema(t.id, nome)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    else p.avisar(`Tema renomeado para “${nome}”.`)
    setRenomeando(false)
    await p.recarregar()
  }
  const apagarTema = async () => {
    if (!t.id) return
    const levadas = p.perguntas
    const r = await excluirTema(t.id)
    if (!r.ok) p.falhar(textoDoErro(r.erro))
    else
      p.avisar(
        levadas.length ? `Tema “${t.nome}” excluído com ${levadas.length} ${levadas.length === 1 ? "pergunta" : "perguntas"}.` : `Tema “${t.nome}” excluído.`,
        // O tema volta pelo nome, junto com as perguntas; sem pergunta, não há o que trazer.
        levadas.length ? () => voltar(levadas) : undefined,
      )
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
          <h3 id="tema-aberto" tabIndex={-1} className="scroll-mt-20 text-sm font-semibold outline-none">
            {t.chave === SEM_TEMA ? "Perguntas sem tema" : `Perguntas de “${t.nome}”`}
          </h3>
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
              <DropdownMenuContent align="end" className="min-w-56">
                <DropdownMenuItem onClick={() => setRenomeando(true)}>Renomear</DropdownMenuItem>
                <DropdownMenuSeparator />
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
        <Input id="pergunta-propria" name="pergunta" placeholder="Pergunta como o cliente faria" minLength={5} maxLength={300} />
        <Button type="submit" size="default" variant="outline" disabled={p.salvando}>
          Adicionar
        </Button>
      </form>
      {p.perguntas.length > 0 && (
        <ul className="flex flex-col divide-y" aria-label="Perguntas acompanhadas">
          {p.perguntas.map((q) => {
            const outros = p.temas.filter((x) => x.id !== q.tema)
            return (
              <li key={q.id} className="flex items-center gap-3 py-2 text-sm">
                {/* O nome é a pergunta; ligada ou desligada vem do estado do interruptor. */}
                <Switch size="sm" checked={q.ativa} onCheckedChange={(v) => void ligar(q, Boolean(v))} aria-label={q.texto} />
                <span className={cn("min-w-0 flex-1", !q.ativa && "text-muted-foreground")}>{q.texto}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button size="icon-xs" variant="ghost" aria-label={`Mais ações: ${q.texto}`} />}>
                    <MoreHorizontal aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-48">
                    {outros.length > 0 && (
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>Mover para…</DropdownMenuSubTrigger>
                        <DropdownMenuSubContent className="max-h-80 max-w-72 overflow-y-auto">
                          {outros.map((x) => (
                            <DropdownMenuItem key={x.id} onClick={() => void mover(q, x.id)}>
                              <span className="truncate">{x.nome}</span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    )}
                    {q.tema && <DropdownMenuItem onClick={() => void mover(q, null)}>Tirar do tema</DropdownMenuItem>}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => void excluir(q)}>
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            )
          })}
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

function Marcas({ empresa, dados, recarregar, avisar }: Omit<Props, "empresa"> & { empresa: EmpresaReal }) {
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
    const r = await salvarMarca(empresa.id, edicao.marca?.id ?? null, { nome: edicao.nome, apelidos: lista(edicao.apelidos), dominios: lista(edicao.dominios) })
    setSalvando(false)
    if (!r.ok) {
      setErro(r.erro === "dados_invalidos" ? "Confira o nome e os domínios (como marca.com.br)." : textoDoErro(r.erro))
      return
    }
    avisar(edicao.marca ? `${edicao.nome.trim()} salva.` : `${edicao.nome.trim()} entrou no monitor.`)
    setEdicao(null)
    await recarregar()
  }
  const tirar = async (m: Marca) => {
    const r = await excluirMarca(m.id)
    if (!r.ok) setErro(textoDoErro(r.erro))
    else
      avisar(`${m.nome} saiu do monitor.`, async () => {
        // Volta como concorrente do monitor; o do Mercado continua lá e não entra de novo sozinho.
        const de = await salvarMarca(empresa.id, null, { nome: m.nome, apelidos: m.apelidos, dominios: m.dominios })
        if (!de.ok) setErro(textoDoErro(de.erro))
        await recarregar()
      })
    await recarregar()
  }
  const usarNomeDaEmpresa = async () => {
    if (!propria) return
    const antigo = propria.nome
    const r = await salvarMarca(empresa.id, propria.id, { nome: empresa.nome, apelidos: [...propria.apelidos, antigo], dominios: propria.dominios })
    if (!r.ok) setErro(textoDoErro(r.erro))
    else
      avisar(`Sua marca agora é ${empresa.nome}.`, async () => {
        const de = await salvarMarca(empresa.id, propria.id, { nome: antigo, apelidos: propria.apelidos, dominios: propria.dominios })
        if (!de.ok) setErro(textoDoErro(de.erro))
        await recarregar()
      })
    await recarregar()
  }
  const linha = (m: Marca) => (
    <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">
          {m.nome}
          {m.tipo === "propria" && <span className="ml-2 text-xs font-normal text-muted-foreground">sua marca</span>}
          {m.doMercado && <span className="ml-2 text-xs font-normal text-muted-foreground">do Mercado</span>}
        </span>
        <span className="truncate text-xs text-muted-foreground">{[m.dominios.join(", "), m.apelidos.length ? `também: ${m.apelidos.join(", ")}` : ""].filter(Boolean).join(" · ") || "sem domínio"}</span>
      </span>
      <Button size="xs" variant="ghost" onClick={() => abrir(m)}>
        Editar
      </Button>
      {m.tipo === "concorrente" && (
        <Button size="xs" variant="ghost" onClick={() => void tirar(m)}>
          {m.doMercado ? "Tirar do monitor" : "Tirar"}
        </Button>
      )}
    </li>
  )

  // Prontidão (PD-222): o que falta para a participação e o "seu site como fonte" fazerem sentido.
  const semDominio = propria && propria.dominios.length === 0
  const outroNome = propria && propria.nome.trim().toLowerCase() !== empresa.nome.trim().toLowerCase()

  return (
    <Panel title="Marcas acompanhadas" titleId="marcas" meta={`${concorrentes.length} de 10 concorrentes`}>
      <div className="flex flex-col gap-3">
        {(semDominio || outroNome || concorrentes.length === 0) && (
          <div className="flex flex-col gap-2">
            {outroNome && (
              <Alert>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span>
                    A empresa se chama {empresa.nome}; o monitor procura por {propria.nome}.
                  </span>
                  <Button size="xs" variant="outline" onClick={() => void usarNomeDaEmpresa()}>
                    Usar {empresa.nome}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {semDominio && (
              <Alert>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span>Sem o domínio, o monitor não sabe quando o seu site é a fonte.</span>
                  <Button size="xs" variant="outline" onClick={() => abrir(propria)}>
                    Adicionar domínio
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {concorrentes.length === 0 && (
              <Alert>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span>Sem concorrente, não há participação nem quem aparece no seu lugar.</span>
                  <span className="flex items-center gap-3">
                    <Link to="/competitors" className="text-sm text-link underline-offset-2 hover:underline">
                      Ver no Mercado
                    </Link>
                    <Button size="xs" variant="outline" onClick={() => abrir(null)}>
                      Adicionar concorrente
                    </Button>
                  </span>
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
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
          <p role="alert" className="text-sm text-bad">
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
                <Input id="marca-apelidos" value={edicao.apelidos} placeholder="Ex.: sigla, nome curto" onChange={(e) => setEdicao({ ...edicao, apelidos: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-dominios">Domínios</Label>
                <Input id="marca-dominios" value={edicao.dominios} placeholder="marca.com.br" onChange={(e) => setEdicao({ ...edicao, dominios: e.target.value })} />
              </div>
              {erro && (
                <p role="alert" className="text-sm text-bad">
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

function IasEAgenda({ empresa, dados, recarregar, avisar }: Props) {
  const [erro, setErro] = useState<string | null>(null)
  const salvar = async (ativo: boolean, motores: Motor[], texto: string) => {
    setErro(null)
    const r = await configurarMonitor(empresa, ativo, motores)
    if (!r.ok) setErro(textoDoErro(r.erro))
    else avisar(texto)
    await recarregar()
  }
  const m = dados.monitor
  const alternar = (x: Motor) => {
    const tirando = m.motores.includes(x)
    const novos = tirando ? m.motores.filter((y) => y !== x) : [...m.motores, x]
    if (novos.length) void salvar(m.ativo, novos, `${NOME_DO_MOTOR[x]} ${tirando ? "saiu da" : "entrou na"} coleta.`)
  }
  const umaSo = m.motores.length === 1
  return (
    <Panel title="IAs e agenda" titleId="ias">
      <div className="flex flex-col gap-4 text-sm">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Onde perguntar</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {MOTORES.map((x) => (
              <label key={x} className="flex min-h-6 items-center gap-2">
                <Checkbox checked={m.motores.includes(x)} disabled={umaSo && m.motores.includes(x)} onCheckedChange={() => alternar(x)} />
                {NOME_DO_MOTOR[x]}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            As respostas vêm dos apps, como a pessoa vê, sem login e sem histórico.{umaSo && " Pelo menos uma IA fica marcada."}
          </p>
        </fieldset>
        <div className="flex items-center gap-3">
          <Switch id="agenda" checked={m.ativo} onCheckedChange={(v) => void salvar(Boolean(v), m.motores, v ? "Agenda ligada." : "Agenda desligada.")} />
          <Label htmlFor="agenda" className="font-normal">
            Coletar toda segunda-feira às 8h
          </Label>
        </div>
        {erro && (
          <p role="alert" className="text-bad">
            {erro}
          </p>
        )}
      </div>
    </Panel>
  )
}
