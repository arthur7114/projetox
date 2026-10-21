import { Check } from "lucide-react"
import { useEffect, useState } from "react"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import type { ContaDaFonte } from "@/features/integrations/conexoes-dados"
import { ParDeConexao } from "@/features/integrations/par-de-conexao"
import { chamarApi } from "@/lib/conta/api"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// Conectar a Meta Ads (PD-043 · PD-060), em três passos: autorizar, escolher conta e sincronizar. Autorizar abre o
// login da Meta nesta aba e volta para Integrações; o diálogo reabre no passo da conta. Trocar conta começa no segundo
// passo, com a autorização que já existe.

const PASSOS = ["Autorizar", "Escolher conta", "Sincronizar"] as const
const LE = ["contas de anúncios, campanhas, conjuntos e anúncios", "investimento, resultados e custos por dia"]

export type PassoInicial = 0 | 1
export type AvisoDoRetorno = "negado" | "falhou" | null

const ERRO_DA_CONTA: Record<string, string> = {
  conta_em_uso: "Esta conta já está conectada em outra empresa do espaço.",
  sem_autorizacao: "A autorização da Meta não vale mais. Autorize de novo.",
  autorizacao_expirada: "A autorização da Meta não vale mais. Autorize de novo.",
  conta_indisponivel: "Esta conta não está ativa na Meta. Escolha outra.",
}

