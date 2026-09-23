import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { StatusBadge } from "@/components/domain/status-badge"
import { StatusNote } from "@/components/domain/status-note"
import { useConnections } from "@/app/use-connections"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ConnectDialog, type ConnectMode } from "@/features/integrations/components/connect-dialog"
import type { Connection } from "@/mocks/misc"

const CATEGORIAS = ["Todas", "Mídia", "E-commerce"] as const
type Categoria = (typeof CATEGORIAS)[number]
/** `?categoria=` das chamadas "Conectar loja" (E-commerce sem loja · Dashboards). */
const CATEGORIA_URL: Record<string, Categoria> = { midia: "Mídia", ecommerce: "E-commerce" }

// 14 Integrações (screen-contracts.md › 14 · PD-028): central das fontes de dado, item primário da
// nav. Antes vivia como aba de Configurações; o estado continua no `ConnectionsProvider`, que a
// configuração inicial também usa.
export function IntegrationsScreen() {
  const { connections, revoke, lastChange, clearLastChange } = useConnections()
  const [params, setParams] = useSearchParams()
  const [categoria, setCategoria] = useState<Categoria>(() => CATEGORIA_URL[params.get("categoria") ?? ""] ?? "Todas")
  // Revogar derruba uma fonte com um clique: confirmar antes, dizendo o que para de atualizar.
  const [revoking, setRevoking] = useState<Connection | null>(null)
  // Conectar em três passos (PD-043). `?conectar=<fonte>` (chamadas "Conectar X" das telas) abre direto.
  const [connecting, setConnecting] = useState<{ id: string; mode: ConnectMode; n: number } | null>(() => {
    const alvo = connections.find((c) => c.id === params.get("conectar"))
    return alvo ? { id: alvo.id, mode: alvo.status === "Ativa" || alvo.status === "Sincronizando" ? "trocar" : "conectar", n: 0 } : null
  })

  const ativas = connections.filter((c) => c.status === "Ativa")
  const sincronizando = connections.filter((c) => c.status === "Sincronizando")
  const problemas = connections.filter((c) => c.status === "Erro" || c.status === "Autorização expirada")
  const desconectadas = connections.filter((c) => c.status === "Desconectada")
  const visiveis = categoria === "Todas" ? connections : connections.filter((c) => c.domain === categoria)
  useAskScreenContext("Integrações", [`${ativas.length + sincronizando.length} de ${connections.length} fontes conectadas`, ...connections.map((c) => `${c.name}: ${c.status}${c.status !== "Desconectada" ? ` · ${c.account}` : ""}`)])

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  // O subtítulo dizia "todas sincronizando" com fontes desconectadas (critique 14). "Sincronizando" agora é o
  // status da primeira sincronização (Q33 A): o resumo sem pendência diz "em dia".
  const resumo =
    [
      problemas.length > 0 && `${problemas.length} com problema`,
      sincronizando.length > 0 && `${sincronizando.length} em primeira sincronização`,
      desconectadas.length > 0 && `${desconectadas.length} ${desconectadas.length === 1 ? "desconectada" : "desconectadas"}`,
    ]
      .filter(Boolean)
      .join(" · ") || "todas em dia"

  // Fechar o diálogo devolve o foco ao botão da mesma linha (que virou "Conectar" ou seguiu "Desconectar").
  const focusRow = (id?: string) => {
    if (id) requestAnimationFrame(() => document.getElementById(`conn-${id}`)?.focus())
  }
  const closeRevoke = (id?: string) => {
    setRevoking(null)
    focusRow(id)
  }
  // O foco volta a quem abriu o diálogo; se o botão sumiu (Conectar virou Trocar conta · Desconectar), à linha.
  const opener = useRef<HTMLElement | null>(null)
  const openConnect = (c: Connection, mode: ConnectMode) => {
    opener.current = document.activeElement as HTMLElement | null
    setConnecting((cur) => ({ id: c.id, mode, n: (cur?.n ?? 0) + 1 }))
  }
  const closeConnect = () => {
    const id = connecting?.id
    setConnecting(null)
    if (params.has("conectar")) setParams((p) => { const n = new URLSearchParams(p); n.delete("conectar"); return n }, { replace: true })
    requestAnimationFrame(() => (opener.current?.isConnected ? opener.current.focus() : document.getElementById(`conn-${id}`)?.focus()))
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Integrações</h1>
          <p className="text-sm text-muted-foreground">
            {ativas.length + sincronizando.length} de {connections.length} fontes conectadas · {resumo}
          </p>
        </div>
        <ExplorerSubNav label="Categoria">
          {CATEGORIAS.map((c) => (
            <button key={c} type="button" onClick={() => setCategoria(c)} aria-pressed={categoria === c} className={categoria === c ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              {c}
            </button>
          ))}
        </ExplorerSubNav>
        <StatusNote message={lastChange} />
      </header>

      <Card>
        <CardContent>
          <ul className="divide-y divide-border/70 text-sm" data-slot="connections">
            {visiveis.map((c) => (
              <li key={c.id} className="grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem_auto] sm:items-center sm:gap-6">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.domain}</span>
                </span>
                {/* O frescor é o dado que importa na linha: fica em primeiro plano; o id da conta, atrás. */}
                <span className="min-w-0 text-xs break-words">
                  {c.status === "Desconectada" ? (
                    <span className="text-muted-foreground">nenhuma conta selecionada</span>
                  ) : c.status === "Sincronizando" ? (
                    <>
                      <span className="text-foreground">primeira sincronização em andamento</span> <span className="text-muted-foreground">· {c.account}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-foreground">sincronizado {c.lastSync}</span> <span className="text-muted-foreground">· {c.account}</span>
                    </>
                  )}
                </span>
                <span>
                  <StatusBadge status={c.status} />
                </span>
                {c.status === "Ativa" || c.status === "Sincronizando" ? (
                  // Uma conta por fonte (Q32 A): trocar a conta é o mesmo diálogo, a partir do passo de escolha.
                  <span className="flex flex-wrap gap-1.5 sm:justify-end">
                    <Button variant="ghost" size="xs" onClick={() => openConnect(c, "trocar")} aria-label={`Trocar conta de ${c.name}`}>
                      Trocar conta
                    </Button>
                    <Button id={`conn-${c.id}`} variant="outline" size="xs" onClick={() => setRevoking(c)} aria-label={`Desconectar ${c.name}`}>
                      Desconectar
                    </Button>
                  </span>
                ) : (
                  <Button id={`conn-${c.id}`} variant="outline" size="xs" className="justify-self-start sm:justify-self-end" onClick={() => openConnect(c, "conectar")} aria-label={`${c.status === "Desconectada" ? "Conectar" : "Reconectar"} ${c.name}`}>
                    {c.status === "Desconectada" ? "Conectar" : "Reconectar"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <p className="max-w-prose text-xs text-muted-foreground">
        Sem uma fonte, os dados dela param de atualizar nas telas que a usam. Metas por fonte ficam em{" "}
        <Link to="/goals" className="font-medium text-primary underline-offset-4 hover:underline">
          Metas
        </Link>
        .
      </p>

      {connecting && <ConnectDialog key={`${connecting.id}-${connecting.n}`} source={connections.find((c) => c.id === connecting.id) ?? null} mode={connecting.mode} onClose={closeConnect} />}

      <Dialog open={!!revoking} onOpenChange={(v) => { if (!v) closeRevoke(revoking?.id) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Desconectar {revoking?.name}?</DialogTitle>
            <DialogDescription>
              As telas que usam esta fonte param de atualizar e as regras de qualidade passam a apontar a lacuna. Você pode reconectar depois.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => closeRevoke(revoking?.id)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const id = revoking?.id
                if (id) revoke(id)
                closeRevoke(id)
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
