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
import { companySources } from "@/features/integrations/company-sources"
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

/** Lista em prosa: "Meta Ads, Google Ads, E-mail e WhatsApp". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })

// O que cada consulta autorizada entrega, na língua da tela: o nome técnico da ferramenta (MCP) não é texto
// de interface. Nome desconhecido aparece como veio.
const CONSULTA: Record<string, string> = {
  get_metrics: "métricas",
  get_campaigns: "campanhas",
  get_goals: "metas",
  get_products: "produtos",
  get_insights: "achados",
}
const consulta = (tool: string) => CONSULTA[tool] ?? tool
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "hoje 08:41 · Claude (get_insights)" ou "… · Claude · get_insights" → "hoje 08:41 · Claude consultou achados". */
function ultimoAcesso(raw: string) {
  const m = raw.match(/^(.+?) · (.+?)(?: · | \()(get_\w+)\)?$/)
  return m ? `${m[1]} · ${m[2]} consultou ${consulta(m[3])}` : raw.replace(/get_\w+/g, consulta)
}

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

  // A mesma contagem de Integrações: na empresa sem loja, as lojas nunca conectadas não contam (PD-040).
  const { fontes, conectadas } = companySources(connections)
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
          {/* Um fato só no subtítulo (PD-024): empresas, usuários e plano estão nas próprias abas. */}
          <p className="text-sm text-muted-foreground">
            <Link to="/integrations" className="font-medium text-primary underline-offset-4 hover:underline">
              {conectadas} de {fontes.length} fontes conectadas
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
              {/* Cada empresa com seu papel; trocar daqui é o mesmo que trocar no seletor do header (PD-041). Uma
                  grade só (subgrid): o papel fica na mesma coluna nas duas linhas, com selo ou botão ao lado. */}
              <ul className="grid grid-cols-1 divide-y divide-border/70 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-6">
                {COMPANIES.map((c) => (
                  // O papel é coluna própria: o segmento já tem "·" ("Vestuário · loja própria").
                  <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-2 first:pt-0 last:pb-0 sm:col-span-3 sm:grid-cols-subgrid">
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-muted-foreground">{c.segment}</span>
                    </span>
                    <span className="text-xs text-muted-foreground max-sm:col-start-1 max-sm:row-start-2">
                      <span className="sr-only">Seu papel: </span>
                      {c.role}
                    </span>
                    {c.id === activeCompanyId ? (
                      <Badge variant="secondary" className="justify-self-end font-normal max-sm:row-span-2">
                        Ativa
                      </Badge>
                    ) : (
                      <Button variant="outline" size="xs" className="justify-self-end max-sm:row-span-2" onClick={() => switchCompany(c.id, "/settings?secao=workspace")}>
                        Trocar para {c.name}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">{COMPANIES.length} de 3 empresas do plano.</p>
            </dd>
            <dt className="text-muted-foreground">Fuso e moeda</dt>
            <dd>Horário de Brasília · Real (R$)</dd>
          </dl>
          </CardContent>
          </Card>
          {/* PD-036: a sessão fica guardada neste navegador; restaurar volta ao seed. É o único lugar da
              interface que diz que os dados são de exemplo (PD-046). */}
          <Card className="mt-4">
            <CardContent className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="flex max-w-prose flex-col gap-1">
                <h2 className="text-sm font-semibold tracking-tight">Dados de exemplo</h2>
                <p className="text-muted-foreground">O que você cria e altera fica salvo neste navegador. Restaurar volta aos dados de exemplo das duas empresas.</p>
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
                <DialogDescription>Apaga o que foi criado ou alterado nas duas empresas, inclusive o progresso nas formações. Não dá para desfazer.</DialogDescription>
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
            <dd>
              {/* Um por linha: os objetivos têm números com vírgula ("ROAS ≥ 4,0x"), e a vírgula da lista se confundiria. */}
              <ul className="flex flex-col gap-0.5">
                {companyContext.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </dd>
            <dt className="text-muted-foreground">Canais</dt>
            <dd>{lista.format(companyContext.channels)}</dd>
            <dt className="text-muted-foreground">Ofertas</dt>
            <dd>{companyContext.offers}</dd>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Usado pelo Perguntar à IA, pelos achados e pelo Marketing OS.</p>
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
          <p className="mt-3 text-xs text-muted-foreground">“No aplicativo” chega ao sino, no topo da tela. Cada rotina tem a própria entrega.</p>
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
            <dd>{lista.format(externalAI.clients)}</dd>
            <dt className="text-muted-foreground">Consultas autorizadas</dt>
            <dd>{maiuscula(lista.format(externalAI.tools.map(consulta)))}</dd>
            <dt className="text-muted-foreground">Último acesso</dt>
            <dd>{ultimoAcesso(externalAI.lastAccess)}</dd>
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
            <dd>The Growth · mensal</dd>
            <dt className="text-muted-foreground">Limites</dt>
            <dd>
              {/* Números do plano sem mudança (pergunta de PRD pendente): só a forma, uma linha por limite. */}
              <ul className="flex flex-col gap-0.5">
                <li>Empresas: {COMPANIES.length} de 3</li>
                <li>
                  Usuários na {activeCompany.name}: {users.length} de 10
                </li>
                <li>Integrações: {conectadas} de 6</li>
                <li>Histórico: 13 meses</li>
              </ul>
            </dd>
            <dt className="text-muted-foreground">Uso de IA</dt>
            <dd>1.240 de 5.000 consultas no mês</dd>
          </dl>
          </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

    </div>
  )
}
