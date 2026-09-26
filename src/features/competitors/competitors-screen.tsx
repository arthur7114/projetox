import { SoonArea } from "@/components/domain/soon-area"

// Análise competitiva (PD-061): área em breve no lugar que era do E-commerce no menu. PRD: competitiva orgânica e
// bibliotecas de anúncios como capacidade futura; aqui fica o que vem e o que usar hoje.
export function CompetitorsScreen() {
  return (
    <SoonArea
      title="Análise competitiva"
      lead="Os anúncios, as ofertas e a presença dos seus concorrentes, lado a lado com os seus."
      planned={["Anúncios ativos dos concorrentes na Meta Ads e no Google Ads, com criativo e há quanto tempo estão no ar", "Investimento estimado e volume de anúncios por concorrente", "Comparação dos seus criativos e ofertas com os deles"]}
      today={[
        { label: "Ver seus criativos", to: "/dashboards/criativos" },
        { label: "Pedir ao Marketing OS", to: "/agents" },
      ]}
    />
  )
}
