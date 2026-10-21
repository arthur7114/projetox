import { Fragment } from "react"

import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import type { ResumoDoTopo } from "@/features/dashboards/textos"
import { cn } from "@/lib/utils"

// O topo do dashboard (16.1 e o link 16.3 · direção visual › 3.8): a frase de dado embaixo do h1, com os números que
// rolam (PD-163). A faixa da visão que gruda ao rolar está em `use-faixa-presa.ts`.

const TOM = { good: "text-good", bad: "text-bad", neutral: "text-muted-foreground" } as const

/**
 * "Investimento R$ 12.400, conversões 310 e CPA R$ 40,00. CPA −11% vs período anterior." Os números em tinta e rolando
 * na entrada (e do valor anterior ao trocar o período ou a visão); a variação na cor do sentido da métrica, sempre com o
 * sinal e a palavra da comparação (cor nunca sozinha).
 */
export function FraseDoTopo({ resumo, comparacao, className }: { resumo: ResumoDoTopo; comparacao: string | null; className?: string }) {
  const n = resumo.itens.length
  return (
    <p className={cn("text-sm/6 text-pretty text-ink-2", className)} data-slot="frase-do-topo">
      {resumo.itens.map((it, i) => (
        <Fragment key={it.rotulo}>
          {i > 0 && (i === n - 1 ? " e " : ", ")}
          {it.rotulo}{" "}
          <NumeroQueRola valor={it.valor} className="font-medium text-foreground" />
        </Fragment>
      ))}
      .
      {resumo.destaque && comparacao && (
        <>
          {" "}
          <span className={cn("font-medium whitespace-nowrap", TOM[resumo.destaque.tom])}>
            {resumo.destaque.rotulo} {resumo.destaque.texto}
          </span>{" "}
          {comparacao}.
        </>
      )}
    </p>
  )
}
