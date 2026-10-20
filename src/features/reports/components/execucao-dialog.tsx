import { useEffect } from "react"

import { AnswerBlocks } from "@/components/shell/ask-answer"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { CorpoDoRelatorioView } from "@/features/reports/components/corpo-do-relatorio"
import { porQuem } from "@/features/reports/textos"
import { useMetasReais } from "@/lib/conta/dados"
import { diaCurto, faixa, hojeEmBrasilia } from "@/lib/conta/periodo"
import { quando, rotuloDoEscopo, textoDoErro, useExecucao, type CorpoDoRelatorio, type Entrega, type Execucao } from "@/lib/conta/relatorios"

const ESTADO_DA_ENTREGA: Record<Entrega["estado"], string> = { ok: "enviado", erro: "não saiu", nao_configurado: "e-mail não ligado" }

/**
 * O retrato foi feito sem as metas do mês e elas existem agora (o "sem meta" com metas cadastradas, defeito 8): o
 * retrato não muda, mas a tela diz isso e oferece gerar de novo. Retrato antigo, sem a contagem: pelo "sem meta".
 */
function semAsMetasDeAgora(corpo: CorpoDoRelatorio, metasAgora: number, mesAgora: string): boolean {
  if (metasAgora === 0) return false
  if (corpo.metas) return corpo.metas.quantas === 0 && corpo.metas.mes === mesAgora
  return corpo.periodo.ate.slice(0, 7) === mesAgora.slice(0, 7) && corpo.blocos.some((b) => b.tipo === "kpis" && b.kpis.some((k) => k.nota?.startsWith("sem meta")))
}

/**
 * Uma execução aberta (`?execucao=` para relatório, `?resumo=` para resumo da IA · link do sino, PD-037): o retrato
 * gravado, com "dados até" e as entregas. As versões do mesmo relatório ficam à vista no topo (PD-148): cada execução é
 * uma versão, e trocar abre o retrato daquele dia. Enquanto a execução roda, lê de novo a cada poucos segundos.
 */
export function ExecucaoDialog({
  id,
  empresa,
  inicial,
  versoes = [],
  onVersao,
  onGerar,
  onFechar,
}: {
  id: string
  empresa: string
  inicial: Execucao | null
  /** As execuções do mesmo relatório, da mais nova à mais antiga (inclui a aberta). */
  versoes?: Execucao[]
  onVersao?: (id: string) => void
  /** Gerar de novo (o retrato ficou sem as metas de agora); ausente quando não há relatório para gerar. */
  onGerar?: () => void
  onFechar: () => void
}) {
  const usaInicial = !!inicial && inicial.id === id && inicial.corpo !== undefined && inicial.estado !== "rodando"
  const { dados, erro, carregando, recarregar } = useExecucao(usaInicial ? null : id)
  const x = usaInicial ? inicial : (dados?.execucao ?? null)
  const metas = useMetasReais(empresa)
  const mesAgora = `${hojeEmBrasilia().slice(0, 8)}01`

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
  const prontas = versoes.filter((v) => v.estado === "ok" || v.id === id)
  const desatualizado = corpo?.tipo === "relatorio" && x?.estado === "ok" && semAsMetasDeAgora(corpo, metas.dados?.metas.length ?? 0, mesAgora)

  return (
    <Dialog open onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{x?.nome ?? (erro ? "Execução" : "Abrindo…")}</DialogTitle>
          <DialogDescription>{x ? sobre : erro ? textoDoErro(erro) : " "}</DialogDescription>
        </DialogHeader>
        {prontas.length > 1 && onVersao && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span id="versoes-do-relatorio" className="text-muted-foreground">
              Versões · {prontas.length}
            </span>
            <Select value={id} onValueChange={(v) => v && v !== id && onVersao(String(v))}>
              <SelectTrigger size="sm" aria-labelledby="versoes-do-relatorio" className="min-w-56">
                <SelectValue>{(v: string) => {
                  const e = prontas.find((p) => p.id === v)
                  return e ? `${quando(e.iniciadaEm)}${e.id === prontas[0]?.id ? " (a mais nova)" : ""}` : v
                }}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {prontas.map((v, i) => (
                  <SelectItem key={v.id} value={v.id}>
                    {quando(v.iniciadaEm)}
                    {i === 0 ? " (a mais nova)" : ""}, {faixa(v.periodo.de, v.periodo.ate)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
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
            {desatualizado && (
              <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/60 px-3 py-2 text-sm">
                <span>Este retrato é de antes das metas do mês: por isso diz “sem meta”.</span>
                {onGerar && (
                  <Button size="xs" variant="outline" onClick={onGerar}>
                    Gerar de novo
                  </Button>
                )}
              </div>
            )}
            {rodando && (
              <p role="status" className="rounded-md bg-muted/60 px-3 py-2 text-sm">
                Gerando agora. O resultado aparece aqui quando terminar.
              </p>
            )}
            {(x.estado === "erro" || x.estado === "sem_saldo") && (
              <p role="status" className="rounded-md bg-muted/60 px-3 py-2 text-sm">
                <span className="font-medium">Não gerado.</span> {x.nota && <span className="text-muted-foreground">{x.nota}</span>}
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
