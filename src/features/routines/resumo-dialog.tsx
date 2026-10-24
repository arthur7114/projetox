import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { CamposDaAgenda, CamposDaEntrega } from "@/features/reports/components/agenda-e-entrega"
import { agendaDoRascunho, lerEntrega, rascunhoDaAgenda, rascunhoDaEntrega, type RascunhoDaAgenda, type RascunhoDaEntrega } from "@/features/reports/rascunho"
import { vocab } from "@/lib/conta/empresa-aberta"
import { criarRelatorio, mudarRelatorio, PERIODOS, proximaPorExtenso, salvarBlocosDoRelatorio, textoDoErro, type Relatorio, type TipoDoPeriodo } from "@/lib/conta/relatorios"

export type ModoDoResumo = { tipo: "novo" } | { tipo: "editar"; relatorio: Relatorio } | { tipo: "duplicar"; relatorio: Relatorio }

type Rascunho = { nome: string; instrucao: string; periodo: Exclude<TipoDoPeriodo, "personalizado">; agenda: RascunhoDaAgenda; entrega: RascunhoDaEntrega }
type Erros = Partial<Record<"nome" | "instrucao" | "emails", string>>

/** O resumo lê o dado de um período relativo ao dia em que roda; personalizado não faz sentido numa agenda. */
const PERIODOS_DO_RESUMO = PERIODOS.filter((p) => p.id !== "personalizado")

function rascunhoDe(modo: ModoDoResumo): Rascunho {
  if (modo.tipo === "novo") return { nome: "", instrucao: "", periodo: "7d", agenda: { freq: "diaria", dia: 1, hora: "07:30" }, entrega: rascunhoDaEntrega([]) }
  const r = modo.relatorio
  return {
    nome: modo.tipo === "duplicar" ? `${r.nome} (cópia)`.slice(0, 120) : r.nome,
    instrucao: r.instrucao ?? "",
    periodo: r.periodo.tipo === "personalizado" ? "7d" : r.periodo.tipo,
    agenda: rascunhoDaAgenda(r.agenda, false),
    entrega: rascunhoDaEntrega(r.emails),
  }
}

/**
 * Novo resumo da IA, editar e duplicar (PD-066 · PD-092; antes a Programação). Desde a PD-211, o resumo é um modelo de
 * relatório: um relatório em blocos com um texto da IA só, que ela escreve a cada envio pela instrução, com o dado do
 * período; a resposta fica no Histórico (e por e-mail, se pedido). O de antes da mudança (`resumo_ia`) segue editando
 * como era.
 * Os créditos saíram do produto (PD-131): o diálogo não fala de custo nem de saldo; a IA roda pela chave do espaço.
 */
