// Seeds de baixa profundidade (mock): Goals · Reports · Learn · Settings · Onboarding.

export type Goal = { id: string; metric: string; scope: string; target: string; current: string; progress: number; period: string; status: "on-track" | "at-risk" | "below"; source: string }
export const goals: Goal[] = [
  { id: "g1", metric: "Revenue", scope: "Company · Loja Acme", target: "R$ 200.000", current: "R$ 180.000", progress: 90, period: "Set 2026", status: "on-track", source: "Shopify" },
  { id: "g2", metric: "ROAS", scope: "Company · todas as plataformas", target: "4,0x", current: "4,3x", progress: 108, period: "Set 2026", status: "on-track", source: "Meta · Google" },
  { id: "g3", metric: "CPL", scope: "Meta Ads", target: "R$ 45", current: "R$ 50", progress: 89, period: "Set 2026", status: "below", source: "Meta Ads" },
  { id: "g4", metric: "CPL", scope: "Google Ads", target: "R$ 45", current: "R$ 42", progress: 107, period: "Set 2026", status: "on-track", source: "Google Ads" },
  { id: "g5", metric: "CVR", scope: "Loja Acme", target: "2,0%", current: "2,1%", progress: 105, period: "Set 2026", status: "on-track", source: "GA4 · Shopify" },
  { id: "g6", metric: "Spend (budget)", scope: "Company", target: "R$ 45.000", current: "R$ 42.000", progress: 93, period: "Set 2026", status: "at-risk", source: "Meta · Google" },
]
export const goalRules = [
  { id: "G1", label: "Metric below goal", enabled: true }, { id: "G2", label: "Metric above maximum goal", enabled: true }, { id: "G3", label: "Goal on track / reached", enabled: true },
  { id: "D1", label: "Result metric down", enabled: true }, { id: "D2", label: "Cost metric up", enabled: true }, { id: "D3", label: "Positive delta", enabled: false },
  { id: "B1", label: "Spend pacing above", enabled: true }, { id: "B2", label: "Spend pacing below", enabled: true },
  { id: "C1", label: "Revenue / orders change", enabled: true }, { id: "C2", label: "CVR drop with stable traffic", enabled: true }, { id: "C3", label: "Product growth", enabled: true }, { id: "C4", label: "Product decline", enabled: true }, { id: "C5", label: "High traffic, low CVR", enabled: true }, { id: "C6", label: "Media promoting declining product", enabled: false },
  { id: "Q1", label: "Source stale", enabled: true }, { id: "Q2", label: "Sync / auth error", enabled: true }, { id: "Q3", label: "Insufficient tracking / data", enabled: true },
]

export type Report = { id: string; name: string; scope: string; sections: string[]; schedule: string; recipients: string; lastRun: string; format: string }
export const reports: Report[] = [
  { id: "r1", name: "Executivo semanal", scope: "Company · Sep 01–30 vs anterior", sections: ["Resumo", "KPIs", "What changed", "Needs attention", "Recomendações"], schedule: "Toda segunda 08:00", recipients: "ceo@acme.com · growth@acme.com", lastRun: "16 Set", format: "Web · PDF · e-mail" },
  { id: "r2", name: "Mídia · Meta + Google", scope: "Growth · mensal", sections: ["Spend", "Conversions", "CPL", "ROAS", "Campanhas"], schedule: "Dia 1 · 09:00", recipients: "midia@acme.com", lastRun: "01 Set", format: "PDF · link" },
  { id: "r3", name: "Loja · produtos", scope: "Commerce · semanal", sections: ["Revenue", "Orders", "Top produtos", "Funil"], schedule: "Sexta 18:00", recipients: "ecommerce@acme.com", lastRun: "12 Set", format: "Web · e-mail" },
]
export type ReportRun = { id: string; reportId: string; when: string; format: string; by: string; note: string }
export const reportRuns: ReportRun[] = [
  { id: "run1", reportId: "r1", when: "16 Set · 08:00", format: "PDF · e-mail", by: "agenda", note: "CPL acima da meta destacado em Needs attention" },
  { id: "run2", reportId: "r3", when: "12 Set · 18:00", format: "Web · e-mail", by: "agenda", note: "Produto Z com CVR -40% no funil" },
  { id: "run3", reportId: "r1", when: "09 Set · 08:00", format: "PDF · e-mail", by: "agenda", note: "Receita +9% vs semana anterior" },
  { id: "run4", reportId: "r3", when: "05 Set · 18:00", format: "Web · e-mail", by: "agenda", note: "Produto W em alta: sessões +30%" },
  { id: "run5", reportId: "r2", when: "01 Set · 09:00", format: "PDF · link", by: "agenda", note: "Fechamento de agosto · ROAS 4,1x" },
  { id: "run6", reportId: "r1", when: "28 Ago · 14:12", format: "Web", by: "manual · Arthur", note: "Gerado a partir do Campaign Detail (Campanha X)" },
]
export const REPORT_SECTIONS = ["Resumo executivo", "KPIs vs meta", "What changed", "Needs attention", "Campanhas", "Produtos", "Funil", "Recomendações", "Próximas ações"]

