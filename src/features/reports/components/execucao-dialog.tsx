import { m } from "motion/react"
import { useEffect, useState } from "react"

import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { RespostaDaIa } from "@/features/ask-ai/resposta-da-ia"
import { CompartilharRelatorioDialog } from "@/features/reports/components/compartilhar-relatorio-dialog"
import { CorpoDoRelatorioView } from "@/features/reports/components/corpo-do-relatorio"
import { porQuem } from "@/features/reports/textos"
import { useMetasReais } from "@/lib/conta/dados"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { diaCurto, faixa, hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"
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

/** As versões do mesmo relatório (PD-148): cada execução pronta é uma versão; trocar abre o retrato daquele dia. */
function Versoes({ id, prontas, onVersao }: { id: string; prontas: Execucao[]; onVersao: (id: string) => void }) {
  return (
    <div className="flex shrink-0 flex-col gap-1 text-sm">
      <span id="versoes-do-relatorio" className="text-xs text-muted-foreground">
        Versões · {prontas.length}
      </span>
      <Select value={id} onValueChange={(v) => v && v !== id && onVersao(String(v))}>
        <SelectTrigger size="sm" aria-labelledby="versoes-do-relatorio" className="min-w-56">
          <SelectValue>
            {(v: string) => {
              const e = prontas.find((p) => p.id === v)
              return e ? `${quando(e.iniciadaEm)}${e.id === prontas[0]?.id ? " (a mais nova)" : ""}` : v
            }}
          </SelectValue>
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
  )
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

  const [compartilhando, setCompartilhando] = useState(false)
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
      {/* O relatório lido como documento (direção visual › Relatórios): coluna de 880 px, cabeçalho com a empresa, o
          período e a data; a leitura no topo, depois os indicadores e os gráficos. */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-[55rem] sm:p-8">
        {/* O cabeçalho do documento: o nome em 22 px, a empresa e o que cobre, quando foi gerado; as versões à direita,
            na mesma linha do nome (no celular, embaixo). */}
        <DialogHeader className="flex-col gap-4 border-b border-border/70 pr-8 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <DialogTitle className="text-[22px]/7 font-semibold tracking-[-0.01em] text-balance">{x?.nome ?? (erro ? "Execução" : "Abrindo…")}</DialogTitle>
            <DialogDescription className="text-sm/5 text-ink-2">{x ? (empresaAberta ? `${empresaAberta.nome} · ${sobre}` : sobre) : erro ? textoDoErro(erro) : " "}</DialogDescription>
            {x && (
              <p className="text-xs text-muted-foreground tabular-nums">
                {x.estado === "ok" ? "Gerado" : "Execução de"} {quando(x.iniciadaEm)} {porQuem(x)}
                {x.dadoAte && ` · dados até ${diaCurto(x.dadoAte)}`}
              </p>
            )}
          </div>
          {prontas.length > 1 && onVersao && <Versoes id={id} prontas={prontas} onVersao={onVersao} />}
        </DialogHeader>
        {!x && carregando && (
          <div className="flex flex-col gap-4" aria-busy aria-label="Abrindo o relatório">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-20 w-full" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
            <Skeleton className="h-36 w-full" />
          </div>
        )}
        {x && (
          <m.div className="flex flex-col gap-4 text-sm" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DURACAO.enfase, ease: CURVA.chegada }}>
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
            {/* Gerando (direção visual › 3.10): as barras que sobem e a fase, no lugar do aviso parado. */}
            {rodando && (
              <div className="flex flex-col gap-1 rounded-lg bg-muted/60 px-4 py-3">
                <SinalDeTrabalho fase={x.tipo === "resumo_ia" ? "A IA está lendo a Meta Ads e escrevendo o resumo…" : "Lendo a Meta Ads e montando o relatório…"} />
                <span className="pl-6 text-xs text-muted-foreground">O resultado aparece aqui quando terminar.</span>
              </div>
            )}
            {(x.estado === "erro" || x.estado === "sem_saldo") && (
              <p role="status" className="rounded-md bg-muted/60 px-3 py-2 text-sm">
                <span className="font-medium text-bad">Não gerado.</span> {x.nota && <span className="text-ink-2">{x.nota}</span>}
              </p>
            )}
            {x.estado === "ok" && corpo?.tipo === "relatorio" && <CorpoDoRelatorioView corpo={corpo} />}
            {x.estado === "ok" && corpo?.tipo === "resumo_ia" && (
              // O resumo como a resposta com fontes da affectUI: a pergunta em cima, a resposta num cartão de papel.
              <div className="flex flex-col gap-4" data-slot="resumo-resultado">
                <p className="max-w-[68ch] text-[15px]/6 text-pretty">
                  <span className="text-muted-foreground">Instrução:</span> <span className="font-medium">{corpo.instrucao}</span>
                </p>
                {/* A resposta da IA no mesmo desenho do Início e do Perguntar à IA (PD-165): o autor, a resposta curta, os
                    widgets, a evidência e as ações, pronta (é um retrato, não chega por palavra). */}
                <div className="rounded-xl bg-card px-5 py-4 shadow-e1 sm:px-6 sm:py-5">
                  <RespostaDaIa mensagem={{ id: x.id, role: "assistant", parts: [{ type: "data-answer", data: corpo.resposta }] }} respondendo={false} aoVivo={false} ultima onNavegar={onFechar} />
                </div>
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
          </m.div>
        )}
        <DialogFooter className="gap-2">
          {/* Publicar (PD-211): o link para quem não tem login e o PDF pela impressão do navegador. */}
          {x?.estado === "ok" && corpo?.tipo === "relatorio" && (
            <>
              {x.relatorio && (
                <Button variant="outline" onClick={() => setCompartilhando(true)}>
                  Compartilhar link
                </Button>
              )}
              <a href={`/reports/imprimir/${x.id}`} target="_blank" rel="noopener" className={cn(buttonVariants({ variant: "outline" }))}>
                Baixar PDF
              </a>
            </>
          )}
          <Button onClick={onFechar}>Fechar</Button>
        </DialogFooter>
        {compartilhando && x?.relatorio && <CompartilharRelatorioDialog empresa={empresa} relatorio={x.relatorio} nome={x.nome} onFechar={() => setCompartilhando(false)} />}
      </DialogContent>
    </Dialog>
  )
}
