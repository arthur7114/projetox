import { Check } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useCredits } from "@/app/use-credits"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { companySources } from "@/features/integrations/company-sources"
import { CreditsSection } from "@/features/settings/credits-section"
import { DL } from "@/features/settings/layout"
import { MqlSection } from "@/features/settings/mql-section"
import { PlanSection } from "@/features/settings/plan-section"
import { SampleDataCard } from "@/features/settings/sample-data-card"
import { TeamSection } from "@/features/settings/team-section"
import { useTeam } from "@/features/settings/use-team"
import { COMPANIES, activeCompanyId, switchCompany } from "@/mocks/companies"
import { companyContext, currentUser, externalAI } from "@/mocks/misc"
import { PLANO, mesmoEmail, perfilLabel, type Equipe } from "@/mocks/team"

const TABS = [
  ["workspace", "Espaço de trabalho"],
  ["context", "Contexto da empresa"],
  ["users", "Usuários e perfis"],
  ["notifications", "Notificações"],
  ["external", "IA externa"],
  ["billing", "Plano"],
  ["creditos", "Créditos de IA"],
] as const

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

/** Perfil de quem está logado numa equipe ("Administrador"); `null` se não estiver nela. */
function meuPerfil(equipe: Equipe): string | null {
  const eu = equipe.pessoas.find((p) => mesmoEmail(p.email, currentUser.email))
  return eu ? perfilLabel(eu.perfil, eu.feminino) : null
}

// 12 Configurações (screen-contracts.md › 12 · PD-023 · PD-028 · PD-041): baixa profundidade, seções como abas.
// Conexões saíram para /integrations (item primário da nav). "Gerenciar empresas" (seletor do header) cai
// em Espaço de trabalho; contexto e pessoas são da empresa ativa; o plano é do espaço de trabalho (PD-053).
export function SettingsScreen() {
  const { connections, notifications, toggleNotification, lastChange, clearLastChange } = useConnections()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([v]) => v === params.get("secao")) ? (params.get("secao") as string) : "workspace"
  // Pessoas e plano (Q40 A): um estado só para as abas Usuários e perfis e Plano, que contam o mesmo limite.
  const team = useTeam()
  const vagas = `${team.noPlano} de ${PLANO.pessoas} pessoas no plano`
  const { saldo } = useCredits()
  const creditosCtx = `Créditos de IA: ${saldo.total} de ${saldo.entradas}, ${saldo.usados} usados no mês`
  useAskScreenContext("Configurações", [`Seção: ${TABS.find((t) => t[0] === tab)?.[1] ?? tab}`, ...(tab === "users" || tab === "billing" ? [vagas] : []), ...(tab === "billing" || tab === "creditos" ? [creditosCtx] : [])])

  // Confirmação das ações desta tela (pessoas, convites, pedidos). As do provider (notificações, simular falha)
  // chegam por `lastChange`; a mais recente vence, porque cada lado limpa o outro ao avisar.
  const [note, setNote] = useState<{ texto: string; n: number } | null>(null)
  const avisar = useCallback(
    (texto: string) => {
      clearLastChange()
      setNote((cur) => ({ texto, n: (cur?.n ?? 0) + 1 }))
    },
    [clearLastChange]
  )
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), 4000)
    return () => clearTimeout(t)
  }, [note])
  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])
  const alternar = (label: string, canal: "inApp" | "email") => {
    setNote(null)
    toggleNotification(label, canal)
  }

  // A mesma contagem de Integrações: na empresa sem loja, as lojas nunca conectadas não contam (PD-040).
  const { fontes, conectadas } = companySources(connections)
  // Perfil em cada empresa, lido das equipes (o próprio perfil não se troca, mas a equipe é a fonte).
  const perfilEm = (id: string) => meuPerfil(id === activeCompanyId ? team.equipe : (team.outras.find((o) => o.id === id)?.equipe ?? { pessoas: [], convites: [] }))

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Configurações</h1>
          {/* Um fato só no subtítulo (PD-024): empresas, usuários e plano estão nas próprias abas. */}
          <p className="text-sm text-muted-foreground">
            <Link to="/integrations" className="font-medium text-primary underline-offset-4 hover:underline">
              {conectadas} de {fontes.length} fontes conectadas
            </Link>
          </p>
        </div>
        <Link to="/onboarding" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          Refazer configuração inicial
        </Link>
        <StatusNote message={lastChange ?? note?.texto} />
      </header>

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
              {/* Cada empresa com o seu perfil nela (PD-053); trocar daqui é o mesmo que trocar no seletor do header
                  (PD-041). Uma grade só (subgrid): o perfil fica na mesma coluna nas duas linhas, com selo ou botão ao lado. */}
              <ul className="grid grid-cols-1 divide-y divide-border/70 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-6">
                {COMPANIES.map((c) => (
                  // O perfil é coluna própria: o segmento já tem "·" ("Vestuário · loja própria").
                  <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-2 first:pt-0 last:pb-0 sm:col-span-3 sm:grid-cols-subgrid">
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-muted-foreground">{c.segment}</span>
                    </span>
                    <span className="text-xs text-muted-foreground max-sm:col-start-1 max-sm:row-start-2">
                      <span className="sr-only">Seu perfil: </span>
                      {perfilEm(c.id) ?? c.role}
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
              <p className="mt-2 text-xs text-muted-foreground">
                {COMPANIES.length} de {PLANO.empresas} empresas do plano.
              </p>
            </dd>
            <dt className="text-muted-foreground">Fuso e moeda</dt>
            <dd>Horário de Brasília · Real (R$)</dd>
          </dl>
          </CardContent>
          </Card>
          {/* PD-036 · PD-046: o único lugar da interface que diz que os dados são de exemplo; Simular falha (PD-055)
              e Simular saldo (PD-057). */}
          <SampleDataCard avisar={avisar} />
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
            {/* Critério de lead qualificado (PD-069): sem ele, o MQL não aparece no Início. */}
            <dt className="text-muted-foreground">Lead qualificado (MQL)</dt>
            <dd>
              <MqlSection avisar={avisar} />
            </dd>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Usado pelo Perguntar à IA, pelos achados e pelo Marketing OS.</p>
          </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="pt-4">
          <TeamSection team={team} avisar={avisar} />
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
                  <Switch aria-label={`${n.label} no aplicativo`} checked={n.inApp} onCheckedChange={() => alternar(n.label, "inApp")} />
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  e-mail
                  <Switch aria-label={`${n.label} por e-mail`} checked={n.email} onCheckedChange={() => alternar(n.label, "email")} />
                </span>
              </li>
            ))}
          </ul>
          {/* PD-037: "no aplicativo" tem lugar — o sino do header; ligar e desligar aqui muda o que chega lá. */}
          <p className="mt-3 text-xs text-muted-foreground">“No aplicativo” chega ao sino, no topo da tela. Cada relatório e cada resumo da IA têm a própria entrega.</p>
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
          <PlanSection team={team} avisar={avisar} />
        </TabsContent>

        <TabsContent value="creditos" className="pt-4">
          <CreditsSection avisar={avisar} />
        </TabsContent>
      </Tabs>

    </div>
  )
}
