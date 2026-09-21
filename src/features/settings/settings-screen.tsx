import { Check } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { companyContext, connections as seed, externalAI, notifications as notifSeed, users } from "@/mocks/misc"

const TABS = [["workspace", "Espaço de trabalho"], ["connections", "Conexões"], ["context", "Contexto da empresa"], ["users", "Usuários e papéis"], ["notifications", "Notificações"], ["external", "IA externa"], ["billing", "Plano"]] as const

// 12 Settings (screen-contracts.md › 12): baixa profundidade, seções como tabs.
export function SettingsScreen() {
  const [tab, setTab] = useState<string>("connections")
  const [conns, setConns] = useState(seed)
  const [notifs, setNotifs] = useState(notifSeed)
  useAskScreenContext("Configurações", [`Seção: ${TABS.find((t) => t[0] === tab)?.[1] ?? tab}`])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex items-baseline justify-between gap-4"><div className="flex flex-col gap-1"><h1 className="text-2xl font-semibold tracking-tight">Configurações</h1><p className="text-sm text-muted-foreground">Espaço de trabalho Acme · 1 empresa · 4 usuários · plano Growth Co.</p></div><Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/onboarding" />}>Refazer onboarding</Button></header>
      <Separator />
      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="h-auto flex-wrap">{TABS.map(([v, l]) => <TabsTrigger key={v} value={v}>{l}</TabsTrigger>)}</TabsList>
        <TabsContent value="workspace" className="pt-4 text-sm"><dl className="grid grid-cols-[10rem_minmax(0,1fr)] gap-y-2"><dt className="text-muted-foreground">Workspace</dt><dd>Acme</dd><dt className="text-muted-foreground">Companies</dt><dd>Acme (ativa)</dd><dt className="text-muted-foreground">Fuso · moeda</dt><dd>America/Sao_Paulo · BRL</dd></dl></TabsContent>
        <TabsContent value="connections" className="pt-4">
          <ul className="divide-y divide-border/70 border-t text-sm" data-slot="connections">
            {conns.map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-center gap-6 py-2.5">
                <span><span className="font-medium">{c.name}</span> <span className="text-xs text-muted-foreground">· {c.domain}</span></span>
                <span className="text-xs text-muted-foreground">{c.account} · sync {c.lastSync}</span>
                <Badge variant={c.status === "Ativa" ? "outline" : c.status === "Desconectada" ? "secondary" : "destructive"} className="font-normal">{c.status}</Badge>
                {c.status === "Ativa" ? <Button variant="ghost" size="xs" onClick={() => setConns((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: "Desconectada", lastSync: "—" } : x)))}>Revogar</Button> : <Button variant="outline" size="xs" onClick={() => setConns((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: "Ativa", account: x.account === "—" ? "loja secundária" : x.account, lastSync: "agora" } : x)))}>Conectar</Button>}
              </li>
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="context" className="pt-4 text-sm"><dl className="grid grid-cols-[10rem_minmax(0,1fr)] gap-y-2"><dt className="text-muted-foreground">Segmento</dt><dd>{companyContext.segment}</dd><dt className="text-muted-foreground">Modelo</dt><dd>{companyContext.model}</dd><dt className="text-muted-foreground">Público</dt><dd>{companyContext.audience}</dd><dt className="text-muted-foreground">Objetivos</dt><dd>{companyContext.objectives.join(" · ")}</dd><dt className="text-muted-foreground">Canais</dt><dd>{companyContext.channels.join(" · ")}</dd><dt className="text-muted-foreground">Ofertas</dt><dd>{companyContext.offers}</dd></dl><p className="mt-3 text-xs text-muted-foreground">Usado por Ask AI, Intelligence e Agents. Nenhum campo é obrigatório.</p></TabsContent>
        <TabsContent value="users" className="pt-4"><ul className="divide-y divide-border/70 border-t text-sm">{users.map((u) => <li key={u.email} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-6 py-2.5"><span className="font-medium">{u.name}</span><span className="text-xs text-muted-foreground">{u.email}</span><Badge variant="outline" className="font-normal">{u.role}</Badge></li>)}</ul><Button variant="outline" size="sm" className="mt-3">Convidar usuário</Button></TabsContent>
        <TabsContent value="notifications" className="pt-4"><ul className="divide-y divide-border/70 border-t text-sm">{notifs.map((n, i) => <li key={n.label} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-8 py-2.5"><span>{n.label}</span><span className="flex items-center gap-2 text-xs text-muted-foreground">in-app<Switch aria-label={`${n.label} in-app`} checked={n.inApp} onCheckedChange={() => setNotifs((ns) => ns.map((x, j) => (j === i ? { ...x, inApp: !x.inApp } : x)))} /></span><span className="flex items-center gap-2 text-xs text-muted-foreground">e-mail<Switch aria-label={`${n.label} e-mail`} checked={n.email} onCheckedChange={() => setNotifs((ns) => ns.map((x, j) => (j === i ? { ...x, email: !x.email } : x)))} /></span></li>)}</ul></TabsContent>
        <TabsContent value="external" className="pt-4 text-sm"><dl className="grid grid-cols-[10rem_minmax(0,1fr)] gap-y-2"><dt className="text-muted-foreground">Acesso externo</dt><dd className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-700" />habilitado (API · MCP)</dd><dt className="text-muted-foreground">Clientes</dt><dd>{externalAI.clients.join(" · ")}</dd><dt className="text-muted-foreground">Tools autorizadas</dt><dd className="font-mono text-xs">{externalAI.tools.join(" · ")}</dd><dt className="text-muted-foreground">Último acesso</dt><dd>{externalAI.lastAccess}</dd></dl><p className="mt-3 text-xs text-muted-foreground">Credenciais das integrações nunca são expostas ao modelo externo.</p></TabsContent>
        <TabsContent value="billing" className="pt-4 text-sm"><dl className="grid grid-cols-[10rem_minmax(0,1fr)] gap-y-2"><dt className="text-muted-foreground">Plano</dt><dd>Growth · mensal</dd><dt className="text-muted-foreground">Limites</dt><dd>1/3 companies · 4/10 usuários · 4/6 conexões · histórico 13 meses</dd><dt className="text-muted-foreground">Uso de IA</dt><dd>1.240 / 5.000 consultas no mês</dd></dl><Button variant="outline" size="sm" className="mt-3">Ver planos</Button></TabsContent>
      </Tabs>
    </div>
  )
}
