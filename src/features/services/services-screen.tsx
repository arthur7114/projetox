import { SoonArea } from "@/components/domain/soon-area"

// Serviços (PD-044): área em breve. PRD: a plataforma direciona para agência (execução e implantação) e
// consultoria (acompanhamento estratégico) — marca Growth Co. (PD-022 · conflito C7).
export function ServicesScreen() {
  return (
    <SoonArea
      title="Serviços"
      lead="Para quando a equipe precisar de mais mãos: agência e consultoria da Growth Co."
      planned={["Agência: execução e implantação", "Consultoria: acompanhamento estratégico"]}
      today={[
        { label: "Ver Formações", to: "/learn" },
        { label: "Ver Playbooks", to: "/playbooks" },
      ]}
    />
  )
}
