import { useNavigate } from "react-router"

import type { EstadoDaAbertura } from "@/lib/conta/agentes"
import { mudarAcao, pedidoDaAcao, type Acao, type MonitorDeGeo } from "@/lib/conta/geo"

// "Fazer com agente" (PD-224): a ação passa a Em andamento e o Planejador de conteúdo abre com o pedido pronto (a ação,
// o porquê, as perguntas com quem as IAs citam e as fontes), enviado como a primeira mensagem (PD-141). Sem a IA do
// espaço, o próprio agente diz o que falta (PD-142).

export const AGENTE_DO_GEO = "content-plan"

export function useFazerComAgente(dados: MonitorDeGeo) {
  const navigate = useNavigate()
  return async (a: Acao) => {
    if (a.estado === "a_fazer") await mudarAcao(a.id, "andamento")
    const marca = dados.marcas.find((m) => m.tipo === "propria")?.nome ?? null
    navigate(`/agents/${AGENTE_DO_GEO}`, { state: { pedido: pedidoDaAcao(a, dados.painel, marca) } satisfies EstadoDaAbertura })
  }
}
