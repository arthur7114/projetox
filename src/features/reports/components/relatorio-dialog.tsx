import { useState } from "react"
import type { DateRange } from "react-day-picker"
import { ptBR } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CamposDaAgenda, CamposDaEntrega } from "@/features/reports/components/agenda-e-entrega"
import { DO_ZERO, MODELOS_DE_RELATORIO, modeloPorId, type ModeloDeRelatorio } from "@/features/reports/modelos"
import { agendaDoRascunho, lerEntrega, rascunhoDaAgenda, rascunhoDaEntrega, type RascunhoDaAgenda, type RascunhoDaEntrega } from "@/features/reports/rascunho"
import type { Peca } from "@/lib/conta/dashboards"
import { useApi, useEntidades } from "@/lib/conta/dados"
import { faixa, hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import {
  criarRelatorio,
  ESCOPOS,
  FOCOS,
  mudarRelatorio,
  PERIODOS,
  proximaPorExtenso,
  rotuloDaSecao,
  rotuloDoEscopo,
  blocosDoDashboard,
  salvarBlocosDoRelatorio,
  salvarLeitor,
  SECOES,
  textoDoErro,
  type Agenda,
  type CamposDoRelatorio,
  type Escopo,
  type Foco,
  type Leitor,
  type Periodo,
  type Relatorio,
  type Secao,
  type TipoDoPeriodo,
} from "@/lib/conta/relatorios"
import type { OrigemDoRelatorio } from "@/lib/report-link"
import { cn } from "@/lib/utils"

/** O rascunho que a conversa com a IA montou (PD-147), para ajustar antes de criar. */
export type RascunhoDaConversa = { nome: string; publico: string; foco: Foco; objetivo: string; escopo: Escopo; secoes: Secao[]; periodo: Exclude<TipoDoPeriodo, "personalizado">; agenda: Agenda | null }

export type ModoDoRelatorio =
  | { tipo: "novo"; origem: OrigemDoRelatorio | null; modelo?: string; rascunho?: RascunhoDaConversa }
  | { tipo: "editar"; relatorio: Relatorio }
  | { tipo: "duplicar"; relatorio: Relatorio }

type Rascunho = {
  nome: string
  escopo: Escopo
  secoes: Secao[]
  /** Campanha de origem (id da Meta Ads); o nome vem da Meta. */
  campanha: { id: string; nome: string | null } | null
  periodo: TipoDoPeriodo
  faixa: DateRange | undefined
  agenda: RascunhoDaAgenda
  entrega: RascunhoDaEntrega
  /** Para quem é (PD-147): vazio no geral. */
  publico: string
  objetivo: string
  foco: Foco
}

const TODOS_OS_MODELOS: ModeloDeRelatorio[] = [...MODELOS_DE_RELATORIO, DO_ZERO]

/** Quem chega com contexto e sem seções válidas na URL. */
const SECOES_PADRAO: Secao[] = ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou"]
/**
 * Vindo de um dashboard ("Enviar como relatório" · PD-070): o relatório leva o dado da Meta Ads nas seções mais perto do
 * que o dashboard mostra, toda segunda às 8h (o dashboard vivo se compartilha pelo link dele, PD-091).
 */
const SECOES_DO_DASHBOARD: Secao[] = ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou", "campanhas"]

/** "AAAA-MM-DD" ↔ data local do calendário. */
const paraData = (dia: string) => new Date(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, Number(dia.slice(8, 10)))
const paraDia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const faixaDoCalendario = (r: DateRange | undefined) => (r?.from ? faixa(paraDia(r.from), paraDia(r.to ?? r.from)) : null)
/** ["a", "b", "c"] → "a, b e c". */
const lista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)

const doModelo = (m: ModeloDeRelatorio): Rascunho => ({
  nome: m.id === DO_ZERO.id ? "" : m.titulo,
  escopo: m.escopo,
  secoes: m.secoes,
  campanha: null,
  periodo: m.periodo,
  faixa: undefined,
  agenda: m.agenda,
  entrega: rascunhoDaEntrega([]),
  publico: m.publico,
  objetivo: m.objetivo,
  foco: m.foco,
})

