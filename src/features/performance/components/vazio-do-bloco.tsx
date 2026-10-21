import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// O vazio de um bloco do Desempenho (direção visual de 20/10 › 3.9): as três barras paradas em névoa (40 px, a única
// ilustração), o título em 16/600, uma frase em 48ch e, quando há o que fazer, uma ação. O vazio não repete o título
// do bloco nem usa tracejado (tracejado é lacuna de dado).

export function VazioDoBloco({
  titulo,
  texto,
  acao,
  className,
}: {
  titulo: string
  texto: string
  acao?: { rotulo: string; aoClicar: () => void }
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-lg bg-muted/50 px-6 py-8 text-center", className)} data-slot="vazio-do-bloco">
      <BarrasDaMarca modo="parado" className="mb-1 size-10" />
      <p className={TIPO.secao}>{titulo}</p>
      <p className={cn(TIPO.corpo, "max-w-[48ch] text-muted-foreground")}>{texto}</p>
      {acao && (
        <Button variant="outline" size="sm" className="mt-2" onClick={acao.aoClicar}>
          {acao.rotulo}
        </Button>
      )}
    </div>
  )
}
