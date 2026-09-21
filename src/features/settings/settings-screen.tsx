import { Check } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { StatusBadge } from "@/components/domain/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { companyContext, externalAI, users, type Connection } from "@/mocks/misc"

const TABS = [
  ["workspace", "Espaço de trabalho"],
  ["connections", "Conexões"],
  ["context", "Contexto da empresa"],
  ["users", "Usuários e papéis"],
  ["notifications", "Notificações"],
  ["external", "IA externa"],
  ["billing", "Plano"],
] as const

const DL = "grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)]"

// 12 Configurações (screen-contracts.md › 12 · PD-023): baixa profundidade, seções como abas.
export function SettingsScreen() {
  const { connections, connect, revoke, notifications, toggleNotification, lastChange, clearLastChange } = useConnections()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([v]) => v === params.get("secao")) ? (params.get("secao") as string) : "connections"
  // Revogar derruba uma fonte com um clique: confirmar antes, dizendo o que para de atualizar.
  const [revoking, setRevoking] = useState<Connection | null>(null)
  useAskScreenContext("Configurações", [`Seção: ${TABS.find((t) => t[0] === tab)?.[1] ?? tab}`])

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  const ativas = connections.filter((c) => c.status === "Ativa").length

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Configurações</h1>
          <p className="text-sm text-muted-foreground">
            Espaço de trabalho Norte · 1 empresa · {users.length} usuários · {ativas} de {connections.length} fontes conectadas
          </p>
        </div>
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/onboarding" />}>
          Refazer configuração inicial
        </Button>
      </header>

      <p aria-live="polite" className="sr-only">
        {lastChange ?? ""}
      </p>

      <Tabs value={tab} onValueChange={(v) => setParams({ secao: String(v) }, { replace: true })}>
        <TabsList className="flex-wrap">
          {TABS.map(([v, l]) => (
            <TabsTrigger key={v} value={v}>
              {l}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="workspace" className="pt-4 text-sm">
          <Card>
          <CardContent>
          <dl className={DL}>
            <dt className="text-muted-foreground">Espaço de trabalho</dt>
            <dd>Norte</dd>
            <dt className="text-muted-foreground">Empresas</dt>
            <dd>Norte (ativa)</dd>
            <dt className="text-muted-foreground">Fuso · moeda</dt>
            <dd>America/Sao_Paulo · BRL</dd>
          </dl>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connections" className="pt-4">
          <Card>
          <CardContent>
          <ul className="divide-y divide-border/70 text-sm" data-slot="connections">
            {connections.map((c) => (
              // Abaixo de sm cada campo vira bloco: as 4 colunas fixas sobrepunham a conta do
              // provedor na coluna do status a 390px (critique 12 · 2026-09-21).
              <li key={c.id} className="grid grid-cols-1 gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_6rem] sm:items-center sm:gap-6">
                <span>
                  <span className="font-medium">{c.name}</span> <span className="text-xs text-muted-foreground">· {c.domain}</span>
                </span>
                <span className="min-w-0 text-xs break-words text-muted-foreground">
                  {c.account} · sincronizado {c.lastSync}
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
                    Conectar
                  </Button>
                )}
              </li>
            ))}
          </ul>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="context" className="pt-4 text-sm">
          <Card>
          <CardContent>
          <dl className={DL}>
            <dt className="text-muted-foreground">Segmento</dt>
            <dd>{companyContext.segment}</dd>
            <dt className="text-muted-foreground">Modelo</dt>
            <dd>{companyContext.model}</dd>
            <dt className="text-muted-foreground">Público</dt>
            <dd>{companyContext.audience}</dd>
            <dt className="text-muted-foreground">Objetivos</dt>
            <dd>{companyContext.objectives.join(" · ")}</dd>
            <dt className="text-muted-foreground">Canais</dt>
            <dd>{companyContext.channels.join(" · ")}</dd>
            <dt className="text-muted-foreground">Ofertas</dt>
            <dd>{companyContext.offers}</dd>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Usado por Perguntar à IA, Inteligência e Agentes. A edição destes campos entra com o backend.</p>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="pt-4">
          <Card>
          <CardContent>
          <ul className="divide-y divide-border/70 text-sm">
            {users.map((u) => (
              <li key={u.email} className="grid grid-cols-1 gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                <span className="font-medium">{u.name}</span>
                <span className="min-w-0 text-xs break-all text-muted-foreground">{u.email}</span>
                <span>
                  <Badge variant="outline" className="font-normal">
                    {u.role}
                  </Badge>
                </span>
              </li>
            ))}
          </ul>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="pt-4">
          <Card>
          <CardContent>
          <ul className="divide-y divide-border/70 text-sm">
            {notifications.map((n) => (
              <li key={n.label} className="grid grid-cols-1 gap-2 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-8">
                <span>{n.label}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  no app
                  <Switch aria-label={`${n.label} no app`} checked={n.inApp} onCheckedChange={() => toggleNotification(n.label, "inApp")} />
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  e-mail
                  <Switch aria-label={`${n.label} por e-mail`} checked={n.email} onCheckedChange={() => toggleNotification(n.label, "email")} />
                </span>
              </li>
            ))}
          </ul>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="external" className="pt-4 text-sm">
          <Card>
          <CardContent>
          <dl className={DL}>
            <dt className="text-muted-foreground">Acesso externo</dt>
            <dd className="inline-flex items-center gap-1.5">
              <Check aria-hidden className="size-3.5 text-emerald-700" />
              habilitado
            </dd>
            <dt className="text-muted-foreground">Clientes</dt>
            <dd>{externalAI.clients.join(" · ")}</dd>
            <dt className="text-muted-foreground">Consultas autorizadas</dt>
            <dd className="font-mono text-xs break-all">{externalAI.tools.join(" · ")}</dd>
            <dt className="text-muted-foreground">Último acesso</dt>
            <dd>{externalAI.lastAccess}</dd>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Credenciais das integrações nunca são expostas ao modelo externo.</p>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="pt-4 text-sm">
          <Card>
          <CardContent>
          <dl className={DL}>
            <dt className="text-muted-foreground">Plano</dt>
            <dd>Growth Co. · mensal</dd>
            <dt className="text-muted-foreground">Limites</dt>
            <dd>
              1/3 empresas · {users.length}/10 usuários · {ativas}/6 conexões · histórico 13 meses
            </dd>
            <dt className="text-muted-foreground">Uso de IA</dt>
            <dd>1.240 / 5.000 consultas no mês</dd>
          </dl>
          </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
