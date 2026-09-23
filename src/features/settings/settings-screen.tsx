import { Check, RotateCcw } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { clearState } from "@/lib/persist"
import { COMPANIES, activeCompany, activeCompanyId, switchCompany } from "@/mocks/companies"
import { companyContext, externalAI, users } from "@/mocks/misc"

const TABS = [
  ["workspace", "Espaço de trabalho"],
  ["context", "Contexto da empresa"],
  ["users", "Usuários e papéis"],
  ["notifications", "Notificações"],
  ["external", "IA externa"],
  ["billing", "Plano"],
] as const

const DL = "grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)]"

// 12 Configurações (screen-contracts.md › 12 · PD-023 · PD-028 · PD-041): baixa profundidade, seções como abas.
// Conexões saíram para /integrations (item primário da nav). "Gerenciar empresas" (seletor do header) cai
// em Espaço de trabalho; contexto, usuários e plano são da empresa ativa.
export function SettingsScreen() {
  const { connections, notifications, toggleNotification, lastChange, clearLastChange } = useConnections()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([v]) => v === params.get("secao")) ? (params.get("secao") as string) : "workspace"
  useAskScreenContext("Configurações", [`Seção: ${TABS.find((t) => t[0] === tab)?.[1] ?? tab}`])

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  // Em primeira sincronização a fonte já está conectada (Q33 A), só não tem dado ainda.
  const ativas = connections.filter((c) => c.status === "Ativa" || c.status === "Sincronizando").length
  // Restaurar é a única ação sem volta do protótipo: confirma dizendo o que se perde (DESIGN.md › Row actions).
  const [restaurar, setRestaurar] = useState(false)
  const restaurarAgora = () => {
    clearState()
    window.location.assign("/")
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Configurações</h1>
          <p className="text-sm text-muted-foreground">
            Espaço de trabalho · {COMPANIES.length} empresas · {activeCompany.name} ativa · {users.length} usuários nesta empresa ·{" "}
            <Link to="/integrations" className="font-medium text-primary underline-offset-4 hover:underline">
              {ativas} de {connections.length} fontes conectadas
            </Link>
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
            <dt className="text-muted-foreground">Empresas</dt>
            <dd>
              {/* Cada empresa com seu papel; trocar daqui é o mesmo que trocar no seletor do header (PD-041). */}
              <ul className="flex flex-col divide-y divide-border/70">
                {COMPANIES.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 first:pt-0 last:pb-0">
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {c.segment} · seu papel: {c.role}
                      </span>
                    </span>
                    {c.id === activeCompanyId ? (
                      <Badge variant="secondary" className="font-normal">
                        Ativa
                      </Badge>
                    ) : (
                      <Button variant="outline" size="xs" onClick={() => switchCompany(c.id, "/settings?secao=workspace")}>
                        Trocar para {c.name}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                {COMPANIES.length} de 3 empresas do plano. Adicionar uma empresa entra com o backend.
              </p>
            </dd>
            <dt className="text-muted-foreground">Fuso · moeda</dt>
            <dd>America/Sao_Paulo · BRL</dd>
          </dl>
          </CardContent>
          </Card>
          {/* PD-036: o protótipo guarda a sessão neste navegador; restaurar volta ao seed. */}
          <Card className="mt-4">
            <CardContent className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="flex max-w-prose flex-col gap-1">
                <h2 className="text-sm font-semibold tracking-tight">Dados deste protótipo</h2>
                <p className="text-muted-foreground">
                  Decisões, metas, relatórios, rotinas, conversas, conexões e notificações lidas de cada empresa, e o seu progresso nas formações, ficam guardados neste navegador — recarregar a página não apaga. Restaurar volta ao exemplo das duas empresas, com dados até 19 Set.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setRestaurar(true)}>
                <RotateCcw data-icon="inline-start" />
                Restaurar dados de exemplo
              </Button>
            </CardContent>
          </Card>
          <Dialog open={restaurar} onOpenChange={setRestaurar}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Restaurar dados de exemplo?</DialogTitle>
                <DialogDescription>
                  Apaga o que foi criado ou alterado neste navegador nas duas empresas — decisões, metas, relatórios, rotinas, conversas, conexões, notificações lidas — e o progresso nas formações, e volta ao exemplo da Norte e da Clínica Aurora, começando pela Norte. Não dá para desfazer.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setRestaurar(false)}>
                  Cancelar
                </Button>
                <Button variant="destructive" onClick={restaurarAgora}>
                  Restaurar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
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
          <p className="mt-3 text-xs text-muted-foreground">Usado pelo Perguntar à IA, pela Inteligência e pelo Marketing OS. A edição destes campos entra com o backend.</p>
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
                  no aplicativo
                  <Switch aria-label={`${n.label} no aplicativo`} checked={n.inApp} onCheckedChange={() => toggleNotification(n.label, "inApp")} />
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  e-mail
                  <Switch aria-label={`${n.label} por e-mail`} checked={n.email} onCheckedChange={() => toggleNotification(n.label, "email")} />
                </span>
              </li>
            ))}
          </ul>
          {/* PD-037: "no aplicativo" tem lugar — o sino do header; ligar e desligar aqui muda o que chega lá. */}
          <p className="mt-3 text-xs text-muted-foreground">No aplicativo = o sino no topo de toda tela. Leituras de rotina seguem a entrega escolhida em cada rotina. O envio por e-mail entra com o backend.</p>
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
              {COMPANIES.length}/3 empresas · {users.length}/10 usuários em {activeCompany.name} · {ativas}/6 conexões · histórico 13 meses
            </dd>
            <dt className="text-muted-foreground">Uso de IA</dt>
            <dd>1.240 / 5.000 consultas no mês</dd>
          </dl>
          </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

    </div>
  )
}
