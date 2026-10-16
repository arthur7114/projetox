// Serviços do grupo The Growth (PD-073 · PD-094): agência (execução e implantação) e consultoria (acompanhamento
// estratégico), o que o PRD chama de direcionar para os serviços do grupo. É conteúdo do produto, sem preço ("sob
// proposta"). O banco guarda o `id` do serviço no pedido: id publicado não muda.

export type TipoDeServico = "Agência" | "Consultoria"
export const TIPOS_DE_SERVICO: TipoDeServico[] = ["Agência", "Consultoria"]

export type Servico = {
  id: string
  nome: string
  tipo: TipoDeServico
  /** O que o serviço entrega, em três itens. */
  entrega: string[]
  /** "Projeto de 2 semanas" · "Mensal". */
  formato: string
}

export const servicos: Servico[] = [
  { id: "rastreamento", nome: "Implantação de rastreamento", tipo: "Agência", entrega: ["GA4 e Tag Manager configurados", "Conversões na Meta Ads e no Google Ads", "Convenção de UTM aplicada"], formato: "Projeto de 2 semanas" },
  { id: "auditoria", nome: "Auditoria de contas de mídia", tipo: "Agência", entrega: ["Leitura de estrutura, públicos e criativos", "Desperdício de verba apontado", "Plano de correção em ordem"], formato: "Projeto de 1 semana" },
  { id: "gestao-midia", nome: "Gestão de mídia paga", tipo: "Agência", entrega: ["Meta Ads e Google Ads no dia a dia", "Criativos renovados todo mês", "Relatório semanal pela plataforma"], formato: "Mensal" },
  { id: "pagina", nome: "Otimização de página de destino", tipo: "Agência", entrega: ["Checagem da página e do formulário", "Nova versão escrita e desenhada", "Teste A/B com a atual"], formato: "Projeto de 3 semanas" },
  { id: "crm", nome: "Implantação de CRM", tipo: "Agência", entrega: ["RD Station CRM, HubSpot ou Pipedrive no ar", "Funil e critério de lead qualificado", "Integração com o site e o WhatsApp"], formato: "Projeto de 4 semanas" },
  { id: "funil", nome: "Diagnóstico de funil", tipo: "Agência", entrega: ["Funil medido da mídia à venda", "Etapa que mais perde, com evidência", "Três correções priorizadas"], formato: "Projeto de 2 semanas" },
  { id: "consultoria", nome: "Consultoria mensal de growth", tipo: "Consultoria", entrega: ["Reunião quinzenal com um consultor", "Metas e plano do mês revisados", "Acesso às formações para o time"], formato: "Mensal" },
  { id: "mentoria", nome: "Mentoria do time de marketing", tipo: "Consultoria", entrega: ["Encontros com o time, por cargo", "Rotina de análise e reunião de resultados", "Playbooks aplicados à sua operação"], formato: "Mensal, por 3 meses" },
]

export const acharServico = (id: string) => servicos.find((s) => s.id === id)
