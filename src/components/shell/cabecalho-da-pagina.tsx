import { ChevronRight } from "lucide-react"
import { Fragment, type ReactNode } from "react"
import { Link } from "react-router"

import { cn } from "@/lib/utils"

export type NivelDoCaminho = { rotulo: string; para?: string }

/**
 * O cabeçalho de página (direção visual › 3.8 · PD-162), o mesmo em toda tela de dado:
 *
 * ```
 * Dashboards › Desempenho                                    12 em meta, só fora do menu
 * Desempenho                        [1 a 20 out ▾] [Exportar] [Perguntar]
 * Gasto de R$ 42 mil, CPA de R$ 18 (−12%). 3 campanhas pedem atenção.   14 em ink-2
 * ──────────────────────────────────────────────────────────────────
 * Visão geral    Mídia    Criativos                          sublinhado que desliza
 * ```
 *
 * O h1 em Poppins 24/32; o resumo é dado numa linha, nunca explicação da tela; à direita as ações, uma primária. As abas,
 * quando há, grudam no topo ao rolar, com o fundo do canvas e a hairline (sem vidro). 24px até o conteúdo fica com a tela.
 *
 * O título e o resumo andam juntos (o bloco da esquerda, com ao menos 20rem); as ações ficam à direita enquanto cabem e,
 * quando não cabem (o celular, a tela estreita, três ações ou mais), descem para baixo do resumo e quebram linha dentro
 * da largura da tela. Nunca entre o h1 e o resumo, nunca estourando a largura.
 */
export function CabecalhoDaPagina({
  caminho,
  titulo,
  resumo,
  acoes,
  abas,
  className,
}: {
  /** Os níveis acima da tela ("Dashboards"), só para tela fora do menu (PD-044). A tela atual é o h1. */
  caminho?: NivelDoCaminho[]
  titulo: ReactNode
  /** Uma linha de dado em apoio: "Gasto de R$ 42 mil, CPA de R$ 18 (−12%)." */
  resumo?: ReactNode
  /** À direita do título; no máximo uma primária. */
  acoes?: ReactNode
  /** A faixa de abas (Tabs ou sub-nav), que gruda ao rolar. */
  abas?: ReactNode
  className?: string
}) {
  return (
    <>
      <header data-slot="cabecalho-da-pagina" className={cn("flex min-w-0 flex-col gap-1", className)}>
        {caminho && caminho.length > 0 && (
          <nav aria-label="Caminho">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              {caminho.map((n, i) => (
                <Fragment key={`${n.rotulo}-${i}`}>
                  <li>
                    {n.para ? (
                      <Link to={n.para} className="rounded-sm underline-offset-4 hover:text-foreground hover:underline">
                        {n.rotulo}
                      </Link>
                    ) : (
                      n.rotulo
                    )}
                  </li>
                  <li aria-hidden>
                    <ChevronRight className="size-3" />
                  </li>
                </Fragment>
              ))}
              <li aria-current="page" className="text-foreground">
                {titulo}
              </li>
            </ol>
          </nav>
        )}
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1">
            <h1 className="min-w-0 font-display text-2xl/8 font-semibold text-pretty">{titulo}</h1>
            {resumo && <p className="max-w-[80ch] text-sm text-ink-2">{resumo}</p>}
          </div>
          {acoes && <div className="flex max-w-full min-w-0 flex-[0_1_auto] flex-wrap items-center gap-2">{acoes}</div>}
        </div>
      </header>
      {abas && <div className="sticky top-0 z-20 -mx-(--margem-pagina) bg-canvas px-(--margem-pagina) pt-2">{abas}</div>}
    </>
  )
}
