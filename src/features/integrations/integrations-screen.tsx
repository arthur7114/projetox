import { useEffect, useState } from "react"
import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { ExplorerSubNav, SUBNAV_ACTIVE } from "@/components/domain/explorer-controls"
import { StatusBadge } from "@/components/domain/status-badge"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import type { Connection } from "@/mocks/misc"

const CATEGORIAS = ["Todas", "Mídia", "E-commerce"] as const
type Categoria = (typeof CATEGORIAS)[number]

// 14 Integrações (screen-contracts.md › 14 · PD-028): central das fontes de dado, item primário da
// nav. Antes vivia como aba de Configurações; o estado continua no `ConnectionsProvider`, que a
// configuração inicial também usa.
export function IntegrationsScreen() {
  const { connections, connect, revoke, lastChange, clearLastChange } = useConnections()
  const [categoria, setCategoria] = useState<Categoria>("Todas")
  // Revogar derruba uma fonte com um clique: confirmar antes, dizendo o que para de atualizar.
  const [revoking, setRevoking] = useState<Connection | null>(null)

  const ativas = connections.filter((c) => c.status === "Ativa")
  const problemas = connections.filter((c) => c.status === "Erro" || c.status === "Autorização expirada")
  const visiveis = categoria === "Todas" ? connections : connections.filter((c) => c.domain === categoria)
  useAskScreenContext("Integrações", [`${ativas.length} de ${connections.length} fontes conectadas`, ...connections.map((c) => `${c.name}: ${c.status}`)])

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Integrações</h1>
          <p className="text-sm text-muted-foreground">
            {ativas.length} de {connections.length} fontes conectadas
            {problemas.length > 0 ? ` · ${problemas.length} com problema` : " · todas sincronizando"}
          </p>
        </div>
        <ExplorerSubNav label="Categoria">
          {CATEGORIAS.map((c) => (
            <button key={c} type="button" onClick={() => setCategoria(c)} aria-pressed={categoria === c} className={cn("rounded-full px-3 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", categoria === c ? SUBNAV_ACTIVE : "text-muted-foreground hover:text-foreground")}>
              {c}
            </button>
          ))}
        </ExplorerSubNav>
      </header>

      <p aria-live="polite" className="sr-only">
        {lastChange ?? ""}
      </p>

      <Card>
        <CardContent>
          <ul className="divide-y divide-border/70 text-sm" data-slot="connections">
            {visiveis.map((c) => (
              <li key={c.id} className="grid grid-cols-1 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_8rem_7rem] sm:items-center sm:gap-6">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.domain}</span>
                </span>
                <span className="min-w-0 text-xs break-words text-muted-foreground">
                  {c.status === "Desconectada" ? "nenhuma conta selecionada" : `${c.account} · sincronizado ${c.lastSync}`}
                </span>
                <span>
                  <StatusBadge status={c.status} />
                </span>
                {c.status === "Ativa" ? (
                  <Button variant="ghost" size="xs" onClick={() => setRevoking(c)} aria-label={`Desconectar ${c.name}`}>
                    Desconectar
                  </Button>
                ) : (
                  <Button variant="outline" size="xs" onClick={() => connect(c.id)} aria-label={`Conectar ${c.name}`}>
                    {c.status === "Desconectada" ? "Conectar" : "Reconectar"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Sem uma fonte, as telas que dependem dela mostram a lacuna e apontam para cá. Metas por fonte ficam em{" "}
        <Link to="/goals" className="font-medium text-primary underline-offset-4 hover:underline">
          Metas
        </Link>
        .
      </p>

      <Dialog open={!!revoking} onOpenChange={(v) => { if (!v) setRevoking(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Desconectar {revoking?.name}?</DialogTitle>
            <DialogDescription>
              As telas que usam esta fonte param de atualizar e as regras de qualidade passam a apontar a lacuna. Você pode reconectar depois.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRevoking(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (revoking) revoke(revoking.id)
                setRevoking(null)
              }}
            >
              Desconectar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
