import { StatusBadge } from "@/components/domain/status-badge"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { porQuem, resumoDasEntregas } from "@/features/reports/textos"
import { quando, type EstadoDaExecucao, type Execucao } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"

/** Pílula só na exceção (PD-046): a execução pronta não leva marca. */
const ESTADO: Record<Exclude<EstadoDaExecucao, "ok">, string> = { rodando: "Gerando", erro: "Erro", sem_saldo: "Sem créditos" }

/** Rótulo visível também no modo bloco: em 390px as colunas viravam texto sobre texto. */
function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col text-xs text-muted-foreground">
      <span className="sm:hidden">{rotulo}</span>
      <span className="min-w-0 break-words">{children}</span>
    </span>
  )
}

/**
 * Histórico (contrato 08 · PD-092): as execuções de relatórios e resumos da IA, da mais nova para a mais antiga, com o
 * estado, quem pediu e para onde foi. Abrir mostra o retrato daquele dia (o histórico sobrevive à exclusão).
 */
export function Historico({ execucoes, destaque, onAbrir }: { execucoes: Execucao[]; destaque: string | null; onAbrir: (x: Execucao) => void }) {
  return (
    <ul aria-label="Execuções de relatórios e resumos da IA" className="divide-y divide-border/70">
      {execucoes.map((x) => (
        <li
          key={x.id}
          className={cn(
            "grid grid-cols-1 gap-1 rounded-lg py-2.5 text-sm transition-colors duration-1000 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.5fr)_7rem_minmax(0,1fr)_4.5rem] sm:items-center sm:gap-6",
            x.id === destaque && "bg-accent"
          )}
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium">{x.nome}</span>
              {x.tipo === "resumo_ia" && <span className="text-xs text-muted-foreground">Resumo da IA</span>}
              {/* Gerando: as barras que sobem (a IA e o servidor trabalhando · PD-163); erro e sem créditos, a pílula da exceção. */}
              {x.estado === "rodando" ? (
                <span role="status" className="flex items-center gap-1.5 text-xs">
                  <BarrasDaMarca className="size-3.5" />
                  <span className="fase-com-brilho">Gerando…</span>
                </span>
              ) : (
                x.estado !== "ok" && <StatusBadge status={ESTADO[x.estado]} />
              )}
            </span>
            {x.nota && <span className="line-clamp-2 text-xs text-muted-foreground">{x.nota}</span>}
          </span>
          <Campo rotulo="Quando">
            <span className="tabular-nums">{quando(x.iniciadaEm)}</span>
          </Campo>
          <Campo rotulo="Entrega">
            <span className="block">{resumoDasEntregas(x)}</span>
            <span className="block">{porQuem(x)}</span>
          </Campo>
          <Button variant="ghost" size="xs" className="justify-self-start sm:justify-self-end" onClick={() => onAbrir(x)} aria-label={`Abrir ${x.nome}, ${quando(x.iniciadaEm)}`}>
            Abrir
          </Button>
        </li>
      ))}
    </ul>
  )
}
