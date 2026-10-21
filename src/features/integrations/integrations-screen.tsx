import { Link } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { buttonVariants } from "@/components/ui/button"
import { IntegracoesDaEmpresaReal } from "@/features/integrations/integracoes-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

// 14 Integrações (screen-contracts.md › 14 · PD-028 · PD-095): só a empresa aberta, sempre real (PD-087).
export function IntegrationsScreen() {
  return empresaAberta ? <IntegracoesDaEmpresaReal empresa={empresaAberta} /> : <IntegracoesSemEmpresa />
}

/** Sem empresa (a pessoa ainda não criou a primeira): as fontes se conectam por empresa, então diz isso e leva a criar. */
function IntegracoesSemEmpresa() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <CabecalhoDaPagina titulo="Integrações" resumo="As fontes de dado se conectam por empresa." />
      <EstadoVazio
        titulo="Nenhuma empresa ainda"
        forma="grade"
        acao={
          <Link to="/onboarding" className={cn(buttonVariants({ size: "sm" }))}>
            Criar empresa
          </Link>
        }
      >
        Crie a primeira empresa para conectar a Meta Ads e ligar a IA.
      </EstadoVazio>
    </div>
  )
}
