import { ChevronRight, MoreHorizontal, Search } from "lucide-react"
import { Fragment, useMemo, useRef, useState, type FormEvent } from "react"
import { useSearchParams } from "react-router"

import { Panel } from "@/components/domain/panel"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CABECA, PRIMEIRA, ULTIMA } from "@/features/competitors/estilo"
import { Favicon } from "@/features/competitors/favicon"
import { SITE_DO_MOTOR } from "@/features/geo/abas"
import { AreaDoGeo, type ContextoDoGeo } from "@/features/geo/area"
import { DetalheDaPergunta } from "@/features/geo/detalhe-da-pergunta"
import { Celula } from "@/features/geo/resposta"
import type { Avisar } from "@/features/geo/use-nota"
import { ControleSegmentado } from "@/features/performance/components/controle-segmentado"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import type { RespostaDaApi } from "@/lib/conta/api"
import {
  adicionarPerguntas,
  excluirPergunta,
  excluirTema,
  lerCsv,
  MOTORES,
  mudarPergunta,
  NOME_DO_MOTOR,
  renomearTema,
  sugerirPerguntas,
  textoDoErro,
  voltarPerguntas,
  type MonitorDeGeo,
  type Painel,
  type Pergunta,
} from "@/lib/conta/geo"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 17G.1 Perguntas do Monitor de GEO/AEO (PD-220 · PD-118): o resultado e a gestão na mesma aba. Em cima, a lista de
// todas as perguntas por tema, com o interruptor, uma célula por IA da coleta escolhida (✓ cita · − não cita · sem
// IA · tracejado sem coleta) e quem aparece no seu lugar; os filtros "Onde você não aparece" e "Concorrente aparece,
// você não"; a ordem pelo que dá para ganhar; a linha abre o detalhe (17G.2, `?pergunta=`). Embaixo, "Adicionar e
// organizar": os temas, as sugestões da IA (5 por tema, do dossiê e do site), a pergunta própria e o CSV, como a etapa
// "Prompts IA para rastrear" do Ubersuggest. Marcas, IAs e agenda ficam em Configurar. O contador fala da empresa; o
// limite do espaço só aparece perto de acabar. A seleção em lote (a caixa de cada linha e a do cabeçalho, para as
// visíveis) abre a barra Ligar, Desligar, Mover para… e Excluir, com Desfazer na nota.

export function PerguntasDoGeoScreen() {
  return empresaAberta ? <AreaDoGeo empresa={empresaAberta}>{(c) => <AbaPerguntas {...c} />}</AreaDoGeo> : null
}

const SEM_TEMA = "__sem_tema__"

/** Tema na lista: salvo (com id) ou sugerido pela IA (só o nome, até a pessoa adicionar uma pergunta dele). */
type TemaNaLista = { chave: string; id: string | null; nome: string; sugeridas: string[] }

type Filtro = "todas" | "sem_voce" | "concorrente"
type Linha = { q: Pergunta; resultado: Painel["perguntas"][number] | null; ordem: number }

/** 0 concorrente aparece e você não · 1 você não aparece · 2 aparece · 3 sem coleta. */
function ordemDe(r: Linha["resultado"]): number {
  if (!r) return 3
  const estados = Object.values(r.motores)
  const aparece = estados.some((m) => m?.estado === "aparece")
  if (aparece) return 2
  if (estados.some((m) => m?.estado === "nao_aparece" && m.quem.length > 0)) return 0
  if (estados.some((m) => m?.estado === "nao_aparece")) return 1
  return 3
}

function AbaPerguntas({ empresa, dados, recarregar, avisar }: ContextoDoGeo) {
  const [params, setParams] = useSearchParams()
  const [gerenciar, setGerenciar] = useState(dados.perguntas.length === 0)
  const aberta = params.get("pergunta")
  const linhaAberta = dados.painel?.perguntas.find((r) => r.id === aberta) ?? null
  const abrir = (id: string | null) =>
    setParams((atual) => {
      const n = new URLSearchParams(atual)
      if (id) n.set("pergunta", id)
      else n.delete("pergunta")
      return n
    })
  const irParaGerenciar = () => {
    setGerenciar(true)
    requestAnimationFrame(() => document.getElementById("gerenciar")?.scrollIntoView({ behavior: "smooth", block: "start" }))
  }
  return (
    <>
      {dados.perguntas.length > 0 && <Resultados empresa={empresa.id} dados={dados} recarregar={recarregar} avisar={avisar} abrir={abrir} adicionar={irParaGerenciar} />}
      <section id="gerenciar" aria-labelledby="gerenciar-titulo" className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="gerenciar-titulo" className={TIPO.secao}>
            Adicionar e organizar
          </h2>
          {dados.perguntas.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setGerenciar(!gerenciar)} aria-expanded={gerenciar} aria-controls="gerenciar-corpo">
              {gerenciar ? "Fechar" : "Abrir"}
            </Button>
          )}
        </div>
        {gerenciar && (
          <div id="gerenciar-corpo">
            <Perguntas empresa={empresa.id} dados={dados} recarregar={recarregar} avisar={avisar} />
          </div>
        )}
      </section>
      <DetalheDaPergunta dados={dados} linha={linhaAberta} fechar={() => abrir(null)} />
    </>
  )
}

