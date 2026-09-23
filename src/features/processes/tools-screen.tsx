import { SoonArea } from "@/components/domain/soon-area"

// Processos › Ferramentas (PD-044): área em breve. PRD: catálogo pesquisável de ferramentas práticas —
// cada uma diz o que entrega e quais campos pede; as usadas por último podem aparecer no Início.
export function ToolsScreen() {
  return (
    <SoonArea
      title="Ferramentas"
      lead="Ferramentas práticas para planejar e executar: você preenche os campos e recebe o resultado pronto."
      planned={["Catálogo com busca e categorias", "Cada ferramenta diz o que entrega e quais campos pede", "Favoritas, histórico e as usadas por último no Início"]}
      today={[
        { label: "Ver Playbooks", to: "/playbooks" },
        { label: "Ver agentes do Marketing OS", to: "/agents" },
      ]}
    />
  )
}
