import { createBrowserRouter } from "react-router"

import { AppShell } from "@/components/shell/app-shell"
import { AgentsScreen } from "@/features/agents/agents-screen"
import { CommerceScreen } from "@/features/commerce/commerce-screen"
import { CrmScreen } from "@/features/crm/crm-screen"
import { DashboardsScreen } from "@/features/dashboards/dashboards-screen"
import { ProductDetailScreen } from "@/features/commerce/product-detail-screen"
import { GoalsScreen } from "@/features/goals/goals-screen"
import { HomeScreen } from "@/features/home/home-screen"
import { InsightDetailScreen } from "@/features/intelligence/insight-detail-screen"
import { IntegrationsScreen } from "@/features/integrations/integrations-screen"
import { IntelligenceScreen } from "@/features/intelligence/intelligence-screen"
import { CertificateValidationScreen } from "@/features/learn/certificate-validation-screen"
import { CourseDetailScreen } from "@/features/learn/course-detail-screen"
import { LearnScreen } from "@/features/learn/learn-screen"
import { LessonScreen } from "@/features/learn/lesson-screen"
import { OnboardingScreen } from "@/features/onboarding/onboarding-screen"
import { CampaignDetailScreen } from "@/features/performance/campaign-detail-screen"
import { PerformanceScreen } from "@/features/performance/performance-screen"
import { PlaybookDetailScreen } from "@/features/processes/playbook-detail-screen"
import { PlaybooksScreen } from "@/features/processes/playbooks-screen"
import { ToolsScreen } from "@/features/processes/tools-screen"
import { ReportsScreen } from "@/features/reports/reports-screen"
import { RoutinesScreen } from "@/features/routines/routines-screen"
import { ServicesScreen } from "@/features/services/services-screen"
import { SettingsScreen } from "@/features/settings/settings-screen"

// Navegação decidida em docs/product/information-architecture.md (PD-001..044); o menu é o do print (PD-044).
// Ask AI não é rota: vive na shell (src/components/shell/ask-panel.tsx).
export const router = createBrowserRouter([
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true, Component: HomeScreen },
      { path: "dashboards", Component: DashboardsScreen },
      { path: "performance", Component: PerformanceScreen },
      { path: "performance/campaigns/:campaignId", Component: CampaignDetailScreen },
      { path: "commerce", Component: CommerceScreen },
      { path: "commerce/products/:productId", Component: ProductDetailScreen },
      { path: "intelligence", Component: IntelligenceScreen },
      { path: "intelligence/:insightId", Component: InsightDetailScreen },
      { path: "agents", Component: AgentsScreen },
      // A conversa carrega sob demanda: AI Elements traz markdown e realce de código (ADR-001).
      // A conversa carrega sob demanda (AI Elements fora do bundle das telas). Aberta direto pelo endereço, a shell
      // aparece e o miolo fica vazio o instante do carregamento; sem isto o roteador avisa no console a cada abertura.
      { path: "agents/:agentId", lazy: () => import("@/features/agents/agent-chat-screen").then((m) => ({ Component: m.AgentChatScreen })), HydrateFallback: () => null },
      { path: "goals", Component: GoalsScreen },
      { path: "reports", Component: ReportsScreen },
      { path: "routines", Component: RoutinesScreen },
      { path: "learn", Component: LearnScreen },
      { path: "learn/:courseId", Component: CourseDetailScreen },
      { path: "learn/:courseId/:lessonId", Component: LessonScreen },
      { path: "playbooks", Component: PlaybooksScreen },
      // Playbook é processo (Q37 A · PD-050): o detalhe tem as etapas, com âncora `#etapa-N`.
      { path: "playbooks/:playbookId", Component: PlaybookDetailScreen },
      { path: "tools", Component: ToolsScreen },
      { path: "crm", Component: CrmScreen },
      { path: "services", Component: ServicesScreen },
      { path: "integrations", Component: IntegrationsScreen },
      { path: "settings", Component: SettingsScreen },
      { path: "onboarding", Component: OnboardingScreen },
    ],
  },
  // Validação do certificado (09.3 · PD-035): fora da shell, é a página que abre quem recebe o link.
  { path: "/certificados/:codigo", Component: CertificateValidationScreen },
])
