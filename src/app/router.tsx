import { createBrowserRouter } from "react-router"

import { CrmRedirect, OcultoRedirect, PlaybookRedirect, RoutinesRedirect, ToolsRedirect } from "@/app/redirects"
import { AppShell } from "@/components/shell/app-shell"
import { AuditTabScreen } from "@/features/commerce/audit-tab-screen"
import { CommerceScreen } from "@/features/commerce/commerce-screen"
import { CustomersTabScreen } from "@/features/commerce/customers-tab-screen"
import { CompetitorsScreen } from "@/features/competitors/competitors-screen"
import { DashboardScreen } from "@/features/dashboards/dashboard-screen"
import { DashboardsScreen } from "@/features/dashboards/dashboards-screen"
import { GeoScreen } from "@/features/geo/geo-screen"
import { PerguntasDoGeoScreen } from "@/features/geo/perguntas-screen"
import { ProductDetailScreen } from "@/features/commerce/product-detail-screen"
import { ProductsTabScreen } from "@/features/commerce/products-tab-screen"
import { GoalsScreen } from "@/features/goals/goals-screen"
import { HomeScreen } from "@/features/home/home-screen"
import { InsightDetailScreen } from "@/features/intelligence/insight-detail-screen"
import { IntegrationsScreen } from "@/features/integrations/integrations-screen"
import { IntelligenceScreen } from "@/features/intelligence/intelligence-screen"
import { CertificateValidationScreen } from "@/features/learn/certificate-validation-screen"
import { OnboardingScreen } from "@/features/onboarding/onboarding-screen"
import { CampaignDetailScreen } from "@/features/performance/campaign-detail-screen"
import { PerformanceScreen } from "@/features/performance/performance-screen"
import { ProcessesScreen } from "@/features/processes/processes-screen"
import { ReportsScreen } from "@/features/reports/reports-screen"
import { SettingsScreen } from "@/features/settings/settings-screen"

