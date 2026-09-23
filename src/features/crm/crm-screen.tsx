import { SoonArea } from "@/components/domain/soon-area"

// CRM (PD-044): item do menu do print, área em breve. O PRD prevê integrações com CRM e diz que o produto
// não substitui um CRM: ele lê o que o CRM registra para ligar mídia e venda.
export function CrmScreen() {
  return (
    <SoonArea
      title="CRM"
      lead="O funil comercial lido do seu CRM: os leads que viram oportunidade e venda, por campanha e canal. A Growth Co. lê o CRM; não substitui o CRM."
      planned={["Integração com RD Station CRM, HubSpot e Pipedrive", "Leads, oportunidades e vendas por campanha e canal", "Dashboard de Vendas e metas de vendas com dado do CRM"]}
      today={[
        { label: "Ver leads por campanha", to: "/performance" },
        { label: "Formações de Gestão de CRM", to: "/learn?categoria=Gestão de CRM" },
      ]}
    />
  )
}
