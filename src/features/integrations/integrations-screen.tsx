import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Integrações</h1>
        <p className="text-sm text-muted-foreground">As fontes de dado se conectam por empresa.</p>
      </header>
      <Card>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="text-sm">Crie a primeira empresa para conectar a Meta Ads e ligar a IA.</p>
          <Link to="/onboarding" className={cn(buttonVariants({ size: "sm" }))}>
            Criar empresa
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