// Navegação decidida em docs/product/information-architecture.md; o menu é o da PD-103 (The Growth OS).
// Ask AI não é rota: vive na shell (src/components/shell/ask-panel.tsx).
export const router = createBrowserRouter([
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true, Component: HomeScreen },
      { path: "dashboards", Component: DashboardsScreen },
      // Criar dashboard carrega sob demanda (AI Elements fora do bundle das telas · ADR-001).
      { path: "dashboards/novo", lazy: () => import("@/features/dashboards/create-dashboard-screen").then((m) => ({ Component: m.CreateDashboardScreen })), HydrateFallback: () => null },
      { path: "dashboards/:dashboardId", Component: DashboardScreen },
      { path: "performance", Component: PerformanceScreen },
      { path: "performance/campaigns/:campaignId", Component: CampaignDetailScreen },
      { path: "commerce", Component: CommerceScreen },
      // Abas do E-commerce (PD-075): Produtos, Clientes e Auditoria ao lado da Visão geral.
      { path: "commerce/produtos", Component: ProductsTabScreen },
      { path: "commerce/clientes", Component: CustomersTabScreen },
      { path: "commerce/auditoria", Component: AuditTabScreen },
      { path: "commerce/products/:productId", Component: ProductDetailScreen },
      { path: "intelligence", Component: IntelligenceScreen },
      { path: "intelligence/:insightId", Component: InsightDetailScreen },
      // Marketing OS (PD-090): a moldura com a barra de conversas, o catálogo (Nova conversa) e a conversa com o agente.
      // Tudo carrega sob demanda (AI Elements fora do bundle das telas · ADR-001); aberta direto pelo endereço, a shell
      // aparece e o miolo fica vazio o instante do carregamento, e sem HydrateFallback o roteador avisa no console.
      {
        path: "agents",
        lazy: () => import("@/features/agents/marketing-os").then((m) => ({ Component: m.MarketingOs })),
        HydrateFallback: () => null,
        children: [
          { index: true, lazy: () => import("@/features/agents/catalogo").then((m) => ({ Component: m.NovaConversa })), HydrateFallback: () => null },
          { path: ":agentId", lazy: () => import("@/features/agents/conversa").then((m) => ({ Component: m.ConversaComAgente })), HydrateFallback: () => null },
        ],
      },
      { path: "goals", Component: GoalsScreen },
      { path: "reports", Component: ReportsScreen },
      // Programação virou o resumo da IA de Relatórios (PD-066).
      { path: "routines", Component: RoutinesRedirect },
      // Formações e Serviços ficam ocultos (PD-103): os endereços, os links guardados e as notificações levam ao Início.
      { path: "learn/*", Component: OcultoRedirect },
      { path: "learn", Component: OcultoRedirect },
      // Conhecimento (era Processos · PD-103) é a galeria de documentos (PD-072); Playbooks e Ferramentas viraram categorias dela.
      { path: "processes", Component: ProcessesScreen },
      { path: "playbooks", Component: PlaybookRedirect },
      { path: "playbooks/:playbookId", Component: PlaybookRedirect },
      { path: "tools", Component: ToolsRedirect },
      // CRM virou conector (PD-069 · PD-074). Mercado ▸ Concorrentes e Tendências (PD-103 · PD-110), e o Monitor de GEO/AEO, real (PD-117).
      { path: "crm", Component: CrmRedirect },
      // Mercado › Concorrentes (PD-110 a PD-116): o projeto e os concorrentes, a biblioteca de anúncios e as telas do
      // Ubersuggest, cada uma carregada sob demanda; Tendências em /trends.
      { path: "competitors", Component: CompetitorsScreen },
      { path: "competitors/novo", lazy: () => import("@/features/competitors/novo-projeto-screen").then((m) => ({ Component: m.NovoProjetoScreen })), HydrateFallback: () => null },
      { path: "competitors/c/:concorrenteId", lazy: () => import("@/features/competitors/concorrente-screen").then((m) => ({ Component: m.ConcorrenteScreen })), HydrateFallback: () => null },
      { path: "competitors/anuncios", lazy: () => import("@/features/competitors/anuncios-screen").then((m) => ({ Component: m.AnunciosScreen })), HydrateFallback: () => null },
      { path: "competitors/trafego", lazy: () => import("@/features/competitors/trafego-screen").then((m) => ({ Component: m.TrafegoScreen })), HydrateFallback: () => null },
      { path: "competitors/palavras", lazy: () => import("@/features/competitors/palavras-screen").then((m) => ({ Component: m.PalavrasScreen })), HydrateFallback: () => null },
      { path: "competitors/backlinks", lazy: () => import("@/features/competitors/backlinks-screen").then((m) => ({ Component: m.BacklinksScreen })), HydrateFallback: () => null },
      { path: "competitors/posicoes", lazy: () => import("@/features/competitors/posicoes-screen").then((m) => ({ Component: m.PosicoesScreen })), HydrateFallback: () => null },
      { path: "competitors/auditoria", lazy: () => import("@/features/competitors/auditoria-screen").then((m) => ({ Component: m.AuditoriaScreen })), HydrateFallback: () => null },
      { path: "trends", lazy: () => import("@/features/trends/trends-screen").then((m) => ({ Component: m.TrendsScreen })), HydrateFallback: () => null },
      { path: "geo", Component: GeoScreen },
      { path: "geo/perguntas", Component: PerguntasDoGeoScreen },
      { path: "services", Component: OcultoRedirect },
      { path: "integrations", Component: IntegrationsScreen },
      { path: "settings", Component: SettingsScreen },
      // 21 Conecte a The Growth à sua IA (PD-132): sob demanda.
      { path: "conectar-ia", lazy: () => import("@/features/conectar-ia/conectar-ia-screen").then((m) => ({ Component: m.ConectarIaScreen })), HydrateFallback: () => null },
      { path: "onboarding", Component: OnboardingScreen },
    ],
  },
  // Contas (20 · 20.1 · 20.2 · 20.3 · PD-079): fora da shell e carregadas sob demanda; sem banco neste deploy, levam ao
  // Início (o protótipo não tem login · PD-080).
  { path: "/entrar", lazy: () => import("@/features/conta/entrar-screen").then((m) => ({ Component: m.EntrarScreen })), HydrateFallback: () => null },
  { path: "/criar-conta", lazy: () => import("@/features/conta/criar-conta-screen").then((m) => ({ Component: m.CriarContaScreen })), HydrateFallback: () => null },
  { path: "/recuperar-senha", lazy: () => import("@/features/conta/recuperar-senha-screen").then((m) => ({ Component: m.RecuperarSenhaScreen })), HydrateFallback: () => null },
  { path: "/nova-senha", lazy: () => import("@/features/conta/recuperar-senha-screen").then((m) => ({ Component: m.NovaSenhaScreen })), HydrateFallback: () => null },
  { path: "/confirmar", lazy: () => import("@/features/conta/confirmar-screen").then((m) => ({ Component: m.ConfirmarScreen })), HydrateFallback: () => null },
  // 21.1 Autorizar a IA (PD-132): o consentimento do OAuth do conector MCP, fora da shell.
  { path: "/autorizar-ia", lazy: () => import("@/features/conectar-ia/autorizar-screen").then((m) => ({ Component: m.AutorizarIaScreen })), HydrateFallback: () => null },
  { path: "/convite/:token", lazy: () => import("@/features/conta/convite-screen").then((m) => ({ Component: m.ConviteScreen })), HydrateFallback: () => null },
  // Validação do certificado (09.3 · PD-035 · PD-094): fora da shell e sem login, é a página que abre quem recebe o link
  // e a do certificado para imprimir ou salvar em PDF.
  { path: "/certificados/:codigo", Component: CertificateValidationScreen },
  // Dashboard compartilhado (16.3 · PD-091): fora da shell, sem login e só leitura; carrega sob demanda.
  { path: "/compartilhado/:token", lazy: () => import("@/features/dashboards/shared-dashboard-screen").then((m) => ({ Component: m.SharedDashboardScreen })), HydrateFallback: () => null },
  // Galeria da biblioteca de widgets (PD-104): só em desenvolvimento, fora do login; o build de produção não tem a rota.
  ...(import.meta.env.DEV ? [{ path: "/dev/widgets", lazy: () => import("@/features/dev/galeria-de-widgets").then((m) => ({ Component: m.GaleriaDeWidgets })), HydrateFallback: () => null }] : []),
])