function rascunhoDe(modo: ModoDoRelatorio, leitor: Leitor | null): Rascunho {
  const semLeitor = { publico: "", objetivo: "", foco: "geral" as Foco }
  if (modo.tipo === "novo") {
    const o = modo.origem
    const c = modo.rascunho
    if (c)
      return { nome: c.nome, escopo: c.escopo, secoes: c.secoes, campanha: null, periodo: c.periodo, faixa: undefined, agenda: rascunhoDaAgenda(c.agenda, true), entrega: rascunhoDaEntrega([]), publico: c.publico, objetivo: c.objetivo, foco: c.foco }
    if (o?.dashboard)
      return { nome: o.nome, escopo: o.escopo, secoes: o.secoes.length ? o.secoes : SECOES_DO_DASHBOARD, campanha: null, periodo: "7d", faixa: undefined, agenda: { freq: "semanal", dia: 1, hora: "08:00" }, entrega: rascunhoDaEntrega([]), ...semLeitor }
    if (o) return { nome: o.nome, escopo: o.escopo, secoes: o.secoes.length ? o.secoes : SECOES_PADRAO, campanha: o.campanha ? { id: o.campanha, nome: null } : null, periodo: "7d", faixa: undefined, agenda: rascunhoDaAgenda(null, true), entrega: rascunhoDaEntrega([]), ...semLeitor }
    return doModelo(modeloPorId(modo.modelo ?? "") ?? DO_ZERO)
  }
  const r = modo.relatorio
  const p = r.periodo
  return {
    nome: modo.tipo === "duplicar" ? `${r.nome} (cópia)`.slice(0, 120) : r.nome,
    escopo: r.escopo ?? "empresa",
    secoes: r.secoes,
    campanha: r.entidade ? { id: r.entidade.id, nome: r.entidade.nome ?? null } : null,
    periodo: p.tipo,
    faixa: p.tipo === "personalizado" ? { from: paraData(p.de), to: paraData(p.ate) } : undefined,
    agenda: rascunhoDaAgenda(r.agenda, true),
    entrega: rascunhoDaEntrega(r.emails),
    publico: leitor?.publico ?? "",
    objetivo: leitor?.objetivo ?? "",
    foco: leitor?.foco ?? "geral",
  }
}

/**
 * Novo relatório, editar e duplicar (contrato 08 · PD-092): três passos, modelo e período, seções, agenda e entrega.
 * Salvar grava no banco; a primeira execução sai pela agenda, ou quando a pessoa pede (sem agenda = Salvos).
 */
