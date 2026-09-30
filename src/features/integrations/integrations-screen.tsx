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
import { IntegracoesDaEmpresaReal } from "@/features/integrations/integracoes-empresa-real"
import { failureLine } from "@/lib/sources"
import { empresaReal } from "@/mocks/companies"
import type { Connection } from "@/mocks/misc"
import { period } from "@/mocks/seed"

const CATEGORIAS = ["Todas", "Mídia", "E-commerce", "CRM"] as const
type Categoria = (typeof CATEGORIAS)[number]
/** `?categoria=` das chamadas "Conectar loja" e "Conectar CRM" (E-commerce sem loja · Vendas · Dashboards). */
const CATEGORIA_URL: Record<string, Categoria> = { midia: "Mídia", ecommerce: "E-commerce", crm: "CRM" }
/** E-commerce e CRM são conectores adicionais (PD-074): a linha diz isso ao lado da categoria. */
const categoriaDe = (d: Connection["domain"]) => (d === "Mídia" ? d : `${d} · adicional`)

// Uma grade só para a lista (subgrid): com a grade em cada linha, a fonte desconectada (um botão) deslocava as
// colunas das outras (dois botões). Abaixo de `sm` cada linha vira bloco.
const LIST = "grid grid-cols-1 divide-y divide-border/70 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] sm:gap-x-6"
const ROW = "grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 sm:col-span-4 sm:grid-cols-subgrid sm:items-center sm:gap-x-6"

/** Fonte em falha (PD-055): tem conta, mas parou de entregar. */
const emFalha = (c: Connection) => c.status === "Erro" || c.status === "Autorização expirada"
/** Com dado entrando ou por chegar, trocar a conta é o mesmo diálogo a partir do passo 2; sem ele, conectar do início. */
const modoDe = (c: Connection): ConnectMode => (c.status === "Ativa" || c.status === "Sincronizando" ? "trocar" : "conectar")

// 14 Integrações (screen-contracts.md › 14 · PD-028): central das fontes de dado, item primário da
// nav. Antes vivia como aba de Configurações; o estado continua no `ConnectionsProvider`, que a
// configuração inicial também usa.
/** Empresa real (PD-080): as fontes em breve; nos exemplos, as conexões de sempre. */
export function IntegrationsScreen() {
  return empresaReal ? <IntegracoesDaEmpresaReal empresa={empresaReal} /> : <IntegracoesDeExemplo />
}

