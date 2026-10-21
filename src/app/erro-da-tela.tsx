import { useRouteError } from "react-router"

import { eArquivoDeVersaoAntiga, recarregarParaVersaoNova } from "@/app/versao-nova"
import { Button } from "@/components/ui/button"

/** O que a tela mostra quando uma rota falha: a versão nova recarrega sozinha; o resto diz o que houve e deixa recarregar. */
export function ErroDaTela() {
  const erro = useRouteError()
  if (eArquivoDeVersaoAntiga(erro) && recarregarParaVersaoNova()) return null
  const versao = eArquivoDeVersaoAntiga(erro)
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
