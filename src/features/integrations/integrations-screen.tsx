import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { StatusBadge } from "@/components/domain/status-badge"
import { StatusNote } from "@/components/domain/status-note"
import { useConnections } from "@/app/use-connections"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ConnectDialog, type ConnectMode } from "@/features/integrations/components/connect-dialog"
import { companySources } from "@/features/integrations/company-sources"
import type { Connection } from "@/mocks/misc"

const CATEGORIAS = ["Todas", "Mídia", "E-commerce"] as const
type Categoria = (typeof CATEGORIAS)[number]
/** `?categoria=` das chamadas "Conectar loja" (E-commerce sem loja · Dashboards). */
const CATEGORIA_URL: Record<string, Categoria> = { midia: "Mídia", ecommerce: "E-commerce" }

// Uma grade só para a lista (subgrid): com a grade em cada linha, a fonte desconectada (um botão) deslocava as
// colunas das outras (dois botões). Abaixo de `sm` cada linha vira bloco.
const LIST = "grid grid-cols-1 divide-y divide-border/70 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] sm:gap-x-6"
const ROW = "grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 sm:col-span-4 sm:grid-cols-subgrid sm:items-center sm:gap-x-6"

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

  // Empresa sem loja (PD-040): as lojas nunca conectadas saem da lista e da contagem e viram a linha "Loja".
  const { fontes, lojas, semLojaConectada, conectadas } = companySources(connections)
  const sincronizando = fontes.filter((c) => c.status === "Sincronizando").length
  const problemas = fontes.filter((c) => c.status === "Erro" || c.status === "Autorização expirada").length
  const visiveis = categoria === "Todas" ? fontes : fontes.filter((c) => c.domain === categoria)
  const linhaLoja = semLojaConectada && categoria !== "Mídia"
  useAskScreenContext("Integrações", [`${conectadas} de ${fontes.length} fontes conectadas`, ...fontes.map((c) => `${c.name}: ${c.status}${c.status !== "Desconectada" ? `, ${c.account}` : ""}`), ...(semLojaConectada ? ["Loja: nenhuma conectada"] : [])])

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  // Dois segmentos no máximo: "N de M conectadas" já diz quantas faltam; o segundo é a exceção que pede ação
  // (com problema) ou, sem ela, a primeira sincronização (Q33 A).
  const resumo = [`${conectadas} de ${fontes.length} conectadas`, problemas ? `${problemas} com problema` : sincronizando ? `${sincronizando} sincronizando` : null]
    .filter(Boolean)
    .join(" · ")

  // Fechar o diálogo devolve o foco ao botão da mesma linha (que virou "Conectar" ou seguiu "Desconectar").
  const focusRow = (id?: string) => {
    if (id) requestAnimationFrame(() => document.getElementById(`conn-${id}`)?.focus())
  }
  const closeRevoke = (id?: string) => {
    setRevoking(null)
    focusRow(id)
  }
  // O foco volta a quem abriu o diálogo; se o botão sumiu (Conectar virou Trocar conta · Desconectar), à linha.
  // "Conectar loja" abre por um item de menu, que some ao fechar: quem abriu é o gatilho do menu.
  const opener = useRef<HTMLElement | null>(null)
  const lojaTrigger = useRef<HTMLButtonElement>(null)
  const openConnect = (c: Connection, mode: ConnectMode, from?: HTMLElement | null) => {
    opener.current = from ?? (document.activeElement as HTMLElement | null)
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
          <p className="text-sm text-muted-foreground">{resumo}</p>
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
          <ul className={LIST} data-slot="connections">
            {visiveis.map((c) => (
              <li key={c.id} className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.domain}</span>
                </span>
                {/* O frescor é o dado que importa na linha: fica em primeiro plano; a conta, atrás, na linha de baixo. */}
                <span className="flex min-w-0 flex-col text-xs">
                  {c.status === "Desconectada" ? (
                    <span className="text-muted-foreground">nenhuma conta selecionada</span>
                  ) : (
                    <>
                      <span>{c.status === "Sincronizando" ? "importando o histórico" : `sincronizado ${c.lastSync}`}</span>
                      <span className="break-words text-muted-foreground">{c.account}</span>
                    </>
                  )}
                </span>
                <span>
                  <StatusBadge status={c.status} />
                </span>
                {c.status === "Ativa" || c.status === "Sincronizando" ? (
                  // Uma conta por fonte (Q32 A): trocar a conta é o mesmo diálogo, a partir do passo de escolha.
                  <span className="flex flex-wrap gap-1.5 sm:justify-end">
                    <Button variant="ghost" size="xs" onClick={(e) => openConnect(c, "trocar", e.currentTarget)} aria-label={`Trocar conta de ${c.name}`}>
                      Trocar conta
                    </Button>
                    <Button id={`conn-${c.id}`} variant="outline" size="xs" onClick={() => setRevoking(c)} aria-label={`Desconectar ${c.name}`}>
                      Desconectar
                    </Button>
                  </span>
                ) : (
                  // Fonte sem dado entrando: conectar é a ação da linha, então é a primária.
                  <Button id={`conn-${c.id}`} size="xs" className="justify-self-start sm:justify-self-end" onClick={(e) => openConnect(c, "conectar", e.currentTarget)} aria-label={`${c.status === "Desconectada" ? "Conectar" : "Reconectar"} ${c.name}`}>
                    {c.status === "Desconectada" ? "Conectar" : "Reconectar"}
                  </Button>
                )}
              </li>
            ))}
            {linhaLoja && (
              <li className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">Loja</span>
                  <span className="text-xs text-muted-foreground">E-commerce</span>
                </span>
                <span className="text-xs text-muted-foreground">nenhuma conectada</span>
                <span aria-hidden className="max-sm:hidden" />
                {/* A escolha entre as lojas vem antes do conectar de 3 passos (PD-043), que é por fonte. */}
                <DropdownMenu>
                  <DropdownMenuTrigger ref={lojaTrigger} render={<Button variant="outline" size="xs" className="justify-self-start sm:justify-self-end" />}>
                    Conectar loja
                    <ChevronDown data-icon="inline-end" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {lojas.map((c) => (
                      <DropdownMenuItem key={c.id} onClick={() => openConnect(c, "conectar", lojaTrigger.current)}>
                        {c.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            )}
          </ul>
        </CardContent>
      </Card>

      {connecting && <ConnectDialog key={`${connecting.id}-${connecting.n}`} source={connections.find((c) => c.id === connecting.id) ?? null} mode={connecting.mode} onClose={closeConnect} />}

      <Dialog open={!!revoking} onOpenChange={(v) => { if (!v) closeRevoke(revoking?.id) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Desconectar {revoking?.name}?</DialogTitle>
            <DialogDescription>
              Os dados de {revoking?.name} param de atualizar em todas as telas. Dá para reconectar depois.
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