export function RelatorioDialog({
  empresa,
  modo,
  emailLigado,
  leitor = null,
  onFechar,
  onSalvo,
}: {
  empresa: string
  modo: ModoDoRelatorio
  emailLigado: boolean
  /** Para quem é o relatório que se edita ou duplica (PD-147). */
  leitor?: Leitor | null
  onFechar: () => void
  onSalvo: (r: Relatorio, criado: boolean) => void
}) {
  const [rascunho, setRascunho] = useState(() => rascunhoDe(modo, leitor))
  const [passo, setPasso] = useState(0)
  const comModelos = modo.tipo === "novo" && !modo.origem && !modo.rascunho
  const [modelo, setModelo] = useState(modo.tipo === "novo" ? (modeloPorId(modo.modelo ?? "")?.id ?? DO_ZERO.id) : DO_ZERO.id)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  /** O servidor recusou um e-mail (`email_invalido`): o erro vai para baixo do campo. */
  const [erroDosEmails, setErroDosEmails] = useState<string | null>(null)
  const [tentou, setTentou] = useState(false)

  // Vindo de um dashboard: o título vem da API de Dashboards e vira o nome enquanto a pessoa não escreveu outro.
  const dashboard = modo.tipo === "novo" ? (modo.origem?.dashboard ?? null) : null
  const { dados: doDashboard } = useApi<{ dashboard: { titulo: string; pecas?: Peca[] } }>(dashboard ? `/api/empresas/${empresa}/dashboards/${encodeURIComponent(dashboard)}` : null)
  const tituloDoDashboard = doDashboard?.dashboard?.titulo?.trim() || null
  // As peças do dashboard viram os blocos do relatório (PD-211): um texto da IA no topo e as peças, na ordem dele.
  const pecasDoDashboard = doDashboard?.dashboard?.pecas ?? []
  const comPecas = !!dashboard && pecasDoDashboard.length > 0
  const [tituloAplicado, setTituloAplicado] = useState<string | null>(null)
  if (tituloDoDashboard && tituloAplicado !== tituloDoDashboard) {
    setTituloAplicado(tituloDoDashboard)
    if (!rascunho.nome.trim()) setRascunho((r) => ({ ...r, nome: tituloDoDashboard.slice(0, 120) }))
  }

  // O nome da campanha de origem vem da Meta Ads (13 meses de histórico cabem nos 400 dias da leitura).
  const hoje = hojeEmBrasilia()
  const ontem = somarDias(hoje, -1)
  const semNome = rascunho.campanha && !rascunho.campanha.nome ? rascunho.campanha.id : undefined
  const { dados: daMeta } = useEntidades(empresa, "campanha", somarDias(ontem, -399), ontem, "nenhum", { id: semNome }, !!semNome)
  const nomeDaCampanha = rascunho.campanha?.nome ?? daMeta?.linhas.find((l) => l.id === rascunho.campanha?.id)?.nome ?? null

  const mudar = (d: Partial<Rascunho>) => setRascunho((r) => ({ ...r, ...d }))
  const escolherModelo = (id: string) => {
    const m = TODOS_OS_MODELOS.find((x) => x.id === id)
    if (!m) return
    setModelo(m.id)
    setRascunho((r) => {
      // O nome e o leitor só trocam enquanto a pessoa não escreveu outro.
      const intocado = !r.nome.trim() || TODOS_OS_MODELOS.some((x) => x.titulo === r.nome)
      const leitorIntocado = !r.publico.trim() || TODOS_OS_MODELOS.some((x) => x.publico === r.publico)
      return {
        ...r,
        nome: intocado ? (m.id === DO_ZERO.id ? "" : m.titulo) : r.nome,
        escopo: m.escopo,
        secoes: m.secoes,
        periodo: m.periodo,
        agenda: m.agenda,
        ...(leitorIntocado ? { publico: m.publico, objetivo: m.objetivo, foco: m.foco } : {}),
      }
    })
  }
  const alternar = (s: Secao) => mudar({ secoes: rascunho.secoes.includes(s) ? rascunho.secoes.filter((x) => x !== s) : [...rascunho.secoes, s] })

  const entrega = lerEntrega(rascunho.entrega)
  const periodoOk = rascunho.periodo !== "personalizado" || !!rascunho.faixa?.from
  const erros = [
    passo === 0 && !rascunho.nome.trim() ? "Dê um nome ao relatório." : null,
    passo === 0 && !periodoOk ? "Escolha o primeiro e o último dia no calendário." : null,
    passo === 1 && !rascunho.secoes.length ? "Escolha ao menos uma seção." : null,
    passo === 2 ? entrega.erro : null,
  ].filter((x): x is string => !!x)

  const periodo = (): Periodo => {
    if (rascunho.periodo !== "personalizado") return { tipo: rascunho.periodo }
    const de = paraDia(rascunho.faixa!.from!)
    return { tipo: "personalizado", de, ate: paraDia(rascunho.faixa!.to ?? rascunho.faixa!.from!) }
  }
  const agenda = agendaDoRascunho(rascunho.agenda)

  const enviar = async () => {
    setTentou(true)
    if (erros.length || salvando) return
    if (passo < 2) {
      setPasso(passo + 1)
      setTentou(false)
      return
    }
    const campos: CamposDoRelatorio = {
      nome: rascunho.nome.trim(),
      escopo: rascunho.escopo,
      // Na ordem fixa do corpo, como o servidor monta.
      secoes: SECOES.map((s) => s.id).filter((s) => rascunho.secoes.includes(s)),
      entidade: rascunho.campanha ? { nivel: "campanha", id: rascunho.campanha.id, ...(nomeDaCampanha ? { nome: nomeDaCampanha.slice(0, 200) } : {}) } : null,
      periodo: periodo(),
      instrucao: null,
      agenda,
      emails: entrega.emails,
    }
    setSalvando(true)
    setErro(null)
    setErroDosEmails(null)
    const r = modo.tipo === "editar" ? await mudarRelatorio(empresa, modo.relatorio.id, campos) : await criarRelatorio(empresa, "relatorio", campos)
    if (!r.ok) {
      setSalvando(false)
      return r.erro === "email_invalido" ? setErroDosEmails(textoDoErro(r.erro)) : setErro(textoDoErro(r.erro))
    }
    if (!r.dados?.relatorio) {
      setSalvando(false)
      return setErro(textoDoErro("erro_interno"))
    }
    // Para quem é (PD-147): grava com o relatório; público vazio tira o que havia.
    const publico = rascunho.publico.trim()
    if (publico || leitor) {
      const l = await salvarLeitor(empresa, r.dados.relatorio.id, { publico, objetivo: rascunho.objetivo.trim() || null, foco: publico ? rascunho.foco : "geral" })
      if (!l.ok) console.error("relatórios: leitor", l.erro)
    }
    if (comPecas && modo.tipo !== "editar") {
      const b = await salvarBlocosDoRelatorio(empresa, r.dados.relatorio.id, blocosDoDashboard(pecasDoDashboard))
      if (!b.ok) console.error("relatórios: blocos do dashboard", b.erro)
    }
    setSalvando(false)
    onSalvo(r.dados.relatorio, modo.tipo !== "editar")
  }

  const titulo = modo.tipo === "editar" ? "Editar relatório" : modo.tipo === "duplicar" ? "Duplicar relatório" : "Novo relatório"
  const passos = [comModelos ? "Modelo, escopo e período" : "Escopo e período", comPecas ? "Blocos" : "Seções", "Agenda e entrega"]
  const rotuloDoPeriodoEscolhido = rascunho.periodo === "personalizado" ? (faixaDoCalendario(rascunho.faixa) ?? "personalizado") : (PERIODOS.find((p) => p.id === rascunho.periodo)?.rotulo ?? "").toLowerCase()
  const sobre = rascunho.campanha ? `${nomeDaCampanha ?? "campanha da Meta Ads"} (campanha)` : rascunho.escopo === "midia" ? "mídia paga" : "a empresa toda"
  const primeira = proximaPorExtenso(agenda)

  return (
    <Dialog open onOpenChange={(v) => !v && onFechar()}>
      {/* Com os modelos o passo 1 fica alto: em tela baixa o diálogo rola em vez de cortar o rodapé. */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {titulo} · passo {passo + 1} de 3
          </DialogTitle>
          <DialogDescription aria-live="polite">{passos[passo]}</DialogDescription>
        </DialogHeader>
        <form
          id="form-relatorio"
          noValidate
          className="flex flex-col gap-3 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void enviar()
          }}
        >
          {passo === 0 && (
            <div className="flex flex-col gap-4">
              {comModelos && (
                <div className="flex flex-col gap-1.5">
                  <span id="rel-modelo" className="text-xs text-muted-foreground">
                    Começar de
                  </span>
                  <RadioGroup value={modelo} onValueChange={(v) => escolherModelo(String(v))} aria-labelledby="rel-modelo" className="gap-0 divide-y divide-border/70 rounded-xl border">
                    {TODOS_OS_MODELOS.map((m) => {
                      const id = `rel-modelo-${m.id}`
                      return (
                        <div key={m.id} className="flex items-start gap-3 px-3 py-2">
                          <RadioGroupItem value={m.id} id={id} aria-describedby={`${id}-nota`} className="mt-0.5" />
                          <span className="flex min-w-0 flex-col">
                            <Label htmlFor={id} className="leading-snug">
                              {m.titulo}
                            </Label>
                            <span id={`${id}-nota`} className="text-xs text-muted-foreground">
                              {m.descricao}
                            </span>
                          </span>
                        </div>
                      )
                    })}
                  </RadioGroup>
                </div>
              )}
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
                <Label htmlFor="rel-nome" className="text-muted-foreground">
                  Nome
                </Label>
                <Input id="rel-nome" value={rascunho.nome} maxLength={120} onChange={(e) => mudar({ nome: e.target.value })} placeholder="Ex.: Executivo semanal" autoFocus={!comModelos} aria-invalid={(tentou && !rascunho.nome.trim()) || undefined} />
                {dashboard && (
                  <>
                    <span className="self-start text-muted-foreground">A partir de</span>
                    <span className="flex min-w-0 flex-col text-sm">
                      <span className="truncate">{tituloDoDashboard ? `Dashboard ${tituloDoDashboard}` : "Um dashboard"}</span>
                      <span className="text-xs text-muted-foreground">
                        {comPecas
                          ? `O relatório leva as ${pecasDoDashboard.length} peças dele e um texto da IA que lê o período; o dashboard vivo se compartilha pelo link dele.`
                          : "O relatório leva o dado da Meta Ads nas seções do passo 2; o dashboard vivo se compartilha pelo link dele."}
                      </span>
                    </span>
                  </>
                )}
                {rascunho.campanha && (
                  <>
                    <span className="text-muted-foreground">Sobre</span>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
                      <span className="min-w-0 truncate">{nomeDaCampanha ?? "Campanha da Meta Ads"} (campanha)</span>
                      <button type="button" className="text-xs text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground" onClick={() => mudar({ campanha: null })}>
                        Usar a empresa toda
                      </button>
                    </span>
                  </>
                )}
                <Label htmlFor="rel-publico" className="text-muted-foreground">
                  Para quem
                </Label>
                <Input id="rel-publico" value={rascunho.publico} maxLength={80} onChange={(e) => mudar({ publico: e.target.value })} placeholder="Ex.: Diretoria, analista de criativos" aria-describedby="rel-publico-nota" />
                <span aria-hidden />
                <span id="rel-publico-nota" className="-mt-2 text-xs text-muted-foreground">
                  {rascunho.publico.trim() ? "A IA abre o relatório com a leitura para quem lê." : "Opcional: com quem lê, a IA dirige a leitura a essa pessoa."}
                </span>
                {rascunho.publico.trim() && (
                  <>
                    <Label htmlFor="rel-objetivo" className="text-muted-foreground">
                      O que transmitir
                    </Label>
                    <Input id="rel-objetivo" value={rascunho.objetivo} maxLength={400} onChange={(e) => mudar({ objetivo: e.target.value })} placeholder="Ex.: se o mês fecha na meta" />
                    <Label htmlFor="rel-foco" className="text-muted-foreground">
                      Olhar para
                    </Label>
                    <Select value={rascunho.foco} onValueChange={(v) => mudar({ foco: (v ?? "geral") as Foco })}>
                      <SelectTrigger id="rel-foco" className="w-full">
                        <SelectValue>{(v: string) => FOCOS.find((f) => f.id === v)?.rotulo ?? v}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {FOCOS.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.rotulo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                )}
                <Label htmlFor="rel-escopo" className="text-muted-foreground">
                  Escopo
                </Label>
                <Select value={rascunho.escopo} onValueChange={(v) => mudar({ escopo: (v ?? "empresa") as Escopo })}>
                  <SelectTrigger id="rel-escopo" className="w-full">
                    <SelectValue>{(v: string) => rotuloDoEscopo(v as Escopo)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ESCOPOS.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {/* O período é relativo ao dia em que roda (Reportei · DashThis): "últimos 7 dias" de cada segunda. */}
                <Label htmlFor="rel-periodo" className="text-muted-foreground">
                  Período
                </Label>
                <Select value={rascunho.periodo} onValueChange={(v) => mudar({ periodo: (v ?? "7d") as TipoDoPeriodo })}>
                  <SelectTrigger id="rel-periodo" className="w-full">
                    <SelectValue>{(v: string) => (v === "personalizado" && faixaDoCalendario(rascunho.faixa) ? `Personalizado: ${faixaDoCalendario(rascunho.faixa)}` : (PERIODOS.find((p) => p.id === v)?.rotulo ?? v))}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PERIODOS.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {rascunho.periodo === "personalizado" ? (
                <div className="flex flex-col items-start gap-1">
                  <span className="text-xs text-muted-foreground">{faixaDoCalendario(rascunho.faixa) ? `De ${faixaDoCalendario(rascunho.faixa)}. Sempre as mesmas datas.` : "Escolha o primeiro e o último dia."}</span>
                  <Calendar
                    mode="range"
                    locale={ptBR}
                    defaultMonth={rascunho.faixa?.from ?? paraData(ontem)}
                    selected={rascunho.faixa}
                    onSelect={(faixa) => mudar({ faixa })}
                    // Só dias fechados, nos 13 meses que a Meta Ads guarda.
                    disabled={{ before: paraData(somarDias(ontem, -394)), after: paraData(ontem) }}
                    className="rounded-xl border"
                  />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {rascunho.periodo === "ontem"
                    ? "O dia anterior a cada execução."
                    : rascunho.periodo === "7d"
                      ? "Os 7 dias antes de cada execução, comparados com os 7 anteriores."
                      : rascunho.periodo === "mes_atual"
                        ? "Do dia 1 até a véspera de cada execução, comparado com o mesmo trecho do mês anterior."
                        : "O mês que fechou antes de cada execução, comparado com o anterior a ele."}
                </p>
              )}
            </div>
          )}
          {passo === 1 && comPecas && (
            <div className="flex flex-col gap-2 text-sm">
              <p className="text-xs text-muted-foreground">O relatório leva, nesta ordem:</p>
              <ol className="flex flex-col divide-y divide-border/70 rounded-md border border-border/70" aria-label="Blocos do relatório">
                <li className="px-3 py-2">
                  Texto da IA que lê o período <span className="text-xs text-muted-foreground">· escrito a cada envio</span>
                </li>
                {pecasDoDashboard.slice(0, 19).map((p) => (
                  <li key={p.id} className="truncate px-3 py-2" title={p.titulo}>
                    {p.titulo}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {passo === 1 && !comPecas && (
            <fieldset className="flex flex-col gap-1.5">
              {/* Contagem só com seção escolhida (zero não aparece). */}
              <legend className="pb-1.5 text-xs text-muted-foreground">
                Seções incluídas{rascunho.secoes.length > 0 && ` · ${rascunho.secoes.length} ${rascunho.secoes.length === 1 ? "escolhida" : "escolhidas"}`}
              </legend>
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {SECOES.map((s) => {
                  const ligada = rascunho.secoes.includes(s.id)
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => alternar(s.id)}
                        aria-pressed={ligada}
                        className={cn(
                          "flex h-full w-full flex-col gap-0.5 rounded-md border px-2.5 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          // Borda do estado desligado precisa ser perceptível: a hairline padrão dá 1,23:1.
                          ligada ? "border-foreground bg-muted" : "border-brand-slate/60"
                        )}
                      >
                        <span className={cn("text-sm", ligada ? "font-medium" : "text-foreground/85")}>{s.rotulo}</span>
                        <span className="text-xs text-muted-foreground">{s.nota}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p className="pt-1 text-xs text-muted-foreground">Produtos e Funil entram quando houver loja conectada.</p>
            </fieldset>
          )}
          {passo === 2 && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
                <CamposDaAgenda id="rel-agenda" valor={rascunho.agenda} onChange={(agenda) => mudar({ agenda })} semAgenda />
              </div>
              <CamposDaEntrega
                id="rel-entrega"
                valor={rascunho.entrega}
                onChange={(entrega) => {
                  setErroDosEmails(null)
                  mudar({ entrega })
                }}
                emailLigado={emailLigado}
                erro={(tentou ? entrega.erro : null) ?? erroDosEmails}
                semAgenda={!agenda}
              />
              {/* O passo 3 resume o que foi escolhido nos passos 1 e 2. */}
              <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{rascunho.nome.trim() || "Sem nome"}</span>, {sobre}, {rotuloDoPeriodoEscolhido}
                {rascunho.publico.trim() ? `, para ${rascunho.publico.trim()}` : ""}.{" "}
                {comPecas ? `Blocos: texto da IA e ${pecasDoDashboard.length} peças do dashboard.` : `Seções: ${lista(rascunho.secoes.map(rotuloDaSecao)) || "nenhuma"}.`}{" "}
                {primeira ? `${modo.tipo === "editar" ? "Próxima" : "Primeira"} execução ${primeira}.` : "Sem agenda: fica em Salvos e gera quando você pedir."}
              </p>
            </div>
          )}
          {/* O erro dos e-mails fica embaixo do campo; os outros, aqui. */}
          {tentou && erros.length > 0 && passo < 2 && (
            <p role="alert" className="text-xs text-destructive">
              {erros[0]}
            </p>
          )}
          {erro && (
            <p role="alert" className="text-xs text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          {passo > 0 ? (
            <Button variant="ghost" onClick={() => setPasso(passo - 1)} disabled={salvando}>
              Voltar
            </Button>
          ) : (
            <Button variant="ghost" onClick={onFechar}>
              Cancelar
            </Button>
          )}
          {/* Sempre habilitado: o erro do passo aparece ao tentar (`disabled` tirava o botão do Tab e não dizia o quê). */}
          <Button type="submit" form="form-relatorio" disabled={salvando}>
            {passo < 2 ? "Avançar" : salvando ? "Salvando…" : modo.tipo === "novo" ? "Criar relatório" : modo.tipo === "duplicar" ? "Criar cópia" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
