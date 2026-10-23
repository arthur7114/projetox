import { createBrowserRouter, type RouteObject } from "react-router"

import { CrmRedirect, OcultoRedirect, PlaybookRedirect, RoutinesRedirect, ToolsRedirect } from "@/app/redirects"
import { ErroDaTela } from "@/app/erro-da-tela"
import { AppShell } from "@/components/shell/app-shell"

// Navegação decidida em docs/product/information-architecture.md; o menu é o da PD-103 (The Growth OS).
// Ask AI não é rota: vive na shell (src/components/shell/ask-panel.tsx).
// Toda tela carrega sob demanda: o pacote de entrada leva só a shell, e cada tela (com o Recharts, a tabela e o resto)
// vem no próprio pedaço quando é aberta. Sem isso, o Entrar baixava o app inteiro antes de aparecer.
export const router = createBrowserRouter(comErroDaTela([
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true, lazy: () => import("@/features/home/home-screen").then((m) => ({ Component: m.HomeScreen })), HydrateFallback: () => null },
      { path: "dashboards", lazy: () => import("@/features/dashboards/dashboards-screen").then((m) => ({ Component: m.DashboardsScreen })), HydrateFallback: () => null },
      // Criar dashboard carrega sob demanda (AI Elements fora do bundle das telas · ADR-001).
      { path: "dashboards/novo", lazy: () => import("@/features/dashboards/create-dashboard-screen").then((m) => ({ Component: m.CreateDashboardScreen })), HydrateFallback: () => null },
      // Editar um dashboard (PD-210): o mesmo editor do Criar, partindo dele.
      { path: "dashboards/:dashboardId/editar", lazy: () => import("@/features/dashboards/create-dashboard-screen").then((m) => ({ Component: m.CreateDashboardScreen })), HydrateFallback: () => null },
      { path: "data", lazy: () => import("@/features/dados/dados-screen").then((m) => ({ Component: m.DadosScreen })), HydrateFallback: () => null },
      { path: "dashboards/:dashboardId", lazy: () => import("@/features/dashboards/dashboard-screen").then((m) => ({ Component: m.DashboardScreen })), HydrateFallback: () => null },
      { path: "performance", lazy: () => import("@/features/performance/performance-screen").then((m) => ({ Component: m.PerformanceScreen })), HydrateFallback: () => null },
      { path: "performance/campaigns/:campaignId", lazy: () => import("@/features/performance/campaign-detail-screen").then((m) => ({ Component: m.CampaignDetailScreen })), HydrateFallback: () => null },
      { path: "commerce", lazy: () => import("@/features/commerce/commerce-screen").then((m) => ({ Component: m.CommerceScreen })), HydrateFallback: () => null },
      // Abas do E-commerce (PD-075): Produtos, Clientes e Auditoria ao lado da Visão geral.
      { path: "commerce/produtos", lazy: () => import("@/features/commerce/products-tab-screen").then((m) => ({ Component: m.ProductsTabScreen })), HydrateFallback: () => null },
      { path: "commerce/clientes", lazy: () => import("@/features/commerce/customers-tab-screen").then((m) => ({ Component: m.CustomersTabScreen })), HydrateFallback: () => null },
      { path: "commerce/auditoria", lazy: () => import("@/features/commerce/audit-tab-screen").then((m) => ({ Component: m.AuditTabScreen })), HydrateFallback: () => null },
      { path: "commerce/products/:productId", lazy: () => import("@/features/commerce/product-detail-screen").then((m) => ({ Component: m.ProductDetailScreen })), HydrateFallback: () => null },
      { path: "intelligence", lazy: () => import("@/features/intelligence/intelligence-screen").then((m) => ({ Component: m.IntelligenceScreen })), HydrateFallback: () => null },
      { path: "intelligence/:insightId", lazy: () => import("@/features/intelligence/insight-detail-screen").then((m) => ({ Component: m.InsightDetailScreen })), HydrateFallback: () => null },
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
      { path: "goals", lazy: () => import("@/features/goals/goals-screen").then((m) => ({ Component: m.GoalsScreen })), HydrateFallback: () => null },
      { path: "reports", lazy: () => import("@/features/reports/reports-screen").then((m) => ({ Component: m.ReportsScreen })), HydrateFallback: () => null },
      { path: "reports/:relatorioId/editar", lazy: () => import("@/features/reports/editar-relatorio-screen").then((m) => ({ Component: m.EditarRelatorioScreen })), HydrateFallback: () => null },
      // Programação virou o resumo da IA de Relatórios (PD-066).
      { path: "routines", Component: RoutinesRedirect },
      // Formações e Serviços ficam ocultos (PD-103): os endereços, os links guardados e as notificações levam ao Início.
      { path: "learn/*", Component: OcultoRedirect },
      { path: "learn", Component: OcultoRedirect },
      // Conhecimento (era Processos · PD-103) é a galeria de documentos (PD-072); Playbooks e Ferramentas viraram categorias dela.
      { path: "processes", lazy: () => import("@/features/processes/processes-screen").then((m) => ({ Component: m.ProcessesScreen })), HydrateFallback: () => null },
      { path: "playbooks", Component: PlaybookRedirect },
      { path: "playbooks/:playbookId", Component: PlaybookRedirect },
      { path: "tools", Component: ToolsRedirect },
      // CRM virou conector (PD-069 · PD-074). Mercado ▸ Concorrentes e Tendências (PD-103 · PD-110), e o Monitor de GEO/AEO, real (PD-117).
      { path: "crm", Component: CrmRedirect },
      // Mercado › Concorrentes (PD-110 a PD-116): o projeto e os concorrentes, a biblioteca de anúncios e as telas do
      // Ubersuggest, cada uma carregada sob demanda; Tendências em /trends.
      { path: "competitors", lazy: () => import("@/features/competitors/competitors-screen").then((m) => ({ Component: m.CompetitorsScreen })), HydrateFallback: () => null },
      { path: "competitors/novo", lazy: () => import("@/features/competitors/novo-projeto-screen").then((m) => ({ Component: m.NovoProjetoScreen })), HydrateFallback: () => null },
      { path: "competitors/c/:concorrenteId", lazy: () => import("@/features/competitors/concorrente-screen").then((m) => ({ Component: m.ConcorrenteScreen })), HydrateFallback: () => null },
      { path: "competitors/anuncios", lazy: () => import("@/features/competitors/anuncios-screen").then((m) => ({ Component: m.AnunciosScreen })), HydrateFallback: () => null },
      { path: "competitors/trafego", lazy: () => import("@/features/competitors/trafego-screen").then((m) => ({ Component: m.TrafegoScreen })), HydrateFallback: () => null },
      { path: "competitors/palavras", lazy: () => import("@/features/competitors/palavras-screen").then((m) => ({ Component: m.PalavrasScreen })), HydrateFallback: () => null },
      { path: "competitors/backlinks", lazy: () => import("@/features/competitors/backlinks-screen").then((m) => ({ Component: m.BacklinksScreen })), HydrateFallback: () => null },
      { path: "competitors/posicoes", lazy: () => import("@/features/competitors/posicoes-screen").then((m) => ({ Component: m.PosicoesScreen })), HydrateFallback: () => null },
      { path: "competitors/auditoria", lazy: () => import("@/features/competitors/auditoria-screen").then((m) => ({ Component: m.AuditoriaScreen })), HydrateFallback: () => null },
      { path: "trends", lazy: () => import("@/features/trends/trends-screen").then((m) => ({ Component: m.TrendsScreen })), HydrateFallback: () => null },
      { path: "geo", lazy: () => import("@/features/geo/geo-screen").then((m) => ({ Component: m.GeoScreen })), HydrateFallback: () => null },
      { path: "geo/perguntas", lazy: () => import("@/features/geo/perguntas-screen").then((m) => ({ Component: m.PerguntasDoGeoScreen })), HydrateFallback: () => null },
      { path: "geo/acoes", lazy: () => import("@/features/geo/acoes-screen").then((m) => ({ Component: m.AcoesDoGeoScreen })), HydrateFallback: () => null },
      { path: "services", Component: OcultoRedirect },
      { path: "integrations", lazy: () => import("@/features/integrations/integrations-screen").then((m) => ({ Component: m.IntegrationsScreen })), HydrateFallback: () => null },
      { path: "settings", lazy: () => import("@/features/settings/settings-screen").then((m) => ({ Component: m.SettingsScreen })), HydrateFallback: () => null },
      // 21 Conecte a The Growth à sua IA (PD-132): sob demanda.
      { path: "conectar-ia", lazy: () => import("@/features/conectar-ia/conectar-ia-screen").then((m) => ({ Component: m.ConectarIaScreen })), HydrateFallback: () => null },
      { path: "onboarding", lazy: () => import("@/features/onboarding/onboarding-screen").then((m) => ({ Component: m.OnboardingScreen })), HydrateFallback: () => null },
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
  { path: "/certificados/:codigo", lazy: () => import("@/features/learn/certificate-validation-screen").then((m) => ({ Component: m.CertificateValidationScreen })), HydrateFallback: () => null },
  // Dashboard compartilhado (16.3 · PD-091): fora da shell, sem login e só leitura; carrega sob demanda.
  { path: "/compartilhado/:token", lazy: () => import("@/features/dashboards/shared-dashboard-screen").then((m) => ({ Component: m.SharedDashboardScreen })), HydrateFallback: () => null },
  // Relatório compartilhado (08.6 · PD-211): fora da shell, sem login, a última versão gerada; e a impressão em PDF.
  { path: "/relatorio/:token", lazy: () => import("@/features/reports/relatorio-compartilhado-screen").then((m) => ({ Component: m.RelatorioCompartilhadoScreen })), HydrateFallback: () => null },
  { path: "/reports/imprimir/:execucaoId", lazy: () => import("@/features/reports/imprimir-relatorio-screen").then((m) => ({ Component: m.ImprimirRelatorioScreen })), HydrateFallback: () => null },
  // Galeria da biblioteca de widgets (PD-104): só em desenvolvimento, fora do login; o build de produção não tem a rota.
  ...(import.meta.env.DEV ? [{ path: "/dev/widgets", lazy: () => import("@/features/dev/galeria-de-widgets").then((m) => ({ Component: m.GaleriaDeWidgets })), HydrateFallback: () => null }] : []),
]))

/** Toda rota de cima ganha a tela de erro: arquivo de versão antiga recarrega sozinho (versao-nova.tsx); o resto diz o que houve. */
function comErroDaTela(rotas: RouteObject[]): RouteObject[] {
  return rotas.map((r) => ({ ErrorBoundary: ErroDaTela, ...r }))
}
