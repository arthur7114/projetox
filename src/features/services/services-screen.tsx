import { SoonArea } from "@/components/domain/soon-area"

// Serviços (PD-044): área em breve. PRD: a plataforma direciona para agência (execução e implantação) e
// consultoria (acompanhamento estratégico) do grupo The Growth (PD-045).
export function ServicesScreen() {
  return (
    <SoonArea
      title="Serviços"
      lead="Agência e consultoria do grupo The Growth, para quando a equipe precisar de mais mãos."
      planned={["Agência: execução e implantação", "Consultoria: acompanhamento estratégico"]}
      today={[
        { label: "Ver Formações", to: "/learn" },
        { label: "Ver Playbooks", to: "/playbooks" },
      ]}
    />
  )
}