function IntegracoesDeExemplo() {
  const { connections, revoke, retry, failureOf, lastChange, clearLastChange } = useConnections()
  const [params, setParams] = useSearchParams()
  const [categoria, setCategoria] = useState<Categoria>(() => CATEGORIA_URL[params.get("categoria") ?? ""] ?? "Todas")
  // Revogar derruba uma fonte com um clique: confirmar antes, dizendo o que para de atualizar.
  const [revoking, setRevoking] = useState<Connection | null>(null)
  // Conectar em três passos (PD-043). `?conectar=<fonte>` (chamadas "Conectar X" das telas) abre direto.
  const conectarUrl = params.get("conectar")
  // `viaUrl`: aberto pela URL, não há botão de origem; fechar devolve o foco à linha da fonte.
  const [connecting, setConnecting] = useState<{ id: string; mode: ConnectMode; n: number; viaUrl?: boolean } | null>(() => {
    const alvo = connections.find((c) => c.id === conectarUrl)
    return alvo ? { id: alvo.id, mode: modoDe(alvo), n: 0, viaUrl: true } : null
  })
  // Com a tela já aberta, o sino (autorização expirada · PD-055) só muda a URL: abre o diálogo também nesse caso.
  // Ajuste durante a renderização, não em efeito: a URL é a fonte, o diálogo segue.
  const [conectarVisto, setConectarVisto] = useState(conectarUrl)
  if (conectarUrl !== conectarVisto) {
    setConectarVisto(conectarUrl)
    const alvo = connections.find((c) => c.id === conectarUrl)
    if (alvo) setConnecting((cur) => ({ id: alvo.id, mode: modoDe(alvo), n: (cur?.n ?? 0) + 1, viaUrl: true }))
  }

  // Empresa sem loja (PD-040): as lojas nunca conectadas saem da lista e da contagem e viram a linha "Loja".
  const { fontes, lojas, crms, semLojaConectada, semCrmConectado, conectadas } = companySources(connections)
  const sincronizando = fontes.filter((c) => c.status === "Sincronizando").length
  const problemas = fontes.filter(emFalha).length
  const visiveis = categoria === "Todas" ? fontes : fontes.filter((c) => c.domain === categoria)
  const linhaLoja = semLojaConectada && (categoria === "Todas" || categoria === "E-commerce")
  const linhaCrm = semCrmConectado && (categoria === "Todas" || categoria === "CRM")
  const crmTrigger = useRef<HTMLButtonElement>(null)
  useAskScreenContext("Integrações", [`${conectadas} de ${fontes.length} fontes conectadas`, ...fontes.map((c) => `${c.name}: ${c.status}${c.status !== "Desconectada" ? `, ${c.account}` : ""}`), ...(semLojaConectada ? ["Loja: nenhuma conectada"] : []), ...(semCrmConectado ? ["CRM: nenhum conectado (adicional)"] : [])])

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
    const deBotao = !connecting?.viaUrl
    setConnecting(null)
    if (params.has("conectar")) setParams((p) => { const n = new URLSearchParams(p); n.delete("conectar"); return n }, { replace: true })
    requestAnimationFrame(() => (deBotao && opener.current?.isConnected ? opener.current.focus() : document.getElementById(`conn-${id}`)?.focus()))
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
                  <span className="text-xs text-muted-foreground">{categoriaDe(c.domain)}</span>
                </span>
                {/* O frescor é o dado que importa na linha: fica em primeiro plano; a conta, atrás, na linha de baixo.
                    Em falha, o lugar do frescor diz o que houve e até quando há dado (Q43 B · PD-055). */}
                <span className="flex min-w-0 flex-col text-xs">
                  {c.status === "Desconectada" ? (
                    <span className="text-muted-foreground">nenhuma conta selecionada</span>
                  ) : (
                    <>
                      <span>{emFalha(c) ? failureLine(c, failureOf(c.id), period.dataUntil) : c.status === "Sincronizando" ? "importando o histórico" : `sincronizado ${c.lastSync}`}</span>
                      <span className="break-words text-muted-foreground">{c.account}</span>
                    </>
                  )}
                </span>
                <span>
                  <StatusBadge status={c.status} />
                </span>
                {c.status === "Erro" ? (
                  // O erro de sincronização se resolve tentando de novo; a linha volta a "Ativa" e o foco vai ao
                  // "Desconectar" dela (o botão some).
                  <Button
                    id={`conn-${c.id}`}
                    size="xs"
                    className="justify-self-start sm:justify-self-end"
                    onClick={() => {
                      retry(c.id)
                      focusRow(c.id)
                    }}
                    aria-label={`Tentar agora a sincronização de ${c.name}`}
                  >
                    Tentar agora
                  </Button>
                ) : c.status === "Ativa" || c.status === "Sincronizando" ? (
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
                  <span className="text-xs text-muted-foreground">E-commerce · adicional</span>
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
            {linhaCrm && (
              <li className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">CRM</span>
                  <span className="text-xs text-muted-foreground">adicional</span>
                </span>
                <span className="text-xs text-muted-foreground">nenhum conectado · leads, reuniões e vendas por campanha</span>
                <span aria-hidden className="max-sm:hidden" />
                <DropdownMenu>
                  <DropdownMenuTrigger ref={crmTrigger} render={<Button variant="outline" size="xs" className="justify-self-start sm:justify-self-end" />}>
                    Conectar CRM
                    <ChevronDown data-icon="inline-end" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {crms.map((c) => (
                      <DropdownMenuItem key={c.id} onClick={() => openConnect(c, "conectar", crmTrigger.current)}>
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
