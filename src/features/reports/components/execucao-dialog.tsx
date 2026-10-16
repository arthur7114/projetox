import { useEffect } from "react"

import { AnswerBlocks } from "@/components/shell/ask-answer"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { CorpoDoRelatorioView } from "@/features/reports/components/corpo-do-relatorio"
import { porQuem } from "@/features/reports/textos"
import { diaCurto, faixa } from "@/lib/conta/periodo"
import { quando, rotuloDoEscopo, textoDoErro, useExecucao, type Entrega, type Execucao } from "@/lib/conta/relatorios"

const ESTADO_DA_ENTREGA: Record<Entrega["estado"], string> = { ok: "enviado", erro: "não saiu", nao_configurado: "e-mail não ligado" }

/**
 * Uma execução aberta (`?execucao=` para relatório, `?resumo=` para resumo da IA · link do sino, PD-037): o retrato
 * gravado, com "dados até" e as entregas. Enquanto a execução roda, lê de novo a cada poucos segundos.
 */
export function ExecucaoDialog({ id, inicial, onFechar }: { id: string; inicial: Execucao | null; onFechar: () => void }) {
  const usaInicial = !!inicial && inicial.id === id && inicial.corpo !== undefined && inicial.estado !== "rodando"
  const { dados, erro, carregando, recarregar } = useExecucao(usaInicial ? null : id)
  const x = usaInicial ? inicial : (dados?.execucao ?? null)

  const rodando = x?.estado === "rodando"
  useEffect(() => {
    if (!rodando) return
    const t = window.setInterval(() => void recarregar(), 4000)
    return () => window.clearInterval(t)
  }, [rodando, recarregar])

  const corpo = x?.corpo ?? null
  const sobre =
    corpo?.tipo === "relatorio"
      ? `${corpo.entidade ? `${corpo.entidade.nome} (campanha)` : rotuloDoEscopo(corpo.escopo)}, ${corpo.periodo.rotulo}${corpo.comparacao ? ` vs ${corpo.comparacao.rotulo}` : ""}`
      : x
        ? `${x.tipo === "resumo_ia" ? "Resumo da IA" : "Relatório"}, ${faixa(x.periodo.de, x.periodo.ate)}`
        : ""
  const emails = x?.entregas.filter((e) => e.canal === "email") ?? []

  return (
    <Dialog open onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{x?.nome ?? (erro ? "Execução" : "Abrindo…")}</DialogTitle>
          <DialogDescription>{x ? sobre : erro ? textoDoErro(erro) : " "}</DialogDescription>
        </DialogHeader>
        {!x && carregando && (
          <div className="flex flex-col gap-3" aria-busy>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        )}
        {x && (
          <div className="flex flex-col gap-4 text-sm">
            <p className="text-xs text-muted-foreground">
              {x.estado === "ok" ? "Gerado" : "Execução de"} {quando(x.iniciadaEm)} {porQuem(x)}
              {x.dadoAte && ` · dados até ${diaCurto(x.dadoAte)}`}
            </p>
            {rodando && (
              <p role="status" className="rounded-md bg-muted/60 px-3 py-2 text-sm">
                Gerando agora. O resultado aparece aqui quando terminar.
              </p>
            )}
            {(x.estado === "erro" || x.estado === "sem_saldo") && (
              <p role="status" className="rounded-md bg-muted/60 px-3 py-2 text-sm">
                <span className="font-medium">{x.estado === "sem_saldo" ? "Não gerado: sem créditos de IA." : "Não gerado."}</span> {x.nota && <span className="text-muted-foreground">{x.nota}</span>}
              </p>
            )}
            {x.estado === "ok" && corpo?.tipo === "relatorio" && <CorpoDoRelatorioView corpo={corpo} />}
            {x.estado === "ok" && corpo?.tipo === "resumo_ia" && (
              <div className="flex flex-col gap-3" data-slot="resumo-resultado">
                <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">Instrução: {corpo.instrucao}</p>
                <AnswerBlocks a={corpo.resposta} onNavigate={onFechar} />
              </div>
            )}
            {x.estado === "ok" && (
              <div className="flex flex-col gap-1 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Entrega</span>
                <span>No aplicativo, no Histórico de Relatórios.</span>
                {emails.length > 0 && (
                  <span>
                    Por e-mail:{" "}
                    {emails.map((e, i) => (
                      <span key={`${e.para}-${i}`}>
                        {i > 0 && ", "}
                        <span className="break-all">{e.para}</span> ({ESTADO_DA_ENTREGA[e.estado]})
                      </span>
                    ))}
                    .
                  </span>
                )}
                {x.creditos > 0 && <span>Gastou {x.creditos === 1 ? "1 crédito" : `${x.creditos} créditos`} de IA.</span>}
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button onClick={onFechar}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