export function ConectarMetaDialog({ empresa, passo, trocar, contaAtual, aviso, onClose, onConectada }: { empresa: EmpresaReal; passo: PassoInicial; trocar?: boolean; contaAtual?: string | null; aviso?: AvisoDoRetorno; onClose: () => void; onConectada: () => void }) {
  const [step, setStep] = useState<0 | 1 | 2>(passo)
  const [contas, setContas] = useState<ContaDaFonte[] | null>(null)
  const [conta, setConta] = useState<string>("")
  const [erro, setErro] = useState<string | null>(aviso === "negado" ? "A autorização foi cancelada na Meta." : aviso === "falhou" ? "Não foi possível concluir a autorização. Tente de novo." : null)
  const [ocupado, setOcupado] = useState(false)
  const [conectada, setConectada] = useState<string | null>(null)

  // Passo da conta: lista as contas de anúncios que o login da Meta alcança.
  useEffect(() => {
    if (step !== 1) return
    let vivo = true
    chamarApi<{ contas: ContaDaFonte[] }>(`/api/empresas/${empresa.id}/fontes/meta_ads/contas`).then((r) => {
      if (!vivo) return
      if (!r.ok) {
        setContas([])
        setErro(ERRO_DA_CONTA[r.erro] ?? "Não foi possível ler as contas da Meta agora. Tente de novo.")
        return
      }
      setContas(r.dados.contas)
      const livre = r.dados.contas.find((c) => c.disponivel && c.id === contaAtual) ?? r.dados.contas.find((c) => c.disponivel)
      setConta((atual) => atual || livre?.id || "")
    })
    return () => {
      vivo = false
    }
  }, [step, empresa.id, contaAtual])

  const autorizar = async () => {
    setOcupado(true)
    setErro(null)
    const r = await chamarApi<{ url: string }>(`/api/empresas/${empresa.id}/fontes/meta_ads/autorizar`, { method: "POST" })
    if (r.ok) {
      window.location.assign(r.dados.url)
      return
    }
    setOcupado(false)
    setErro("Não foi possível abrir o login da Meta agora. Tente de novo.")
  }

  const escolher = async () => {
    const c = contas?.find((x) => x.id === conta)
    if (!c) return
    setOcupado(true)
    setErro(null)
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/meta_ads/conta`, { method: "POST", corpo: { id: c.id, nome: c.nome, moeda: c.moeda, fuso: c.fuso } })
    setOcupado(false)
    if (!r.ok) {
      setErro(ERRO_DA_CONTA[r.erro] ?? "Não foi possível conectar a conta agora. Tente de novo.")
      return
    }
    setConectada(c.nome)
    setStep(2)
    onConectada()
  }

  const mesmaConta = Boolean(trocar && conta && conta === contaAtual)
  const titulo = step === 2 ? "Meta Ads sincronizando" : trocar ? "Trocar conta de Meta Ads" : "Conectar Meta Ads"

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <ParDeConexao nome="Meta Ads" conectado={step === 2} />
          <DialogTitle className="mt-2">{titulo}</DialogTitle>
          <DialogDescription render={<div />}>
            <ol className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" aria-label="Passos">
              {PASSOS.map((s, i) => (
                <li key={s} aria-current={i === step ? "step" : undefined} className={cn("inline-flex items-center gap-1", i === step ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {i < step ? <Check aria-hidden className="size-3.5" /> : <span className="tabular-nums">{i + 1}</span>}
                  {i < step && <span className="sr-only">Concluído:</span>}
                  {s}
                </li>
              ))}
            </ol>
          </DialogDescription>
        </DialogHeader>

        {step === 0 && (
          <div className="flex flex-col gap-3 text-sm">
            <p>The Growth pede à Meta acesso para ler:</p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
              {LE.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="text-muted-foreground">Nada é publicado, pausado ou alterado no Meta Ads.</p>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-3 text-sm">
            {contas === null ? (
              <div className="flex flex-col gap-2" aria-busy>
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : contas.length === 0 ? (
              !erro && <p>Nenhuma conta de anúncios neste login da Meta. Crie a conta no Meta Ads e volte para conectar.</p>
            ) : (
              <>
                <p className="text-muted-foreground">Escolha a conta de anúncios da {empresa.nome}.</p>
                <RadioGroup value={conta} onValueChange={(v) => setConta(String(v))} aria-label="Escolher conta de anúncios" className="max-h-[min(24rem,50dvh)] gap-0 divide-y divide-border/70 overflow-y-auto overscroll-contain rounded-xl border">
                  {contas.map((c, i) => {
                    const id = `conta-meta-${i}`
                    return (
                      <div key={c.id} className="flex items-start gap-3 px-4 py-3">
                        <RadioGroupItem value={c.id} id={id} disabled={!c.disponivel} aria-describedby={`${id}-nota`} className="mt-0.5" />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <Label htmlFor={id} className={cn("leading-snug break-words", !c.disponivel && "font-normal text-muted-foreground")}>
                            {c.nome}
                            {c.id === contaAtual && <span className="text-xs font-normal text-muted-foreground">· atual</span>}
                          </Label>
                          <span id={`${id}-nota`} className="text-xs text-muted-foreground">
                            {c.motivo ?? `${c.id.replace(/^act_/, "")} · ${c.moeda}`}
                          </span>
                        </span>
                      </div>
                    )
                  })}
                </RadioGroup>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <p role="status" className="flex items-start gap-2.5 text-sm">
            <BarrasDaMarca className="mt-0.5" />
            <span>
              Importando o histórico de <span className="font-medium">{conectada}</span>. Os números aparecem quando terminar.
            </span>
          </p>
        )}

        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}

        <DialogFooter>
          {step === 0 && (
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button onClick={() => void autorizar()} disabled={ocupado}>
                {ocupado ? "Abrindo a Meta…" : "Continuar com a Meta"}
              </Button>
            </>
          )}
          {step === 1 && (
            <>
              <Button variant="ghost" onClick={() => (trocar ? onClose() : setStep(0))}>
                {trocar ? "Cancelar" : "Voltar"}
              </Button>
              <Button onClick={() => void escolher()} disabled={!conta || mesmaConta || ocupado}>
                {mesmaConta ? "Conta atual" : trocar ? "Trocar para esta conta" : "Conectar conta"}
              </Button>
            </>
          )}
          {step === 2 && <Button onClick={onClose}>Concluir</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
