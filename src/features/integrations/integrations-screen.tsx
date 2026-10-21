import { Link } from "react-router"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { buttonVariants } from "@/components/ui/button"
import { IntegracoesDaEmpresaReal } from "@/features/integrations/integracoes-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 14 Integrações (screen-contracts.md › 14 · PD-028 · PD-095): só a empresa aberta, sempre real (PD-087).
export function IntegrationsScreen() {
  return empresaAberta ? <IntegracoesDaEmpresaReal empresa={empresaAberta} /> : <IntegracoesSemEmpresa />
}

/** Sem empresa (a pessoa ainda não criou a primeira): as fontes se conectam por empresa, então diz isso e leva a criar. */
function IntegracoesSemEmpresa() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className={TIPO.titulo}>Integrações</h1>
        <p className={cn(TIPO.corpo, "text-muted-foreground")}>As fontes de dado se conectam por empresa.</p>
      </header>
      {/* Estado vazio (direção visual › 3.9): as barras em névoa, a frase e uma ação. */}
      <div className="flex max-w-[48ch] flex-col items-start gap-3">
        <BarrasDaMarca modo="parado" className="size-10" />
        <p className={TIPO.corpo}>Crie a primeira empresa para conectar a Meta Ads e ligar a IA.</p>
        <Link to="/onboarding" className={cn(buttonVariants({ size: "sm" }))}>
          Criar empresa
        </Link>
      </div>
    </div>
  )
}
