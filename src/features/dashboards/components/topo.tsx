import { Fragment } from "react"

import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { TOM_DO_DELTA } from "@/components/widgets/estilo"
import { TagDeVariacao } from "@/components/widgets/tom"
import type { ResumoDoTopo } from "@/features/dashboards/textos"

// O topo do dashboard (16.1 e o link 16.3 · direção visual › 3.8): a frase de dado no resumo do `CabecalhoDaPagina`,
// com os números que rolam (PD-163) e a variação em tag de tom (`TagDeVariacao`, da biblioteca).

/**
 * "Investimento R$ 12.400, conversões 310 e CPA R$ 40,00. CPA [↓11%] vs período anterior." Os números em tinta e rolando
 * na entrada (e do valor anterior ao trocar o período ou a visão); a variação na tag do tom pelo sentido da métrica,
 * com a seta e a comparação (cor nunca sozinha). Conteúdo de frase: vai dentro do `<p>` do resumo.
 */
export function FraseDoTopo({ resumo, comparacao }: { resumo: ResumoDoTopo; comparacao: string | null }) {
  const n = resumo.itens.length
  return (
    <span data-slot="frase-do-topo">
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
          {/* O rótulo, a tag e a comparação quebram juntos: a tag não fica sozinha no começo da linha de baixo. */}
          <span className="whitespace-nowrap">
            {resumo.destaque.rotulo} <TagDeVariacao texto={resumo.destaque.texto} tom={TOM_DO_DELTA[resumo.destaque.tom]} comparacao={comparacao} className="align-baseline" />
          </span>
        </>
      )}
    </span>
  )
}
