import { useEffect, useRef } from "react"
import { Link, useParams } from "react-router"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { diaDoInstante } from "@/features/dashboards/textos"
import { CorpoDoRelatorioView } from "@/features/reports/components/corpo-do-relatorio"
import { diaCurto } from "@/lib/conta/periodo"
import { useExecucao } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"

// O PDF do relatório (PD-211 · contrato 08.6): a versão aberta numa página limpa, fora da shell, que abre a impressão do
// navegador ("Salvar como PDF"). Sem gerar arquivo no servidor: o PDF sai igual ao que a pessoa vê, com os gráficos.

export function ImprimirRelatorioScreen() {
  const { execucaoId } = useParams()
  const { dados, erro } = useExecucao(execucaoId ?? null)
  const x = dados?.execucao ?? null
  const corpo = x?.estado === "ok" && x.corpo?.tipo === "relatorio" ? x.corpo : null

  // A impressão abre sozinha uma vez, quando o retrato chega (os números rolam na entrada: espera eles assentarem).
  const impresso = useRef(false)
  useEffect(() => {
    if (!corpo || impresso.current) return
    impresso.current = true
    const t = window.setTimeout(() => window.print(), 1200)
    return () => window.clearTimeout(t)
  }, [corpo])

  return (
    <div className="min-h-dvh bg-white text-foreground">
      <div className="mx-auto flex w-full max-w-[55rem] flex-col gap-6 px-6 py-8">
        <div className="flex items-center justify-between gap-4 print:hidden">
          <Link to="/reports" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            Voltar aos relatórios
          </Link>
          {corpo && (
            <Button size="sm" onClick={() => window.print()}>
              Imprimir ou salvar em PDF
            </Button>
          )}
        </div>
        {corpo && x ? (
          <>
            <header className="flex flex-col gap-1.5 border-b border-border/70 pb-5">
              <BrandWordmark className="mb-3 h-4 w-auto" />
              <h1 className="font-display text-2xl font-semibold text-balance">{x.nome}</h1>
              <p className="text-sm text-ink-2">{corpo.periodo.rotulo}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                Gerado em {diaDoInstante(x.iniciadaEm)}
                {x.dadoAte ? ` · dados até ${diaCurto(x.dadoAte)}` : ""}
              </p>
            </header>
            <CorpoDoRelatorioView corpo={corpo} />
          </>
        ) : erro ? (
          <p role="alert" className="text-sm">
            Não foi possível abrir esta versão. Entre na The Growth e abra o relatório de novo.
          </p>
        ) : x ? (
          <p className="text-sm">Esta versão não tem retrato para imprimir.</p>
        ) : (
          <div className="flex flex-col gap-4" aria-busy aria-label="Abrindo o relatório">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </div>
    </div>
  )
}
