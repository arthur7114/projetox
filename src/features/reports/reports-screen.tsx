import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useSearchParams } from "react-router"

import { CreditsNote } from "@/components/domain/credits-note"
import { ScheduledList, ScheduledRow } from "@/components/domain/scheduled-row"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { FaixaDaFonte, LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { frescorDaFonte, temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { AcoesDaLinha } from "@/features/reports/components/acoes-da-linha"
import { ExecucaoDialog } from "@/features/reports/components/execucao-dialog"
import { Historico } from "@/features/reports/components/historico"
import { RelatorioDialog, type ModoDoRelatorio } from "@/features/reports/components/relatorio-dialog"
import { SavedList, SavedRow } from "@/features/reports/components/saved-row"
import { ResumoDialog, type ModoDoResumo } from "@/features/routines/resumo-dialog"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { renovaEm, useIa } from "@/lib/conta/ia"
import {
  enviarTeste,
  excluirRelatorio,
  gerarRelatorio,
  mudarRelatorio,
  quando,
  rotuloDaAgenda,
  rotuloDoPeriodo,
  textoDoErro,
  useExecucoes,
  useRelatorios,
  type Execucao,
  type Relatorio,
} from "@/lib/conta/relatorios"
import { lerOrigem } from "@/lib/report-link"
import { cn } from "@/lib/utils"

type Aba = "agendados" | "salvos" | "resumos" | "historico"
const ABAS: Aba[] = ["agendados", "salvos", "resumos", "historico"]

/** Parâmetros que abrem um diálogo na chegada e saem da URL em seguida. */
const DE_CHEGADA = ["novo", "nome", "escopo", "secoes", "entidade", "dashboard", "nova"]

/** Destinatários separados por vírgula; a linha quebra entre endereços, nunca no meio de um. */
function Destinatarios({ emails }: { emails: string[] }) {
  return (
    <>
      {emails.map((e, i) => (
        <Fragment key={e}>
          {i > 0 && ", "}
          <span className="inline-block max-w-full truncate align-bottom">{e}</span>
        </Fragment>
      ))}
    </>
  )
}

/** Botão com o nome do relatório: abre a última execução. */
function NomeQueAbre({ nome, onAbrir }: { nome: string; onAbrir: () => void }) {
  return (
    <button type="button" onClick={onAbrir} className="-mx-1 min-h-6 rounded-sm px-1 text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
      {nome}
    </button>
  )
}

/** O que o relatório cobre: "Empresa, últimos 7 dias · 5 seções" ou "Implantes (campanha), mês atual · 1 seção". */
function cobre(r: Relatorio): string {
  const sobre = r.entidade ? `${r.entidade.nome ?? "Campanha"} (campanha)` : r.escopo === "midia" ? "Mídia paga" : "Empresa"
  const periodo = r.periodo.tipo === "personalizado" ? rotuloDoPeriodo(r.periodo) : rotuloDoPeriodo(r.periodo).toLowerCase()
  return `${sobre}, ${periodo} · ${r.secoes.length} ${r.secoes.length === 1 ? "seção" : "seções"}`
}

/** O período do resumo da IA na frase: "dados de ontem" · "dados dos últimos 7 dias" · "dados do mês atual". */
const dadosDe = (p: Relatorio["periodo"]) =>
  p.tipo === "ontem" ? "dados de ontem" : p.tipo === "7d" ? "dados dos últimos 7 dias" : p.tipo === "personalizado" ? `dados de ${rotuloDoPeriodo(p)}` : `dados do ${rotuloDoPeriodo(p).toLowerCase()}`

/** A última execução na coluna "Última": "hoje" · "13 out, com erro". */
function ultimaDe(r: Relatorio): string {
  if (!r.ultima) return "—"
  const sufixo = { ok: "", erro: ", com erro", sem_saldo: ", sem créditos", rodando: ", gerando" }[r.ultima.estado]
  return `${quando(r.ultima.iniciadaEm, false)}${sufixo}`
}

function Vazio({ titulo, texto, acao }: { titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      <span className="font-medium">{titulo}</span>
      <span className="text-muted-foreground">{texto}</span>
      {acao}
    </div>
  )
}

function Carregando() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

// 08 Relatórios (screen-contracts.md › 08 · PD-066 · PD-092 · Q39 A). Relatórios gerados no servidor do dado da Meta
// Ads e guardados como retrato; Resumos da IA que rodam o Perguntar à IA com uma instrução. Agenda no banco, entrega no
// aplicativo sempre e por e-mail quando configurado. Quatro abas: Agendados, Salvos, Resumos da IA e Histórico.
export function ReportsScreen() {
  const empresa = empresaAberta
  if (!empresa) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <h1 className="font-display text-2xl font-semibold">Relatórios</h1>
        <p className="text-sm text-muted-foreground">Abra uma empresa para ver e criar relatórios.</p>
      </div>
    )
  }
  return <Relatorios empresa={empresa} />
}

