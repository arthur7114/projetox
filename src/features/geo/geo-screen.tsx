import { SoonArea } from "@/components/domain/soon-area"

// Monitor de GEO (PD-061): área em breve. GEO = Generative Engine Optimization, a sigla do mercado (exceção do
// PD-023): onde a marca aparece quando alguém pergunta a uma IA.
export function GeoScreen() {
  return (
    <SoonArea
      title="Monitor de GEO"
      lead="Onde a sua marca aparece quando alguém pergunta a uma IA, e o que ela diz sobre você."
      planned={["Perguntas do seu mercado feitas ao ChatGPT, ao Gemini, ao Perplexity e à busca com IA do Google", "Em quais respostas a marca aparece, em que posição e ao lado de quais concorrentes", "As páginas e fontes que as IAs citam, e o que falta para ser citado"]}
      today={[
        { label: "Formações de Tráfego Orgânico", to: "/learn?categoria=Tráfego Orgânico" },
        { label: "Pedir ao Marketing OS", to: "/agents" },
      ]}
    />
  )
}
