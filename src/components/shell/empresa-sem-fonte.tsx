import { Plug } from "lucide-react"
import { Link, useLocation } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { diaCurto, hora, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/mocks/companies"

// Empresa real (PD-080): no lugar da tela de dado, a lacuna de fonte da empresa (PD-030), com o nome da tela para a
// pessoa saber onde está. A frase diz o estado da fonte: nenhuma, importando o histórico (PD-043), em falha
// (PD-055) ou sincronizada, enquanto a tela ainda não lê o dado real. Nenhum número do seed passa por aqui.

const TITULOS: [RegExp, string][] = [
  [/^\/dashboards/, "Dashboards"],
  [/^\/performance/, "Desempenho"],
  [/^\/commerce/, "E-commerce"],
  [/^\/intelligence/, "Achados"],
  [/^\/goals/, "Metas"],
  [/^\/reports/, "Relatórios"],
  [/^\/agents/, "Marketing OS"],
]

function frase(empresa: EmpresaReal, c: Conexao | undefined): { fato: string; resto: string; acao: string } {
  const ate = diaCurto(c?.sincronizadaAte ?? null)
  switch (c?.estado) {
    case "primeira_sincronizacao":
      return { fato: `A Meta Ads está importando o histórico da ${c.contaNome ?? "conta"}.`, resto: "Os números aparecem aqui quando terminar.", acao: "Abrir Integrações" }
    case "ativa":
      // De hora em hora (PD-082) o dia de hoje já entra, parcial: a frase diz até que horas.
      return {
        fato: c.sincronizadaAte === hojeEmBrasilia() && c.ultimaSincronizacaoEm ? `A Meta Ads está atualizada até ${hora(c.ultimaSincronizacaoEm)} de hoje.` : `A Meta Ads está sincronizada até ${ate}.`,
        resto: "Esta tela passa a mostrar esses números em breve.",
        acao: "Abrir Integrações",
      }
    case "erro":
      return { fato: "A última sincronização da Meta Ads falhou.", resto: ate ? `Os dados param em ${ate}.` : "Os números aparecem aqui quando ela sincronizar.", acao: "Abrir Integrações" }
    case "autorizacao_expirada":
      return { fato: "A Meta Ads pediu nova autorização.", resto: ate ? `Os dados param em ${ate}.` : "Os números aparecem aqui depois de reconectar.", acao: "Reconectar Meta Ads" }
    case "desconectada":
      if (ate) return { fato: "A Meta Ads está desconectada.", resto: `Os dados param em ${ate}.`, acao: "Abrir Integrações" }
  }
  return { fato: `A ${empresa.nome} ainda não tem fonte conectada.`, resto: "Os números aparecem aqui depois da primeira sincronização.", acao: "Abrir Integrações" }
}

export function EmpresaSemFonte({ empresa }: { empresa: EmpresaReal }) {
  const { pathname } = useLocation()
  const { dados } = useConexoes(empresa.id)
  const titulo = TITULOS.find(([r]) => r.test(pathname))?.[1] ?? "Início"
  const meta = dados?.conexoes.find((c) => c.fonte === "meta_ads")
  const f = frase(empresa, meta)
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
      <div role="status" className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm">
        {dados && (
          <>
            <span className="flex min-w-0 items-center gap-2">
              <Plug aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span>
                <span className="font-medium">{f.fato}</span> <span className="text-muted-foreground">{f.resto}</span>
              </span>
            </span>
            <Link to="/integrations" className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
              {f.acao}
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
