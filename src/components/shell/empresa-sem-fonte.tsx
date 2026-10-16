import { Plug } from "lucide-react"
import { Link, useLocation } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { fraseDaFonte, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// Empresa real (PD-080): no lugar da tela de dado, a lacuna de fonte da empresa (PD-030), com o nome da tela para a
// pessoa saber onde está. A frase diz o estado da fonte: nenhuma, importando o histórico (PD-043) ou desconectada sem
// dado. Com dado, as telas que leem a Meta Ads (fase 3 · PD-083) mostram os números e a `FaixaDaFonte` em cima.

const TITULOS: [RegExp, string][] = [
  [/^\/dashboards/, "Dashboards"],
  [/^\/performance/, "Desempenho"],
  [/^\/commerce/, "E-commerce"],
  [/^\/intelligence/, "Achados"],
  [/^\/goals/, "Metas"],
  [/^\/reports/, "Relatórios"],
  [/^\/agents/, "Marketing OS"],
]

export function EmpresaSemFonte({ empresa }: { empresa: EmpresaReal }) {
  const { pathname } = useLocation()
  const { dados } = useConexoes(empresa.id)
  const titulo = TITULOS.find(([r]) => r.test(pathname))?.[1] ?? "Início"
  const meta = dados?.conexoes.find((c) => c.fonte === "meta_ads")
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
      <div className="min-h-12">{dados && <LacunaDaFonte empresa={empresa} conexao={meta} />}</div>
    </div>
  )
}

/** A faixa tracejada com a frase da fonte e o caminho para Integrações (PD-030 · PD-046: tracejado só para lacuna de dado). */
export function LacunaDaFonte({ empresa, conexao, className }: { empresa: EmpresaReal; conexao: Conexao | undefined; className?: string }) {
  const f = fraseDaFonte(empresa, conexao)
  return (
    <div role="status" className={cn("flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm", className)}>
      <span className="flex min-w-0 items-center gap-2">
        <Plug aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span>
          <span className="font-medium">{f.fato}</span> {f.resto && <span className="text-muted-foreground">{f.resto}</span>}
        </span>
      </span>
      <Link to="/integrations" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
        {f.acao}
      </Link>
    </div>
  )
}

/** Com dado na tela: a faixa só aparece quando a fonte está em falha ou desconectada (os números param num dia). */
export function FaixaDaFonte({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  if (conexao.estado === "ativa") return null
  return <LacunaDaFonte empresa={empresa} conexao={conexao} />
}
