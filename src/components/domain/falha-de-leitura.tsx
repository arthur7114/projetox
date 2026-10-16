import { useState } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Leitura da API que falhou (rede, erro do servidor): no lugar do carregamento sem fim, o que não carregou e "Tentar de
 * novo", que lê de novo. `erro` é o código da API (`sem_conexao` diz que a internet caiu).
 */
export function FalhaDeLeitura({ oque, erro, tentar, className }: { oque: string; erro?: string | null; tentar: () => unknown; className?: string }) {
  const [tentando, setTentando] = useState(false)
  const deNovo = async () => {
    setTentando(true)
    try {
      await tentar()
    } finally {
      setTentando(false)
    }
  }
  return (
    <Alert className={className}>
      <AlertTitle>Não foi possível carregar {oque}.</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span>{erro === "sem_conexao" ? "Sem conexão com a internet." : "Pode ser uma falha passageira."}</span>
        <Button variant="outline" size="xs" onClick={() => void deNovo()} disabled={tentando}>
          {tentando ? "Tentando…" : "Tentar de novo"}
        </Button>
      </AlertDescription>
    </Alert>
  )
}

/** A tela inteira não carregou (as conexões da empresa, o achado): o título dela e a falha, sem esqueleto eterno. */
export function TelaQueNaoCarregou({ titulo, className, ...falha }: { titulo: string; oque: string; erro?: string | null; tentar: () => unknown; className?: string }) {
  return (
    <div className={cn("mx-auto flex w-full max-w-3xl flex-col gap-6", className)}>
      <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
      <FalhaDeLeitura {...falha} />
    </div>
  )
}
