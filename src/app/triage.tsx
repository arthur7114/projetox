import { useCallback, useMemo, useState, type ReactNode } from "react"

import { FOLLOW_UP_DATE, TriageContext, type Decision, type ProposalRecord, type TriageChange } from "@/app/triage-context"
import { useGoals } from "@/app/use-goals"
import { verificationOf } from "@/lib/verification"
import { byPriority, items as seed, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
import { usePersistentState } from "@/lib/persist"

const FOLLOW_UP = FOLLOW_UP_DATE

// Estado de triagem de Intelligence — ver `triage-context.ts` para o contrato do valor.
export function TriageProvider({ children }: { children: ReactNode }) {
  // Uma regra desligada em Goals não produz item: o on/off de PD-020 precisa ser observável no feed.
  const { isRuleActive } = useGoals()
  // Persistido no navegador (PD-036): recarregar a página não desfaz a triagem nem as decisões.
  const [statuses, setStatuses] = usePersistentState<Record<string, ItemStatus>>("triagem:status", () => Object.fromEntries(seed.map((i) => [i.id, i.status])))
  const [lastChange, setLastChange] = useState<TriageChange | null>(null)
  // O produto promete "nada executa, mas tudo fica registrado": o registro não pode morrer ao navegar.
  const [records, setRecords] = usePersistentState<Record<string, { at: string; text: string }[]>>("triagem:registros", {})
  // Decisão registrada tem data de verificação: 7 dias depois do dia dos dados (19 set no seed).
  const [followUps, setFollowUps] = usePersistentState<Record<string, string>>("triagem:acompanhamento", {})

  const statusOf = useCallback((id: string) => statuses[id] ?? "open", [statuses])

  const setStatus = useCallback(
    (item: Pick<IntelligenceItem, "id" | "title">, to: ItemStatus) => {
      setStatuses((m) => {
        const from = m[item.id] ?? "open"
        setLastChange({ id: item.id, title: item.title, from, to })
        return { ...m, [item.id]: to }
      })
      setFollowUps((m) => (to === "decided" ? { ...m, [item.id]: FOLLOW_UP } : m))
    },
    [setFollowUps, setStatuses]
  )

  const undoLast = useCallback(() => {
    setLastChange((c) => {
      if (c) setStatuses((m) => ({ ...m, [c.id]: c.from }))
      return null
    })
  }, [setStatuses])

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const recordsOf = useCallback((id: string) => records[id] ?? [], [records])
  const addRecord = useCallback((id: string, text: string) => {
    setRecords((m) => ({ ...m, [id]: [{ at: "hoje", text }, ...(m[id] ?? [])] }))
  }, [setRecords])

  // Ordem da fila = severidade × recência (detection-rules.md › Convenções): o Feed listava a média de
  // CPL antes da alta de CVR porque seguia a ordem do seed.
  const allItems = useMemo(() => seed.filter((i) => isRuleActive(i.detection.ruleId)).sort(byPriority), [isRuleActive])
  const openItems = useMemo(() => allItems.filter((i) => (statuses[i.id] ?? "open") === "open"), [allItems, statuses])
  const decidedItems = useMemo(() => allItems.filter((i) => statuses[i.id] === "decided"), [allItems, statuses])
  const followUpOf = useCallback((id: string) => followUps[id] ?? null, [followUps])

  // Uma decisão tem texto, critério e data. O critério vem da regra que abriu o achado: é ela que
  // relê o dado na verificação (lib/verification.ts).
  const [decisions, setDecisions] = usePersistentState<Record<string, Decision>>("triagem:decisoes", {})
  const decide = useCallback(
    (item: IntelligenceItem, text: string) => {
      const d: Decision = { text, criterion: verificationOf(item), followUp: FOLLOW_UP }
      setDecisions((m) => ({ ...m, [item.id]: d }))
      setRecords((m) => ({ ...m, [item.id]: [{ at: "hoje", text: `Decisão registrada: ${text}. Verificar em ${d.followUp}: ${d.criterion}.` }, ...(m[item.id] ?? [])] }))
      setStatus(item, "decided")
    },
    [setStatus, setDecisions, setRecords]
  )
  const decisionOf = useCallback((id: string) => decisions[id] ?? null, [decisions])

  // Proposta de agente registrada (PD-062): entra no histórico e o status fica como está. A chave é a proposta,
  // então abrir a prévia de novo pela conversa não registra duas vezes.
  const [proposals, setProposals] = usePersistentState<Record<string, ProposalRecord>>("triagem:propostas", {})
  const recordProposal = useCallback(
    (item: Pick<IntelligenceItem, "id">, proposalId: string, text: string) => {
      if (proposals[proposalId]) return
      setProposals((m) => ({ ...m, [proposalId]: { achadoId: item.id, text } }))
      setRecords((m) => ({ ...m, [item.id]: [{ at: "hoje", text }, ...(m[item.id] ?? [])] }))
    },
    [proposals, setProposals, setRecords]
  )
  const undoProposal = useCallback(
    (proposalId: string) => {
      const p = proposals[proposalId]
      if (!p) return
      setProposals((m) => {
        const next = { ...m }
        delete next[proposalId]
        return next
      })
      setRecords((m) => {
        const list = m[p.achadoId] ?? []
        const i = list.findIndex((r) => r.text === p.text)
        return i < 0 ? m : { ...m, [p.achadoId]: [...list.slice(0, i), ...list.slice(i + 1)] }
      })
    },
    [proposals, setProposals, setRecords]
  )
  const proposalOf = useCallback((id: string) => proposals[id] ?? null, [proposals])

  const value = useMemo(
    () => ({ statusOf, setStatus, lastChange, undoLast, clearLastChange, allItems, openItems, decidedItems, followUpOf, recordsOf, addRecord, decide, decisionOf, recordProposal, undoProposal, proposalOf }),
    [statusOf, setStatus, lastChange, undoLast, clearLastChange, allItems, openItems, decidedItems, followUpOf, recordsOf, addRecord, decide, decisionOf, recordProposal, undoProposal, proposalOf]
  )
  return <TriageContext.Provider value={value}>{children}</TriageContext.Provider>
}
