import { useParams } from "react-router"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { BrandWordmark } from "@/components/shell/brand-mark"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { diaDoInstante } from "@/features/dashboards/textos"
import { CorpoDoRelatorioView } from "@/features/reports/components/corpo-do-relatorio"
import { diaCurto } from "@/lib/conta/periodo"
import { useRelatorioCompartilhado } from "@/lib/conta/relatorios"

// O relatório compartilhado (PD-211 · contrato 08.6): fora da shell, sem login e só leitura. Mostra a última versão
// gerada do relatório (o link não recalcula nada: a cada envio, ele já mostra o novo). "Baixar PDF" abre a impressão do
// navegador, com a página limpa para salvar em PDF.

export function RelatorioCompartilhadoScreen() {
  const { token } = useParams()
  const { dados, erro, carregando } = useRelatorioCompartilhado(token ?? null)
  const x = dados?.execucao ?? null
  const corpo = x?.corpo?.tipo === "relatorio" ? x.corpo : null

  return (
    <div className="flex min-h-dvh flex-col bg-canvas print:bg-white">
      <header className="border-b bg-card print:border-0">
        <div className="mx-auto flex h-14 w-full max-w-[55rem] items-center justify-between gap-4 px-4 sm:px-8">
          <BrandWordmark className="h-5 w-auto" />
          {corpo && (
            <Button variant="outline" size="sm" onClick={() => window.print()} className="print:hidden">
              Baixar PDF
            </Button>
          )}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[55rem] flex-1 flex-col gap-6 px-4 py-8 sm:px-8">
        {dados ? (
          <>
            <div className="flex flex-col gap-1.5 border-b border-border/70 pb-5">
              <h1 className="font-display text-2xl font-semibold text-balance">{dados.nome}</h1>
              <p className="text-sm text-ink-2">
                {dados.empresa}
                {corpo ? ` · ${corpo.periodo.rotulo}` : ""}
              </p>
              {x && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Gerado em {diaDoInstante(x.concluidaEm)}
                  {x.dadoAte ? ` · dados até ${diaCurto(x.dadoAte)}` : ""}
                </p>
              )}
            </div>
            {corpo ? <CorpoDoRelatorioView corpo={corpo} /> : <p className="rounded-xl border border-dashed border-brand-slate/60 px-4 py-6 text-sm text-ink-2">Este relatório ainda não foi gerado. Volte depois do próximo envio.</p>}
          </>
        ) : carregando || (!erro && !!token) ? (
          <div className="flex flex-col gap-4" aria-busy aria-label="Abrindo o relatório">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
            <BarrasDaMarca modo="parado" className="size-10" />
            <h1 className="text-base/6 font-semibold">{erro === "muitos_pedidos" ? "Muitas aberturas seguidas." : "Este link não está mais disponível."}</h1>
            <p className="max-w-[48ch] text-sm text-muted-foreground">{erro === "muitos_pedidos" ? "Tente de novo em um minuto." : "Peça um link novo a quem compartilhou o relatório."}</p>
          </div>
        )}
      </main>
      <footer className="border-t print:hidden">
        <div className="mx-auto flex w-full max-w-[55rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 sm:px-8">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            Feito com
            <BrandWordmark className="h-4 w-auto" />
          </span>
          {dados && <p className="text-xs text-muted-foreground">Compartilhado{dados.compartilhadoPor ? ` por ${dados.compartilhadoPor}` : ""}. Só leitura; mostra sempre a última versão.</p>}
        </div>
      </footer>
    </div>
  )
}
