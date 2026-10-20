import { Navigate, useLocation, useParams } from "react-router"

// Endereços que saíram do menu na revisão de 24/09 (PD-065) e seguem abrindo o lugar certo: link antigo,
// notificação guardada e favorito do navegador não caem numa tela vazia.

/** Programação virou o resumo da IA de Relatórios (PD-066 · PD-092): `?leitura=` vira `?resumo=`, `?nova=1` segue, e sem
 * nenhum dos dois abre a aba Resumos da IA. */
export function RoutinesRedirect() {
  const params = new URLSearchParams(useLocation().search)
  const next = new URLSearchParams()
  const leitura = params.get("leitura")
  if (leitura) next.set("resumo", leitura)
  if (params.get("nova") === "1") next.set("nova", "1")
  if (!leitura && params.get("nova") !== "1") next.set("aba", "resumos")
  return <Navigate to={`/reports?${next}`} replace />
}

/** Playbooks e Ferramentas viraram categorias da galeria de Processos (PD-072). */
export function PlaybookRedirect() {
  const { playbookId } = useParams()
  return <Navigate to={playbookId ? `/processes?item=${encodeURIComponent(playbookId)}` : "/processes?categoria=playbooks"} replace />
}
export const ToolsRedirect = () => <Navigate to="/processes?categoria=ferramentas" replace />

/** CRM virou conector (PD-069 · PD-074). */
export const CrmRedirect = () => <Navigate to="/integrations?categoria=crm" replace />

/** Formações e Serviços ficam ocultos no The Growth OS (PD-103): o endereço antigo abre o Início. */
export const OcultoRedirect = () => <Navigate to="/" replace />
