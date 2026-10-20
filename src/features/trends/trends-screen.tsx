import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

// Tendências (Mercado ▸ Tendências · PD-103): a página existe no menu desde já e diz o que vem. O Google Trends, os
// termos monitorados com os relacionados e os sites, perfis e notícias entram com a frente Mercado; até lá, nada de
// dado de exemplo nem número inventado.
export function TrendsScreen() {
  useAskScreenContext("Tendências", ["Área em breve; ainda sem dado"])
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Tendências</h1>
        <p className="text-sm text-muted-foreground">Mercado · em breve</p>
      </header>
      <Card>
        <CardContent className="flex flex-col gap-3 text-sm">
          <p className="font-medium">O que as pessoas estão buscando no seu mercado, semana a semana.</p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
            <li>Os termos que você acompanha no Google, com o interesse ao longo do tempo.</li>
            <li>O que quem busca esses termos também procura.</li>
            <li>Sites, perfis e notícias do seu setor, num lugar só.</li>
          </ul>
          <p className="text-muted-foreground">Enquanto isso, os anúncios dos concorrentes ficam em Concorrentes.</p>
          <Link to="/competitors" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start")}>
            Abrir Concorrentes
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
