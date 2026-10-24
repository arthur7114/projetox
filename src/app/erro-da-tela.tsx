import { isRouteErrorResponse, Link, useRouteError } from "react-router"

import { eArquivoDeVersaoAntiga, recarregarParaVersaoNova } from "@/app/versao-nova"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** O que a tela mostra quando uma rota falha: a versão nova recarrega sozinha; o resto diz o que houve e deixa recarregar. */
export function ErroDaTela() {
  const erro = useRouteError()
  if (eArquivoDeVersaoAntiga(erro) && recarregarParaVersaoNova()) return null
  const versao = eArquivoDeVersaoAntiga(erro)
  // Endereço que não existe (link velho, digitado errado): não adianta recarregar, leva ao Início.
  if (isRouteErrorResponse(erro) && erro.status === 404) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background px-4">
        <div className="flex max-w-sm flex-col items-start gap-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight">Esta página não existe</h1>
          <p className="text-sm text-ink-2">O endereço pode ter mudado ou estar escrito errado.</p>
          <Link to="/" className={cn(buttonVariants())}>
            Ir para o Início
          </Link>
        </div>
      </main>
    )
  }
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4">
      <div className="flex max-w-sm flex-col items-start gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight">{versao ? "Há uma versão nova da The Growth" : "Esta tela não abriu"}</h1>
        <p className="text-sm text-ink-2">
          {versao ? "Recarregue a página para abrir a versão mais recente." : "Algo deu errado ao abrir a tela. Recarregue a página para tentar de novo."}
        </p>
        <Button onClick={() => window.location.reload()}>Recarregar</Button>
      </div>
    </main>
  )
}