/** A lista do resultado: todas as perguntas, por tema, com o interruptor, as IAs e quem aparece no seu lugar. */
function Resultados({ empresa, dados, recarregar, avisar, abrir, adicionar }: { empresa: string; dados: MonitorDeGeo; recarregar: () => Promise<void>; avisar: Avisar; abrir: (id: string) => void; adicionar: () => void }) {
  const [busca, setBusca] = useState("")
  // `?filtro=sem_voce` chega da manchete da Visão geral (a marca ainda não aparece); vale só na abertura.
  const [params] = useSearchParams()
  const [filtro, setFiltro] = useState<Filtro>(() => {
    const f = params.get("filtro")
    return f === "sem_voce" || f === "concorrente" ? f : "todas"
  })
  const [selecao, setSelecao] = useState<ReadonlySet<string>>(new Set())
  const [emLote, setEmLote] = useState(false)
  const p = dados.painel
  const motores = p ? MOTORES.filter((m) => p.porMotor.some((x) => x.motor === m)) : dados.monitor.motores
  const porId = new Map((p?.perguntas ?? []).filter((r) => r.id).map((r) => [r.id as string, r]))
  const linhas: Linha[] = dados.perguntas.map((q) => {
    const resultado = porId.get(q.id) ?? null
    return { q, resultado, ordem: ordemDe(resultado) }
  })
  const contar = (f: Filtro) => linhas.filter((l) => l.q.ativa && (f === "sem_voce" ? l.ordem <= 1 : f === "concorrente" ? l.ordem === 0 : true)).length
  const termo = busca.trim().toLowerCase()
  const visiveis = linhas
    .filter((l) => (filtro === "sem_voce" ? l.ordem <= 1 : filtro === "concorrente" ? l.ordem === 0 : true))
    .filter((l) => !termo || l.q.texto.toLowerCase().includes(termo))
    .sort((a, b) => Number(b.q.ativa) - Number(a.q.ativa) || a.ordem - b.ordem || a.q.texto.localeCompare(b.q.texto))
  const nomeDoTema = (id: string | null) => dados.temas.find((t) => t.id === id)?.nome ?? ""
  const temas = [...new Set(visiveis.map((l) => nomeDoTema(l.q.tema)))].sort((a, b) => (a || "~").localeCompare(b || "~"))
  const ligadas = linhas.filter((l) => l.q.ativa).length
  // A seleção vale entre filtros e buscas; a pergunta que saiu (excluída em outra aba) sai dela.
  const escolhidas = dados.perguntas.filter((q) => selecao.has(q.id))
  const idsVisiveis = visiveis.map((l) => l.q.id)
  const todasVisiveis = idsVisiveis.length > 0 && idsVisiveis.every((id) => selecao.has(id))
  const algumaVisivel = idsVisiveis.some((id) => selecao.has(id))
  const marcar = (id: string) => setSelecao((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id])))
  const marcarVisiveis = () => setSelecao((s) => (todasVisiveis ? new Set([...s].filter((id) => !idsVisiveis.includes(id))) : new Set([...s, ...idsVisiveis])))
  const nomeDoTemaOuNulo = (id: string | null) => dados.temas.find((t) => t.id === id)?.nome ?? null
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

  /** Aplica a mudança em cada escolhida; a nota diz quantas mudaram e o motivo da primeira que falhou. */
  const aplicar = async (itens: Pergunta[], mudar: (q: Pergunta) => Promise<RespostaDaApi<unknown>>, texto: (n: number) => string, desfazer: (feitas: Pergunta[]) => Promise<unknown>) => {
    if (!itens.length) return
    setEmLote(true)
    const rs = await Promise.all(itens.map(async (q) => ({ q, r: await mudar(q) })))
    const feitas = rs.filter((x) => x.r.ok).map((x) => x.q)
    const erro = rs.map((x) => x.r).find((r) => !r.ok)
    const motivo = erro && !erro.ok ? textoDoErro(erro.erro) : null
    // A nota vem com a lista já mudada.
    await recarregar()
    setEmLote(false)
    setSelecao(new Set())
    if (!feitas.length) avisar(motivo ?? "Nada mudou.")
    else
      avisar(`${texto(feitas.length)}${motivo ? ` ${plural(itens.length - feitas.length, "não mudou", "não mudaram")}: ${motivo}` : ""}`, async () => {
        await desfazer(feitas)
        await recarregar()
      })
  }
  const ligarEmLote = (ativa: boolean) =>
    aplicar(
      escolhidas.filter((q) => q.ativa !== ativa),
      (q) => mudarPergunta(q.id, ativa, q.tema),
      (n) => plural(n, ativa ? "pergunta ligada." : "pergunta desligada.", ativa ? "perguntas ligadas." : "perguntas desligadas."),
      (feitas) => Promise.all(feitas.map((q) => mudarPergunta(q.id, !ativa, q.tema))),
    )
  const moverEmLote = (tema: string | null) =>
    aplicar(
      escolhidas.filter((q) => q.tema !== tema),
      (q) => mudarPergunta(q.id, q.ativa, tema),
      (n) => (tema ? `${plural(n, "pergunta movida", "perguntas movidas")} para “${nomeDoTemaOuNulo(tema)}”.` : `${plural(n, "pergunta tirada", "perguntas tiradas")} do tema.`),
      (feitas) => Promise.all(feitas.map((q) => mudarPergunta(q.id, q.ativa, q.tema))),
    )
  const excluirEmLote = () =>
    aplicar(
      escolhidas,
      (q) => excluirPergunta(q.id),
      (n) => plural(n, "pergunta excluída.", "perguntas excluídas."),
      (feitas) => voltarPerguntas(empresa, feitas.map((q) => ({ texto: q.texto, tema: nomeDoTemaOuNulo(q.tema), origem: q.origem, ativa: q.ativa }))),
    )

  const ligar = async (q: Pergunta, ativa: boolean) => {
    const r = await mudarPergunta(q.id, ativa, q.tema)
    if (!r.ok) avisar(textoDoErro(r.erro))
    else avisar(ativa ? "Pergunta ligada." : "Pergunta desligada.", async () => {
      await mudarPergunta(q.id, !ativa, q.tema)
      await recarregar()
    })
    await recarregar()
  }

  return (
    <section aria-labelledby="resultado-por-pergunta" className="flex flex-col gap-4">
      <h2 id="resultado-por-pergunta" className="sr-only">
        Perguntas
      </h2>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {/* No celular os filtros rolam na própria faixa: a página não rola para o lado. */}
        <div className="max-w-full overflow-x-auto">
        <ControleSegmentado
          rotulo="Filtrar as perguntas"
          valor={filtro}
          aoMudar={setFiltro}
          opcoes={[
            { id: "todas", rotulo: `Todas ${ligadas}` },
            { id: "sem_voce", rotulo: `Onde você não aparece ${contar("sem_voce")}` },
            { id: "concorrente", rotulo: `Concorrente aparece, você não ${contar("concorrente")}` },
          ]}
        />
        </div>
        <span className="ml-auto flex items-center gap-2 max-sm:w-full">
          <span className="relative max-sm:flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Label htmlFor="buscar-pergunta" className="sr-only">
              Buscar pergunta
            </Label>
            <Input id="buscar-pergunta" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar" className="h-8 w-44 pl-8 max-sm:w-full" />
          </span>
          <Button size="sm" onClick={adicionar}>
            Adicionar perguntas
          </Button>
        </span>
      </div>
      <Card className="gap-0 py-0">
        {escolhidas.length > 0 && (
          <div role="toolbar" aria-label="Ações nas perguntas selecionadas" className="flex flex-wrap items-center gap-2 border-b bg-primary-subtle/40 px-4 py-2">
            <span className="mr-1 text-sm font-medium tabular-nums">{plural(escolhidas.length, "selecionada", "selecionadas")}</span>
            <Button size="sm" variant="outline" disabled={emLote || escolhidas.every((q) => q.ativa)} onClick={() => void ligarEmLote(true)}>
              Ligar
            </Button>
            <Button size="sm" variant="outline" disabled={emLote || escolhidas.every((q) => !q.ativa)} onClick={() => void ligarEmLote(false)}>
              Desligar
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button size="sm" variant="outline" disabled={emLote} />}>Mover para…</DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-80 max-w-72 min-w-48 overflow-y-auto">
                {dados.temas.map((t) => (
                  <DropdownMenuItem key={t.id} onClick={() => void moverEmLote(t.id)}>
                    <span className="truncate">{t.nome}</span>
                  </DropdownMenuItem>
                ))}
                {dados.temas.length > 0 && <DropdownMenuSeparator />}
                <DropdownMenuItem onClick={() => void moverEmLote(null)}>Sem tema</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" className="text-bad" disabled={emLote} onClick={() => void excluirEmLote()}>
              Excluir
            </Button>
            <Button size="sm" variant="ghost" className="ml-auto" disabled={emLote} onClick={() => setSelecao(new Set())}>
              Limpar seleção
            </Button>
          </div>
        )}
        {visiveis.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">{termo ? "Nenhuma pergunta com esse texto." : filtro === "concorrente" ? "Nenhuma pergunta em que um concorrente aparece e você não." : "Você aparece em todas as perguntas com resposta."}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(CABECA, PRIMEIRA, "w-10")}>
                  <Checkbox checked={todasVisiveis} indeterminate={algumaVisivel && !todasVisiveis} onCheckedChange={marcarVisiveis} aria-label="Selecionar as perguntas visíveis" />
                </TableHead>
                <TableHead className={cn(CABECA, "w-12")}>
                  <span className="sr-only">Ligada</span>
                </TableHead>
                <TableHead className={CABECA}>Pergunta</TableHead>
                {motores.map((m) => (
                  <TableHead key={m} className={cn(CABECA, "w-14 text-center max-md:hidden")}>
                    <span className="inline-flex items-center justify-center" title={NOME_DO_MOTOR[m]}>
                      <Favicon dominio={SITE_DO_MOTOR[m]} nome={NOME_DO_MOTOR[m]} className="size-4" />
                      <span className="sr-only">{NOME_DO_MOTOR[m]}</span>
                    </span>
                  </TableHead>
                ))}
                <TableHead className={cn(CABECA, ULTIMA, "max-lg:hidden")}>No seu lugar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {temas.map((t) => (
                <Fragment key={t}>
                  {temas.length > 1 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={motores.length + 4} className={cn(PRIMEIRA, "h-8 bg-muted/30 py-1 text-xs font-semibold text-ink-2")}>
                        {t || "Sem tema"}
                      </TableCell>
                    </TableRow>
                  )}
                  {visiveis
                    .filter((l) => nomeDoTema(l.q.tema) === t)
                    .map(({ q, resultado }) => {
                      const quem = resultado ? [...new Set(Object.values(resultado.motores).flatMap((m) => m?.quem ?? []))] : []
                      const respondeu = resultado ? Object.values(resultado.motores).filter((m) => m?.estado === "aparece" || m?.estado === "nao_aparece") : []
                      const aparece = respondeu.filter((m) => m?.estado === "aparece").length
                      return (
                        <TableRow key={q.id} data-state={selecao.has(q.id) ? "selected" : undefined} className={cn("hover:bg-muted/60", !q.ativa && "text-muted-foreground")}>
                          <TableCell className={cn(PRIMEIRA, "w-10")}>
                            <Checkbox checked={selecao.has(q.id)} onCheckedChange={() => marcar(q.id)} aria-label={`Selecionar: ${q.texto}`} />
                          </TableCell>
                          <TableCell className="w-12">
                            <Switch size="sm" checked={q.ativa} onCheckedChange={(v) => void ligar(q, Boolean(v))} aria-label={q.texto} />
                          </TableCell>
                          <TableCell className="py-2.5 whitespace-normal">
                            {resultado ? (
                              <button type="button" onClick={() => abrir(q.id)} className="flex w-full items-center gap-2 rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                                <span className="flex min-w-0 flex-col">
                                  <span>{q.texto}</span>
                                  <span className="text-xs text-muted-foreground md:hidden">{respondeu.length ? `Você em ${aparece} de ${respondeu.length} IAs` : "Sem resposta"}</span>
                                </span>
                                <ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-muted-foreground" />
                              </button>
                            ) : (
                              <span>{q.texto}</span>
                            )}
                          </TableCell>
                          {motores.map((m) => (
                            <TableCell key={m} className="w-14 text-center max-md:hidden">
                              <span className="inline-flex justify-center">
                                <Celula estado={resultado?.motores[m]?.estado ?? null} quem={resultado?.motores[m]?.quem ?? []} />
                              </span>
                            </TableCell>
                          ))}
                          <TableCell className={cn(ULTIMA, "max-w-56 text-[13px]/[18px] whitespace-normal text-ink-2 max-lg:hidden")}>{quem.slice(0, 3).join(", ") || "—"}</TableCell>
                        </TableRow>
                      )
                    })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </section>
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
      title="Temas e sugestões"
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

