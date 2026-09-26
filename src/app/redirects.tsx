import { Navigate, useLocation, useParams } from "react-router"

// Endereços que saíram do menu na revisão de 24/09 (PD-061) e seguem abrindo o lugar certo: link antigo,
// notificação guardada e favorito do navegador não caem numa tela vazia.

/** Programação virou o resumo da IA de Relatórios (PD-062): `?leitura=` vira `?resumo=`, `?nova=1` segue. */
export function RoutinesRedirect() {
  const params = new URLSearchParams(useLocation().search)
  const next = new URLSearchParams()
  const leitura = params.get("leitura")
  if (leitura) next.set("resumo", leitura)
  if (params.get("nova") === "1") next.set("nova", "1")
  const q = next.toString()
  return <Navigate to={`/reports${q ? `?${q}` : ""}`} replace />
}

/** Playbooks e Ferramentas viraram categorias da galeria de Processos (PD-068). */
export function PlaybookRedirect() {
  const { playbookId } = useParams()
  return <Navigate to={playbookId ? `/processes?item=${encodeURIComponent(playbookId)}` : "/processes?categoria=playbooks"} replace />
}
export const ToolsRedirect = () => <Navigate to="/processes?categoria=ferramentas" replace />

/** CRM virou conector (PD-065 · PD-070). */
export const CrmRedirect = () => <Navigate to="/integrations?categoria=crm" replace />
