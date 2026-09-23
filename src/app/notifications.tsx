import { useCallback, useMemo, type ReactNode } from "react"

import { NotificationsContext, type AppNotification } from "@/app/notifications-context"
import { useConnections } from "@/app/use-connections"
import { useReports } from "@/app/use-reports"
import { useRoutines } from "@/app/use-routines"
import { useTriage } from "@/app/use-triage"
import { usePersistentState } from "@/lib/persist"
import { failureLine, gapTitle } from "@/lib/sources"
import { activeCompanyId, type CompanyId } from "@/mocks/companies"
import { dayValue } from "@/mocks/intelligence"
import { reportRuns as seedReportRuns } from "@/mocks/misc"
import { routineRuns as seedRoutineRuns } from "@/mocks/routines"
import { period } from "@/mocks/seed"

/** Hoje no protótipo: 21 set (segunda), 07:45 — a mesma data de Rotinas e Relatórios. */
const HOJE = 921
const SEV_LABEL = { high: "alta", medium: "média", info: "para saber", opportunity: "oportunidade" } as const
const STATUS_LABEL = { open: "", decided: ", decidido", seen: ", ignorado", snoozed: ", adiado", resolved: ", resolvido" } as const

/** O que já estava por ler quando a sessão começou, por empresa (o sino é da empresa · PD-042): o resto do seed chega lido. */
const SEED_UNREAD_BY: Record<CompanyId, string[]> = {
  norte: ["achado:mock-budget-pacing", "rotina:rr1", "rotina:rr2"],
  aurora: ["achado:aurora-cpl-implante", "rotina:rra1", "rotina:rra2"],
}
const SEED_UNREAD = new Set(SEED_UNREAD_BY[activeCompanyId])
const SEED_RUNS = new Set([...seedRoutineRuns.map((r) => `rotina:${r.id}`), ...seedReportRuns.map((r) => `relatorio:${r.id}`)])

/** "21 set · 07:30" → ordenável; "… · agora" (gerado na sessão) fica acima de tudo, pelo id. */
function sortKey(when: string, id: string): number {
  if (/agora/.test(when)) return 1e8 + (Number(id.replace(/\D/g, "")) % 1e7)
  const hm = when.match(/(\d{2}):(\d{2})/)
  return dayValue(when) * 1e4 + (hm ? Number(hm[1]) * 100 + Number(hm[2]) : 0)
}

/** "21 set · 07:30" → "hoje, 07:30"; "20 set · 07:30" → "ontem, 07:30". */
function whenLabel(when: string): string {
  if (/agora/.test(when)) return "agora"
  const d = dayValue(when)
  const hm = when.match(/\d{2}:\d{2}/)?.[0]
  if (d === HOJE) return hm ? `hoje, ${hm}` : "hoje"
  if (d === HOJE - 1) return hm ? `ontem, ${hm}` : "ontem"
  return when.split(" · ")[0]
}

// Notificações no aplicativo — ver `notifications-context.ts`. Fica dentro da triagem para ler a fila,
// as execuções de rotina e de relatório e as preferências de Configurações › Notificações.
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { allItems, statusOf } = useTriage()
  const { runs: routineRuns, routines } = useRoutines()
  const { runs: reportRuns, reports } = useReports()
  const { connections, notifications: prefs, failureOf } = useConnections()
  const [readIds, setReadIds] = usePersistentState<string[]>("notificacoes:lidas", [])

  const inApp = useCallback((label: string) => prefs.find((p) => p.label === label)?.inApp ?? false, [prefs])

  const items = useMemo(() => {
    const out: Omit<AppNotification, "unread">[] = []
    // Achados: alta severidade e o resto têm preferências separadas (Configurações › Notificações).
    for (const i of allItems) {
      if (!inApp(i.severity === "high" ? "Alertas de alta severidade" : "Achados e oportunidades")) continue
      out.push({
        id: `achado:${i.id}`,
        kind: "achado",
        label: `Achado, ${SEV_LABEL[i.severity]}${STATUS_LABEL[statusOf(i.id)]}`,
        title: i.title,
        detail: `${i.entity.name} · ${i.summary}`,
        when: whenLabel(i.detectedAt),
        sort: sortKey(i.detectedAt, i.id),
        to: `/intelligence/${i.id}`,
        severity: i.severity,
      })
    }
    // Rotinas: a entrega é escolhida em cada rotina; só "Notificação no aplicativo" chega aqui.
    for (const r of routineRuns) {
      if (r.delivery !== "Notificação no aplicativo") continue
      out.push({
        id: `rotina:${r.id}`,
        kind: "rotina",
        label: "Resultado de rotina",
        title: routines.find((x) => x.id === r.routineId)?.name ?? r.routineName ?? "Rotina excluída",
        detail: r.note,
        when: whenLabel(r.when),
        sort: sortKey(r.when, r.id),
        to: `/routines?leitura=${r.id}`,
      })
    }
    // Relatórios prontos: execuções entregues no aplicativo.
    if (inApp("Relatórios prontos")) {
      for (const r of reportRuns) {
        if (!r.format.includes("No aplicativo")) continue
        out.push({
          id: `relatorio:${r.id}`,
          kind: "relatorio",
          label: "Relatório pronto",
          title: reports.find((x) => x.id === r.reportId)?.name ?? "Relatório excluído",
          detail: r.note,
          when: whenLabel(r.when),
          sort: sortKey(r.when, r.id),
          to: `/reports?execucao=${r.id}`,
        })
      }
    }
    // Falha de integração (PRD § 31 · PD-055): erro de sincronização ou autorização expirada; desconectar por
    // escolha não é falha. Fica no topo enquanto durar, com a hora em que aconteceu.
    if (inApp("Erro de sincronização ou conexão")) {
      for (const c of connections) {
        if (c.status !== "Erro" && c.status !== "Autorização expirada") continue
        const f = failureOf(c.id)
        const expirada = c.status === "Autorização expirada"
        out.push({
          // Cada falha é uma notificação: a mesma fonte que falhar de novo depois de resolvida chega não lida.
          id: `conexao:${c.id}:${c.status}${f ? `:${f.seq}` : ""}`,
          kind: "conexao",
          label: "Falha de integração",
          title: gapTitle([c]),
          detail: failureLine(c, f, period.dataUntil),
          when: f ? whenLabel(f.at) : "agora",
          sort: 2e8 + (f ? f.seq % 1e7 : 0),
          // Autorização expirada abre o reconectar da própria fonte (PD-043); o erro de sincronização, a lista,
          // onde a linha diz a próxima tentativa e tem "Tentar agora" (Q43 B).
          to: expirada ? `/integrations?conectar=${c.id}` : "/integrations",
        })
      }
    }
    const lidas = new Set(readIds)
    return out
      .map((n) => ({ ...n, unread: !lidas.has(n.id) && (SEED_UNREAD.has(n.id) || (n.kind !== "achado" && !SEED_RUNS.has(n.id))) }))
      .sort((a, b) => b.sort - a.sort)
      .slice(0, 20)
  }, [allItems, statusOf, routineRuns, routines, reportRuns, reports, connections, failureOf, inApp, readIds])

  const markRead = useCallback((id: string) => setReadIds((ids) => (ids.includes(id) ? ids : [...ids, id])), [setReadIds])
  const markAllRead = useCallback(() => setReadIds((ids) => [...new Set([...ids, ...items.map((n) => n.id)])]), [items, setReadIds])
  const unread = items.filter((n) => n.unread).length

  const value = useMemo(() => ({ items, unread, markRead, markAllRead }), [items, unread, markRead, markAllRead])
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}