function Relatorios({ empresa }: { empresa: EmpresaReal }) {
  const [params, setParams] = useSearchParams()
  const lista = useRelatorios(empresa.id)
  const historico = useExecucoes(empresa.id)
  const ia = useIa(empresa.id)
  const { dados: fontes } = useConexoes(empresa.id)
  const meta = fontes?.conexoes.find((c) => c.fonte === "meta_ads")

  const relatorios = lista.dados?.relatorios ?? []
  const agendados = relatorios.filter((r) => r.tipo === "relatorio" && r.agenda)
  const salvos = relatorios.filter((r) => r.tipo === "relatorio" && !r.agenda)
  const resumos = relatorios.filter((r) => r.tipo === "resumo_ia")
  const execucoes = historico.dados?.execucoes ?? []
  const emailLigado = lista.dados?.email ?? false
  const custo = lista.dados?.custoDoResumo ?? 1
  const saldo = ia.dados?.saldo ?? null

  // ─── Aba (na URL, para o voltar do navegador) ──────────────────────────────────────────────────────────────
  const abaDaUrl = params.get("aba") as Aba | null
  const abaPadrao: Aba = agendados.length ? "agendados" : salvos.length ? "salvos" : resumos.length ? "resumos" : execucoes.length ? "historico" : "agendados"
  const aba: Aba = abaDaUrl && ABAS.includes(abaDaUrl) ? abaDaUrl : abaPadrao
  const trocarAba = useCallback(
    (a: Aba) =>
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.set("aba", a)
          return p
        },
        { replace: true }
      ),
    [setParams]
  )

  // ─── Diálogos ──────────────────────────────────────────────────────────────────────────────────────────────
  // `?novo=1` (paleta, campanha, achado, agente, dashboard · `reportLink`) abre o Novo relatório com o contexto;
  // `?nova=1` (paleta, o antigo /routines) abre o Novo resumo da IA. A URL é limpa em seguida. Cada chegada abre uma
  // vez, inclusive pela paleta (⌘K) com a tela já aberta: a chegada é lida a cada mudança da URL, não só na montagem.
  const [relatorioAberto, setRelatorioAberto] = useState<{ modo: ModoDoRelatorio; chave: number } | null>(null)
  const [resumoAberto, setResumoAberto] = useState<{ modo: ModoDoResumo; chave: number } | null>(null)
  const chegada = DE_CHEGADA.some((k) => params.has(k)) ? DE_CHEGADA.map((k) => `${k}=${params.get(k) ?? ""}`).join("&") : null
  const [chegadaLida, setChegadaLida] = useState<{ chegada: string | null; n: number }>({ chegada: null, n: 0 })
  if (chegada !== chegadaLida.chegada) {
    const n = chegadaLida.n + (chegada ? 1 : 0)
    setChegadaLida({ chegada, n })
    // Chave negativa: não colide com as aberturas pelos botões da tela.
    if (chegada && params.get("nova") === "1") setResumoAberto({ modo: { tipo: "novo" }, chave: -n })
    else if (chegada && (params.get("novo") === "1" || lerOrigem(params))) setRelatorioAberto({ modo: { tipo: "novo", origem: lerOrigem(params) }, chave: -n })
  }
  const [excluindo, setExcluindo] = useState<{ relatorio: Relatorio; de: HTMLElement | null } | null>(null)
  const [excluindoAgora, setExcluindoAgora] = useState(false)
  const voltarFoco = useRef<HTMLElement | null>(null)
  const novoRef = useRef<HTMLButtonElement>(null)
  const novoResumoRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!DE_CHEGADA.some((k) => params.has(k))) return
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const k of DE_CHEGADA) p.delete(k)
        return p
      },
      { replace: true }
    )
  }, [params, setParams])

  const devolverFoco = (padrao: React.RefObject<HTMLElement | null>) => {
    const el = voltarFoco.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : padrao.current)?.focus())
  }
  // Cada abertura monta o diálogo de novo (rascunho limpo), mesmo vindo de outro já aberto.
  const aberturas = useRef(0)
  const abrirRelatorio = (modo: ModoDoRelatorio, de: HTMLElement | null) => {
    voltarFoco.current = de
    setRelatorioAberto({ modo, chave: ++aberturas.current })
  }
  const abrirResumo = (modo: ModoDoResumo, de: HTMLElement | null) => {
    voltarFoco.current = de
    setResumoAberto({ modo, chave: ++aberturas.current })
  }

  // ─── Execução aberta (`?execucao=` relatório · `?resumo=` resumo da IA, links do sino · PD-037) ──────────────
  const execucaoAberta = params.get("execucao") ?? params.get("resumo")
  const [inicial, setInicial] = useState<Execucao | null>(null)
  const [destaque, setDestaque] = useState<string | null>(null)
  const abrirExecucao = (x: Pick<Execucao, "id" | "tipo"> & Partial<Execucao>, de?: HTMLElement | null) => {
    voltarFoco.current = de ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    setInicial(x.corpo !== undefined ? (x as Execucao) : null)
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        p.delete("execucao")
        p.delete("resumo")
        p.set(x.tipo === "resumo_ia" ? "resumo" : "execucao", x.id)
        return p
      },
      { replace: true }
    )
  }
  const fecharExecucao = () => {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        p.delete("execucao")
        p.delete("resumo")
        return p
      },
      { replace: true }
    )
    devolverFoco(novoRef)
  }

  // ─── Avisos ────────────────────────────────────────────────────────────────────────────────────────────────
  const [nota, setNota] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [falta, setFalta] = useState<{ custo: number; oque: string } | null>(null)
  const [gerando, setGerando] = useState<string | null>(null)
  // A nota some sozinha; "Gerando…" fica enquanto gera.
  useEffect(() => {
    if (!nota || gerando) return
    const t = setTimeout(() => setNota(null), 5000)
    return () => clearTimeout(t)
  }, [nota, gerando])
  useEffect(() => {
    if (!destaque) return
    const t = setTimeout(() => setDestaque(null), 6000)
    return () => clearTimeout(t)
  }, [destaque])

  // Uma execução da agenda em andamento: o Histórico lê de novo até ela terminar.
  const rodando = execucoes.some((x) => x.estado === "rodando")
  const recarregarHistorico = historico.recarregar
  useEffect(() => {
    if (!rodando) return
    const t = window.setInterval(() => void recarregarHistorico(), 8000)
    return () => window.clearInterval(t)
  }, [rodando, recarregarHistorico])

  const recarregarTudo = (comSaldo = false) => {
    void lista.recarregar()
    void historico.recarregar()
    if (comSaldo) void ia.recarregar()
  }

  // ─── Ações ─────────────────────────────────────────────────────────────────────────────────────────────────
  const semSaldo = (r: Relatorio) => r.tipo === "resumo_ia" && saldo !== null && saldo < custo

  // "Gerar agora" entrega no aplicativo e abre o resultado (gerar para ver não manda nada ao cliente); o e-mail para a
  // lista é o "Enviar agora" do ⋯, que confirma os destinatários antes (Reportei · DashThis separam os dois).
  const gerar = async (r: Relatorio) => {
    if (gerando) return
    setAviso(null)
    if (semSaldo(r)) return setFalta({ custo, oque: `“${r.nome}”` })
    setFalta(null)
    setGerando(r.id)
    setNota(`Gerando ${r.nome}…`)
    const x = await gerarRelatorio(r.id)
    setGerando(null)
    recarregarTudo(r.tipo === "resumo_ia")
    if (!x.ok) {
      setNota(null)
      if (x.erro === "sem_saldo") setFalta({ custo, oque: `“${r.nome}”` })
      else setAviso(textoDoErro(x.erro))
      return
    }
    setNota(`${r.tipo === "resumo_ia" ? "Resumo gerado" : "Relatório gerado"}: ${r.nome}`)
    const e = x.dados.execucao
    if (!e) return
    setDestaque(e.id)
    abrirExecucao(e)
  }

  // "Enviar agora": gera e manda para a lista, depois de a pessoa ver para quem vai.
  const [enviando, setEnviando] = useState<{ relatorio: Relatorio; de: HTMLElement | null } | null>(null)
  const pedirEnvio = (r: Relatorio, de: HTMLElement | null) => {
    setAviso(null)
    if (semSaldo(r)) return setFalta({ custo, oque: `O envio de “${r.nome}”` })
    setEnviando({ relatorio: r, de })
  }
  const cancelarEnvio = () => {
    const de = enviando?.de ?? null
    setEnviando(null)
    requestAnimationFrame(() => (de && document.contains(de) ? de : novoRef.current)?.focus())
  }
  const enviar = async () => {
    if (!enviando || gerando) return
    const { relatorio: r, de } = enviando
    setGerando(r.id)
    const x = await gerarRelatorio(r.id, true)
    setGerando(null)
    setEnviando(null)
    requestAnimationFrame(() => (de && document.contains(de) ? de : novoRef.current)?.focus())
    recarregarTudo(r.tipo === "resumo_ia")
    if (!x.ok) {
      if (x.erro === "sem_saldo") setFalta({ custo, oque: `O envio de “${r.nome}”` })
      else setAviso(textoDoErro(x.erro))
      return
    }
    const e = x.dados.execucao
    if (e) setDestaque(e.id)
    const emails = e?.entregas.filter((en) => en.canal === "email") ?? []
    const falhou = emails.filter((en) => en.estado !== "ok").map((en) => en.para ?? "")
    const n = (k: number) => (k === 1 ? "1 e-mail" : `${k} e-mails`)
    if (!falhou.length) return setNota(`Enviado para ${n(emails.length || r.emails.length)}: ${r.nome}`)
    setNota(`Gerado: ${r.nome}`)
    setAviso(
      falhou.length === emails.length
        ? "O e-mail não saiu. Confira o domínio de envio no Resend e tente de novo; o resultado está no Histórico."
        : `Não saiu para ${falhou.join(", ")}. Os outros receberam; o resultado está no Histórico.`
    )
  }

  const teste = async (r: Relatorio) => {
    if (gerando) return
    setAviso(null)
    if (semSaldo(r)) return setFalta({ custo, oque: `O teste de “${r.nome}”` })
    setGerando(r.id)
    setNota(`Enviando o teste de ${r.nome}…`)
    const x = await enviarTeste(r.id)
    setGerando(null)
    recarregarTudo(r.tipo === "resumo_ia")
    if (!x.ok) {
      setNota(null)
      return setAviso(textoDoErro(x.erro))
    }
    const en = x.dados.execucao?.entregas.find((e) => e.canal === "email")
    if (en?.estado === "ok") return setNota(`Teste enviado para ${en.para}`)
    setNota(null)
    setAviso("O e-mail de teste não saiu. Confira o domínio de envio no Resend e tente de novo.")
  }

  // Pausar e retomar mudam na hora; a lista confirma depois.
  const [trocando, setTrocando] = useState<Record<string, boolean>>({})
  const ativo = (r: Relatorio) => trocando[r.id] ?? r.ativo
  const pausar = async (r: Relatorio) => {
    setAviso(null)
    if (!r.podeMudar) return setAviso(textoDoErro("sem_permissao"))
    const novo = !ativo(r)
    setTrocando((t) => ({ ...t, [r.id]: novo }))
    const x = await mudarRelatorio(empresa.id, r.id, { ativo: novo })
    // Retomar a agenda de quem saiu da empresa passa a agenda para quem retomou (o banco grava o novo dono).
    if (x.ok) setNota(`Agenda ${novo ? "retomada" : "pausada"}: ${r.nome}${novo && r.criadorSaiu ? ". Agora ela é sua" : ""}`)
    else setAviso(textoDoErro(x.erro))
    await lista.recarregar()
    setTrocando((t) => {
      const resto = { ...t }
      delete resto[r.id]
      return resto
    })
  }

  const excluir = async () => {
    if (!excluindo || excluindoAgora) return
    const r = excluindo.relatorio
    setExcluindoAgora(true)
    const x = await excluirRelatorio(empresa.id, r.id)
    setExcluindoAgora(false)
    setExcluindo(null)
    if (x.ok || x.erro === "nao_encontrado") setNota(`${r.tipo === "resumo_ia" ? "Resumo da IA" : "Relatório"} excluído: ${r.nome}`)
    else setAviso(textoDoErro(x.erro))
    voltarFoco.current = null
    devolverFoco(r.tipo === "resumo_ia" ? novoResumoRef : novoRef)
    recarregarTudo()
  }

  // Cancelar devolve o foco ao "⋯" de onde a exclusão saiu.
  const cancelarExclusao = () => {
    const de = excluindo?.de ?? null
    setExcluindo(null)
    requestAnimationFrame(() => (de && document.contains(de) ? de : novoRef.current)?.focus())
  }

  const salvo = (r: Relatorio, criado: boolean) => {
    const resumo = r.tipo === "resumo_ia"
    setRelatorioAberto(null)
    setResumoAberto(null)
    setNota(`${resumo ? "Resumo da IA" : "Relatório"} ${criado ? "criado" : "salvo"}: ${r.nome}`)
    trocarAba(resumo ? "resumos" : r.agenda ? "agendados" : "salvos")
    devolverFoco(resumo ? novoResumoRef : novoRef)
    void lista.recarregar()
  }

  const creditos = (n: number) => (n === 1 ? "1 crédito" : `${n} créditos`)
  const menu = (r: Relatorio) => {
    const resumo = r.tipo === "resumo_ia"
    const n = r.emails.length
    return (
      <AcoesDaLinha
        nome={r.nome}
        podeMudar={r.podeMudar}
        onEditar={(de) => (resumo ? abrirResumo({ tipo: "editar", relatorio: r }, de) : abrirRelatorio({ tipo: "editar", relatorio: r }, de))}
        onDuplicar={(de) => (resumo ? abrirResumo({ tipo: "duplicar", relatorio: r }, de) : abrirRelatorio({ tipo: "duplicar", relatorio: r }, de))}
        // Enviar para a lista e o teste só com o e-mail ligado no ambiente; o teste vai só para quem pede (Reportei · DashThis).
        // Mandar para a lista do cliente é de quem muda o relatório (quem criou ou um Administrador), como no banco.
        onEnviar={emailLigado && n > 0 && r.podeMudar ? (de) => pedirEnvio(r, de) : undefined}
        textoDoEnviar={`Enviar agora para ${n === 1 ? "1 e-mail" : `${n} e-mails`}${resumo ? ` (${creditos(custo)})` : ""}`}
        onTeste={emailLigado ? () => void teste(r) : undefined}
        textoDoTeste={`Enviar teste para mim${resumo ? ` (${creditos(custo)})` : ""}`}
        onExcluir={(de) => setExcluindo({ relatorio: r, de })}
      />
    )
  }
  const acao = (r: Relatorio) => ({ label: gerando === r.id ? "Gerando…" : "Gerar agora", onClick: () => void gerar(r) })
  // Sem o e-mail ligado no ambiente, a lista fica guardada e a entrega é só no aplicativo: a linha diz isso.
  const destinos = (r: Relatorio) => (!r.emails.length ? "no aplicativo" : emailLigado ? <Destinatarios emails={r.emails} /> : "no aplicativo (e-mail não ligado)")
  // A agenda de quem saiu da empresa pausa sozinha; o Administrador que retoma passa a ser o dono.
  const saiu = (r: Relatorio) =>
    r.criadorSaiu && r.agenda ? (
      <Badge variant="outline" className="font-normal" title="Um Administrador pode retomar a agenda, que passa a ser dele.">
        Quem criou saiu da empresa
      </Badge>
    ) : undefined

  useAskScreenContext("Relatórios", [
    ...(agendados.length ? [`${agendados.length} ${agendados.length === 1 ? "relatório agendado" : "relatórios agendados"}`] : []),
    ...(salvos.length ? [`${salvos.length} ${salvos.length === 1 ? "relatório salvo" : "relatórios salvos"}`] : []),
    ...(resumos.length ? [`${resumos.length} ${resumos.length === 1 ? "resumo da IA" : "resumos da IA"}`] : []),
    ...resumos.filter((r) => r.ativo && r.agenda).map((r) => `Resumo da IA: ${r.nome}, ${rotuloDaAgenda(r.agenda)}`),
  ])

  const conteudo = (n: number, vazio: ReactNode, lista_: ReactNode) => (
    <Card>
      <CardContent>{lista.carregando && !lista.dados ? <Carregando /> : n === 0 ? vazio : lista_}</CardContent>
    </Card>
  )
  const contagem = (n: number) => (n > 0 ? <span className="text-muted-foreground tabular-nums">{n}</span> : null)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Relatórios</h1>
          {meta && temDado(meta) && <p className="text-sm text-muted-foreground">Meta Ads {frescorDaFonte(meta)}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button ref={novoResumoRef} size="sm" variant="outline" onClick={(e) => abrirResumo({ tipo: "novo" }, e.currentTarget)}>
            Novo resumo da IA
          </Button>
          <Button ref={novoRef} size="sm" onClick={(e) => abrirRelatorio({ tipo: "novo", origem: null }, e.currentTarget)}>
            Novo relatório
          </Button>
        </div>
        <StatusNote message={nota} />
      </header>

      {/* Sem dado da Meta Ads, os relatórios podem ser criados, mas a execução diz "sem dado" (PD-030 · PD-080). */}
      {fontes && (temDado(meta) ? <FaixaDaFonte empresa={empresa} conexao={meta} /> : <LacunaDaFonte empresa={empresa} conexao={meta} />)}

      {aviso && (
        <Alert variant="destructive">
          <AlertDescription className="pr-16 text-foreground">{aviso}</AlertDescription>
          <AlertAction>
            <Button variant="ghost" size="xs" onClick={() => setAviso(null)}>
              Fechar
            </Button>
          </AlertAction>
        </Alert>
      )}

      {lista.erro && !lista.dados ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-2 text-sm">
            <span className="font-medium">Não deu para carregar os relatórios.</span>
            <span className="text-muted-foreground">{textoDoErro(lista.erro)}</span>
            <Button variant="outline" size="sm" onClick={() => recarregarTudo(true)}>
              Tentar de novo
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs value={aba} onValueChange={(v) => trocarAba(v as Aba)} className="gap-4">
          <TabsList aria-label="Relatórios" className="max-w-full justify-start overflow-x-auto">
            <TabsTrigger value="agendados">Agendados {contagem(agendados.length)}</TabsTrigger>
            <TabsTrigger value="salvos">Salvos {contagem(salvos.length)}</TabsTrigger>
            <TabsTrigger value="resumos">Resumos da IA {contagem(resumos.length)}</TabsTrigger>
            <TabsTrigger value="historico">Histórico {contagem(execucoes.length)}</TabsTrigger>
          </TabsList>

          <TabsContent value="agendados">
            {conteudo(
              agendados.length,
              <Vazio
                titulo="Nenhum relatório agendado."
                texto="Ex.: executivo semanal toda segunda às 8h, no aplicativo e por e-mail."
                acao={
                  <Button variant="outline" size="sm" onClick={(e) => abrirRelatorio({ tipo: "novo", origem: null }, e.currentTarget)}>
                    Criar relatório
                  </Button>
                }
              />,
              <ScheduledList label="Relatórios agendados">
                {agendados.map((r) => (
                  <ScheduledRow
                    key={r.id}
                    id={`agenda-${r.id}`}
                    subject={r.nome}
                    title={r.ultima ? <NomeQueAbre nome={r.nome} onAbrir={() => abrirExecucao({ id: r.ultima!.id, tipo: r.tipo })} /> : r.nome}
                    badge={saiu(r)}
                    description={cobre(r)}
                    schedule={
                      <>
                        {/* Dois segmentos no máximo (PD-046): a agenda, depois para quem vai. */}
                        {rotuloDaAgenda(r.agenda)} · {destinos(r)}
                      </>
                    }
                    last={ultimaDe(r)}
                    next={ativo(r) && r.proximaEm ? quando(r.proximaEm) : <span className="text-muted-foreground">—</span>}
                    active={ativo(r)}
                    onActiveChange={() => void pausar(r)}
                    activeLabel="Agenda ativa"
                    action={acao(r)}
                    menu={menu(r)}
                  />
                ))}
              </ScheduledList>
            )}
          </TabsContent>

          <TabsContent value="salvos">
            {conteudo(
              salvos.length,
              <Vazio titulo="Nenhum relatório salvo." texto="Relatório sem agenda fica aqui e gera quando você pedir, como o da reunião do mês." />,
              <SavedList label="Relatórios salvos">
                {salvos.map((r) => (
                  <SavedRow
                    key={r.id}
                    subject={r.nome}
                    title={r.ultima ? <NomeQueAbre nome={r.nome} onAbrir={() => abrirExecucao({ id: r.ultima!.id, tipo: r.tipo })} /> : r.nome}
                    description={cobre(r)}
                    generated={r.ultima ? `gerado ${quando(r.ultima.iniciadaEm, false).replace(/^(\d)/, "em $1")}` : "ainda não gerado"}
                    action={acao(r)}
                    menu={menu(r)}
                  />
                ))}
              </SavedList>
            )}
          </TabsContent>

          <TabsContent value="resumos" className="flex flex-col gap-3">
            {saldo !== null && <CreditsNote falta={falta} real={{ saldo, renova: renovaEm() }} />}
            {ia.dados && !ia.dados.ligada && (
              <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/60 px-4 py-2.5 text-sm">
                <span>
                  <span className="font-medium">A IA ainda não está ligada no espaço.</span> <span className="text-muted-foreground">Conecte o OpenRouter para os resumos rodarem.</span>
                </span>
                <Link to="/integrations?categoria=ia" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
                  Abrir Integrações
                </Link>
              </div>
            )}
            {conteudo(
              resumos.length,
              <Vazio
                titulo="Nenhum resumo da IA."
                texto={`A IA segue uma instrução sua na frequência escolhida, com o dado da Meta Ads, e entrega a resposta aqui. ${custo === 1 ? "1 crédito" : `${custo} créditos`} por execução.`}
                acao={
                  <Button variant="outline" size="sm" onClick={(e) => abrirResumo({ tipo: "novo" }, e.currentTarget)}>
                    Criar resumo da IA
                  </Button>
                }
              />,
              <ScheduledList label="Resumos da IA">
                {resumos.map((r) => (
                  <ScheduledRow
                    key={r.id}
                    id={`resumo-${r.id}`}
                    subject={r.nome}
                    title={r.ultima ? <NomeQueAbre nome={r.nome} onAbrir={() => abrirExecucao({ id: r.ultima!.id, tipo: r.tipo })} /> : r.nome}
                    badge={saiu(r)}
                    description={r.instrucao ?? undefined}
                    schedule={
                      <>
                        {/* O custo de cada execução na linha, antes de gerar ou agendar (PD-057 · contrato 08). */}
                        {rotuloDaAgenda(r.agenda)}, {dadosDe(r.periodo)} · {destinos(r)}, {creditos(custo)} por execução
                      </>
                    }
                    last={ultimaDe(r)}
                    next={ativo(r) && r.proximaEm ? quando(r.proximaEm) : <span className="text-muted-foreground">—</span>}
                    active={ativo(r)}
                    onActiveChange={() => void pausar(r)}
                    activeLabel="Agenda ativa"
                    action={acao(r)}
                    menu={menu(r)}
                  />
                ))}
              </ScheduledList>
            )}
          </TabsContent>

          <TabsContent value="historico">
            <Card>
              <CardContent>
                {historico.carregando && !historico.dados ? (
                  <Carregando />
                ) : historico.erro && !historico.dados ? (
                  <div className="flex flex-col items-start gap-2 text-sm">
                    <span className="font-medium">Não deu para carregar o histórico.</span>
                    <span className="text-muted-foreground">{textoDoErro(historico.erro)}</span>
                    <Button variant="outline" size="sm" onClick={() => void historico.recarregar()}>
                      Tentar de novo
                    </Button>
                  </div>
                ) : execucoes.length === 0 ? (
                  <Vazio titulo="Nada gerado ainda." texto="Cada execução, pela agenda ou por “Gerar agora”, fica aqui com o retrato daquele dia." />
                ) : (
                  <Historico execucoes={execucoes} destaque={destaque} onAbrir={(x) => abrirExecucao(x)} />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {relatorioAberto && (
        <RelatorioDialog
          key={relatorioAberto.chave}
          empresa={empresa.id}
          modo={relatorioAberto.modo}
          emailLigado={emailLigado}
          onFechar={() => {
            setRelatorioAberto(null)
            devolverFoco(novoRef)
          }}
          onSalvo={salvo}
        />
      )}
      {resumoAberto && (
        <ResumoDialog
          key={resumoAberto.chave}
          empresa={empresa.id}
          modo={resumoAberto.modo}
          emailLigado={emailLigado}
          custo={custo}
          saldo={saldo}
          onFechar={() => {
            setResumoAberto(null)
            devolverFoco(novoResumoRef)
          }}
          onSalvo={salvo}
        />
      )}
      {execucaoAberta && <ExecucaoDialog key={execucaoAberta} id={execucaoAberta} inicial={inicial} onFechar={fecharExecucao} />}

      <Dialog open={!!enviando} onOpenChange={(v) => !v && !gerando && cancelarEnvio()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Enviar “{enviando?.relatorio.nome}” agora?</DialogTitle>
            <DialogDescription>
              Gera agora, com o dado do período, e envia por e-mail. Cada pessoa recebe a sua cópia
              {enviando?.relatorio.tipo === "resumo_ia" ? `; gasta ${creditos(custo)} se a resposta trouxer dado.` : "."}
            </DialogDescription>
          </DialogHeader>
          <ul aria-label="Destinatários" className="flex flex-col gap-1 rounded-md bg-muted/60 px-3 py-2 text-sm">
            {enviando?.relatorio.emails.map((e) => (
              <li key={e} className="break-all">
                {e}
              </li>
            ))}
          </ul>
          <DialogFooter>
            <Button variant="ghost" onClick={cancelarEnvio} disabled={!!gerando}>
              Cancelar
            </Button>
            <Button onClick={() => void enviar()} disabled={!!gerando}>
              {gerando ? "Enviando…" : `Enviar para ${enviando?.relatorio.emails.length === 1 ? "1 e-mail" : `${enviando?.relatorio.emails.length ?? 0} e-mails`}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!excluindo} onOpenChange={(v) => !v && !excluindoAgora && cancelarExclusao()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir “{excluindo?.relatorio.nome}”?</DialogTitle>
            <DialogDescription>
              {excluindo?.relatorio.agenda ? "A agenda para e o item sai da lista. " : "O item sai da lista. "}
              As execuções já geradas continuam no Histórico.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={cancelarExclusao} disabled={excluindoAgora}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => void excluir()} disabled={excluindoAgora}>
              {excluindoAgora ? "Excluindo…" : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