export type Course = { id: string; title: string; path: string; lessons: number; done: number; duration: string; level: string }
export const paths = ["Fundamentos de Growth", "Mídia paga que converte", "E-commerce: da visita ao pedido", "IA aplicada à gestão"]
export const courses: Course[] = [
  { id: "c1", title: "Métricas que importam: ROAS, CPL, CVR", path: "Fundamentos de Growth", lessons: 6, done: 6, duration: "1h10", level: "Básico" },
  { id: "c2", title: "Estrutura de campanhas no Meta Ads", path: "Mídia paga que converte", lessons: 8, done: 5, duration: "2h", level: "Intermediário" },
  { id: "c3", title: "Diagnóstico de CPL alto", path: "Mídia paga que converte", lessons: 5, done: 0, duration: "50min", level: "Intermediário" },
  { id: "c4", title: "Funil de e-commerce e checkout", path: "E-commerce: da visita ao pedido", lessons: 7, done: 2, duration: "1h30", level: "Básico" },
  { id: "c5", title: "Tracking e UTMs sem dor", path: "Fundamentos de Growth", lessons: 4, done: 0, duration: "40min", level: "Básico" },
  { id: "c6", title: "Como ler uma recomendação de IA", path: "IA aplicada à gestão", lessons: 3, done: 3, duration: "30min", level: "Básico" },
]
export type Asset = { id: string; title: string; category: string; format: string; downloads: number; relatedCourse?: string; agent?: string }
export const assets: Asset[] = [
  { id: "a1", title: "Plano de mídia mensal", category: "Planejamento", format: "XLSX", downloads: 312, relatedCourse: "c2", agent: "media-plan" },
  { id: "a2", title: "Matriz de campanhas", category: "Planejamento", format: "XLSX", downloads: 204, relatedCourse: "c2", agent: "media-plan" },
  { id: "a3", title: "Checklist de landing page", category: "Conversão", format: "PDF", downloads: 528, relatedCourse: "c4", agent: "landing" },
  { id: "a4", title: "Templates de copy para anúncios", category: "Comunicação", format: "DOCX", downloads: 761, agent: "content" },
  { id: "a5", title: "Convenção de UTM", category: "Tracking", format: "Sheet", downloads: 189, relatedCourse: "c5", agent: "tracking" },
  { id: "a6", title: "Calendário comercial 2026", category: "Planejamento", format: "PDF", downloads: 402 },
]

export type Connection = { id: string; name: string; domain: "Growth" | "Commerce"; account: string; status: "Active" | "Syncing" | "AuthorizationRequired" | "Error" | "Disconnected"; lastSync: string }
export const connections: Connection[] = [
  { id: "meta", name: "Meta Ads", domain: "Growth", account: "Acme Meta · 1123", status: "Active", lastSync: "há 12 min" },
  { id: "google", name: "Google Ads", domain: "Growth", account: "Acme Google · 884-221", status: "Active", lastSync: "há 25 min" },
  { id: "ga4", name: "GA4", domain: "Growth", account: "acme.com.br · 3 fluxos", status: "Active", lastSync: "há 40 min" },
  { id: "shopify", name: "Shopify", domain: "Commerce", account: "loja principal", status: "Active", lastSync: "há 5 min" },
  { id: "nuvemshop", name: "Nuvemshop", domain: "Commerce", account: "—", status: "Disconnected", lastSync: "—" },
]
export const companyContext = { name: "Acme", segment: "Vestuário · D2C", model: "E-commerce próprio + marketplace", audience: "Mulheres 25–44, capitais", objectives: ["Crescer receita com ROAS ≥ 4,0x", "Reduzir CPL para R$ 45", "CVR da loja ≥ 2,0%"], channels: ["Meta Ads", "Google Ads", "E-mail", "WhatsApp"], offers: "Frete grátis acima de R$ 200 · Coleção Primavera" }
export const users = [{ name: "Arthur Brito", role: "Owner", email: "arthur@acme.com" }, { name: "Marina Souza", role: "Admin", email: "marina@acme.com" }, { name: "Agência Norte", role: "Member", email: "ops@agencianorte.com" }, { name: "Diretoria", role: "Viewer", email: "board@acme.com" }]
export const notifications = [{ label: "Alertas de alta severidade", inApp: true, email: true }, { label: "Insights e oportunidades", inApp: true, email: false }, { label: "Reports prontos", inApp: true, email: true }, { label: "Sync / conexão com erro", inApp: true, email: true }]
export const externalAI = { enabled: true, tools: ["get_metrics", "get_campaigns", "get_goals", "get_products", "get_insights"], clients: ["ChatGPT (MCP)", "Claude (MCP)"], lastAccess: "hoje 08:41 · Claude · get_insights" }
