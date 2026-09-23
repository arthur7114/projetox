import { SoonArea } from "@/components/domain/soon-area"

// Processos › Ferramentas (PD-044): área em breve. PRD: catálogo pesquisável de ferramentas práticas —
// cada uma diz o que entrega e quais campos pede; as usadas por último podem aparecer no Início.
export function ToolsScreen() {
  return (
    <SoonArea
      title="Ferramentas"
      lead="Calculadoras, diagnósticos, matrizes e modelos de planejamento: você preenche os campos e recebe o resultado."
      planned={["Catálogo com busca e categorias", "O que cada ferramenta entrega e quais campos pede", "Favoritas, histórico e as usadas por último no Início"]}
      today={[
        { label: "Ver Playbooks", to: "/playbooks" },
        { label: "Ver agentes do Marketing OS", to: "/agents" },
      ]}
    />
  )
}
