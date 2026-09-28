// Serviços do grupo The Growth (PD-073): catálogo de agência (execução e implantação) e consultoria (acompanhamento
// estratégico), o que o PRD chama de direcionar para os serviços do grupo. Serviços de exemplo até a lista
// definitiva; sem preço ("sob proposta"). Os pedidos são da empresa ativa (PD-042) e ficam no navegador (PD-036).

export type ServiceKind = "Agência" | "Consultoria"

export type Service = {
  id: string
  name: string
  kind: ServiceKind
  /** O que o serviço entrega, em três itens. */
  delivers: string[]
  /** "Projeto · 2 semanas" · "Mensal". */
  format: string
}

export const SERVICES: Service[] = [
  { id: "rastreamento", name: "Implantação de rastreamento", kind: "Agência", delivers: ["GA4 e Tag Manager configurados", "Conversões na Meta Ads e no Google Ads", "Convenção de UTM aplicada"], format: "Projeto de 2 semanas" },
  { id: "auditoria", name: "Auditoria de contas de mídia", kind: "Agência", delivers: ["Leitura de estrutura, públicos e criativos", "Desperdício de verba apontado", "Plano de correção em ordem"], format: "Projeto de 1 semana" },
  { id: "gestao-midia", name: "Gestão de mídia paga", kind: "Agência", delivers: ["Meta Ads e Google Ads no dia a dia", "Criativos renovados todo mês", "Relatório semanal pela plataforma"], format: "Mensal" },
  { id: "pagina", name: "Otimização de página de destino", kind: "Agência", delivers: ["Checagem da página e do formulário", "Nova versão escrita e desenhada", "Teste A/B com a atual"], format: "Projeto de 3 semanas" },
  { id: "crm", name: "Implantação de CRM", kind: "Agência", delivers: ["RD Station CRM, HubSpot ou Pipedrive no ar", "Funil e critério de lead qualificado", "Integração com o site e o WhatsApp"], format: "Projeto de 4 semanas" },
  { id: "funil", name: "Diagnóstico de funil", kind: "Agência", delivers: ["Funil medido da mídia à venda", "Etapa que mais perde, com evidência", "Três correções priorizadas"], format: "Projeto de 2 semanas" },
  { id: "consultoria", name: "Consultoria mensal de growth", kind: "Consultoria", delivers: ["Reunião quinzenal com um consultor", "Metas e plano do mês revisados", "Acesso às formações para o time"], format: "Mensal" },
  { id: "mentoria", name: "Mentoria do time de marketing", kind: "Consultoria", delivers: ["Encontros com o time, por cargo", "Rotina de análise e reunião de resultados", "Playbooks aplicados à sua operação"], format: "Mensal, 3 meses" },
]

export type ServiceRequest = { id: string; serviceId: string; when: string; need: string; contact: string }