export function ResumoDialog({
  empresa,
  modo,
  emailLigado,
  onFechar,
  onSalvo,
}: {
  empresa: string
  modo: ModoDoResumo
  emailLigado: boolean
  onFechar: () => void
  onSalvo: (r: Relatorio, criado: boolean) => void
}) {
  const [rascunho, setRascunho] = useState(() => rascunhoDe(modo))
  const [erros, setErros] = useState<Erros>({})
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const mudar = (d: Partial<Rascunho>) => setRascunho((r) => ({ ...r, ...d }))

  const agenda = agendaDoRascunho(rascunho.agenda)
  const entrega = lerEntrega(rascunho.entrega)

  const validar = (): Erros => {
    const e: Erros = {}
    if (!rascunho.nome.trim()) e.nome = "Dê um nome ao resumo."
    if (rascunho.instrucao.trim().length < 3) e.instrucao = "Escreva a instrução que a IA vai seguir."
    if (entrega.erro) e.emails = entrega.erro
    return e
  }

  const enviar = async () => {
    if (salvando) return
    const e = validar()
    setErros(e)
    if (Object.keys(e).length) {
      document.getElementById(e.nome ? "res-nome" : e.instrucao ? "res-instrucao" : "res-entrega-emails")?.focus()
      return
    }
    const instrucao = rascunho.instrucao.trim()
    const antigo = modo.tipo === "editar" && modo.relatorio.tipo === "resumo_ia"
    const campos = antigo
      ? { nome: rascunho.nome.trim(), escopo: null, secoes: [], entidade: null, periodo: { tipo: rascunho.periodo }, instrucao, agenda, emails: entrega.emails }
      : { nome: rascunho.nome.trim(), escopo: "empresa" as const, secoes: ["resumo_executivo" as const], entidade: null, periodo: { tipo: rascunho.periodo }, instrucao: null, agenda, emails: entrega.emails }
    setSalvando(true)
    setErro(null)
    const r = modo.tipo === "editar" ? await mudarRelatorio(empresa, modo.relatorio.id, campos) : await criarRelatorio(empresa, "relatorio", campos)
    // O documento do modelo: o texto da IA com a instrução, em destaque.
    if (r.ok && r.dados?.relatorio && !antigo) {
      const b = await salvarBlocosDoRelatorio(empresa, r.dados.relatorio.id, [{ id: "resumo", tipo: "texto", modo: "ia", destaque: true, instrucao: instrucao.slice(0, 400) }])
      if (!b.ok) {
        setSalvando(false)
        return setErro(textoDoErro(b.erro))
      }
    }
    setSalvando(false)
    if (!r.ok) {
      // E-mail recusado pelo servidor: o erro vai para baixo do campo, como o da tela.
      if (r.erro === "email_invalido") return setErros({ emails: textoDoErro(r.erro) })
      return setErro(textoDoErro(r.erro))
    }
    if (!r.dados?.relatorio) return setErro(textoDoErro("erro_interno"))
    onSalvo(r.dados.relatorio, modo.tipo !== "editar")
  }

  const titulo = modo.tipo === "editar" ? "Editar resumo da IA" : modo.tipo === "duplicar" ? "Duplicar resumo da IA" : "Novo resumo da IA"
  const primeira = proximaPorExtenso(agenda)

  return (
    <Dialog open onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>A IA segue a instrução com o dado da Meta Ads na frequência escolhida. Cada resposta fica no Histórico.</DialogDescription>
        </DialogHeader>
        <form
          id="form-resumo"
          noValidate
          className="flex flex-col gap-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void enviar()
          }}
        >
          <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
            <Label htmlFor="res-nome" className="text-muted-foreground">
              Nome
            </Label>
            <div className="flex min-w-0 flex-col gap-1">
              <Input id="res-nome" value={rascunho.nome} maxLength={120} onChange={(e) => mudar({ nome: e.target.value })} placeholder="Ex.: Campanhas da manhã" autoFocus aria-invalid={!!erros.nome || undefined} aria-describedby={erros.nome ? "res-nome-erro" : undefined} />
              {erros.nome && (
                <span id="res-nome-erro" className="text-xs text-destructive">
                  {erros.nome}
                </span>
              )}
            </div>
            <Label htmlFor="res-instrucao" className="self-start pt-2 text-muted-foreground">
              Instrução
            </Label>
            <div className="flex min-w-0 flex-col gap-1">
              <Textarea
                id="res-instrucao"
                value={rascunho.instrucao}
                maxLength={400}
                onChange={(e) => mudar({ instrucao: e.target.value })}
                placeholder={`Ex.: Compare o ${vocab.custo} de cada campanha com a meta e destaque o que mudou mais de 15%.`}
                aria-invalid={!!erros.instrucao || undefined}
                aria-describedby={erros.instrucao ? "res-instrucao-erro" : undefined}
              />
              {erros.instrucao && (
                <span id="res-instrucao-erro" className="text-xs text-destructive">
                  {erros.instrucao}
                </span>
              )}
            </div>
            <Label htmlFor="res-periodo" className="text-muted-foreground">
              Dados de
            </Label>
            <Select value={rascunho.periodo} onValueChange={(v) => mudar({ periodo: (v ?? "7d") as Rascunho["periodo"] })}>
              <SelectTrigger id="res-periodo" className="w-full">
                <SelectValue>{(v: string) => PERIODOS_DO_RESUMO.find((p) => p.id === v)?.rotulo ?? v}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PERIODOS_DO_RESUMO.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <CamposDaAgenda id="res-agenda" valor={rascunho.agenda} onChange={(a) => mudar({ agenda: a })} />
          </div>
          <CamposDaEntrega id="res-entrega" valor={rascunho.entrega} onChange={(en) => mudar({ entrega: en })} emailLigado={emailLigado} erro={erros.emails ?? null} />
          {primeira && (
            <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              {modo.tipo === "editar" ? "Próxima" : "Primeira"} execução {primeira}. A resposta fica no Histórico.
            </p>
          )}
          {erro && (
            <p role="alert" className="text-xs text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-resumo" disabled={salvando}>
            {salvando ? "Salvando…" : modo.tipo === "editar" ? "Salvar" : "Criar resumo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
