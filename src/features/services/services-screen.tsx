import { Send } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { usePersistentState } from "@/lib/persist"
import { activeCompany } from "@/mocks/companies"
import { SERVICES, type Service, type ServiceKind, type ServiceRequest } from "@/mocks/services"
import { currentUser } from "@/mocks/misc"

const TIPOS: ServiceKind[] = ["Agência", "Consultoria"]
/** Hoje no protótipo é 21 set. */
const HOJE = "21 set"

// 19 Serviços (screen-contracts.md › 19 · PD-073): catálogo do grupo The Growth com Solicitar. O pedido fica na tela,
// da empresa ativa; a equipe responde fora da plataforma. Filtro por tipo na URL (`?tipo=`).
export function ServicesScreen() {
  const [params, setParams] = useSearchParams()
  const tipo = TIPOS.find((t) => t.toLowerCase() === params.get("tipo")?.toLowerCase()) ?? null
  const [pedidos, setPedidos] = usePersistentState<ServiceRequest[]>("servicos:pedidos", [])
  const [aberto, setAberto] = useState<Service | null>(null)
  const [need, setNeed] = useState("")
  const [contact, setContact] = useState(currentUser.email ?? "")
  const [erro, setErro] = useState<string | null>(null)
  const [nota, setNota] = useState<string | null>(null)
  const voltaFoco = useRef<HTMLElement | null>(null)
  const lista = SERVICES.filter((s) => !tipo || s.kind === tipo)
  useAskScreenContext("Serviços", [`${SERVICES.length} serviços`, ...pedidos.map((p) => `Pedido: ${SERVICES.find((s) => s.id === p.serviceId)?.name} em ${p.when}`)])

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 4000)
    return () => clearTimeout(t)
  }, [nota])

  const abrir = (s: Service, from: HTMLElement) => {
    voltaFoco.current = from
    setNeed("")
    setErro(null)
    setAberto(s)
  }
  const fechar = () => {
    setAberto(null)
    requestAnimationFrame(() => voltaFoco.current?.focus())
  }
  const enviar = () => {
    if (!aberto) return
    if (!need.trim()) {
      setErro("Conte em uma frase o que você precisa.")
      document.getElementById("servico-necessidade")?.focus()
      return
    }
    setPedidos((p) => [{ id: `sp-${Date.now()}`, serviceId: aberto.id, when: HOJE, need: need.trim(), contact: contact.trim() }, ...p])
    setNota("Pedido enviado. A equipe responde em até 1 dia útil.")
    fechar()
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Serviços</h1>
          <p className="text-sm text-muted-foreground">Agência e consultoria do grupo The Growth</p>
        </div>
        <ExplorerSubNav label="Tipo de serviço">
          <button type="button" onClick={() => setParams({}, { replace: true })} aria-pressed={!tipo} className={!tipo ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
            Todos
          </button>
          {TIPOS.map((t) => (
            <button key={t} type="button" onClick={() => setParams({ tipo: t.toLowerCase() }, { replace: true })} aria-pressed={tipo === t} className={tipo === t ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              {t}
            </button>
          ))}
        </ExplorerSubNav>
        <StatusNote message={nota} />
      </header>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((s) => (
          <li key={s.id}>
            <Card size="sm" className="h-full gap-0 py-0">
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-heading text-base leading-snug font-semibold tracking-tight">{s.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {s.kind} · {s.format}
                  </p>
                </div>
                <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-foreground/85 marker:text-muted-foreground">
                  {s.delivers.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-muted-foreground">Sob proposta</span>
                  <Button size="sm" onClick={(e) => abrir(s, e.currentTarget)}>
                    Solicitar
                  </Button>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      {pedidos.length > 0 && (
        <Panel flat title={`Seus pedidos · ${pedidos.length}`} titleId="pedidos">
          <ul className="divide-y divide-border/70">
            {pedidos.map((p) => (
              <li key={p.id} className="grid grid-cols-1 gap-1 py-2.5 text-sm first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_6rem_7rem] sm:items-center sm:gap-6">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{SERVICES.find((s) => s.id === p.serviceId)?.name ?? "Serviço"}</span>
                  <span className="truncate text-xs text-muted-foreground">{p.need}</span>
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">{p.when}</span>
                <span className="text-xs text-muted-foreground">Em análise</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Dialog open={!!aberto} onOpenChange={(v) => { if (!v) fechar() }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Solicitar {aberto?.name.toLowerCase()}</DialogTitle>
            <DialogDescription>
              Para a {activeCompany.name}. A equipe da The Growth responde com uma proposta.
            </DialogDescription>
          </DialogHeader>
          <form
            id="form-servico"
            noValidate
            className="flex flex-col gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              enviar()
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="servico-necessidade">O que você precisa</Label>
              <Textarea id="servico-necessidade" value={need} onChange={(e) => setNeed(e.target.value)} placeholder="Ex.: o CPA subiu e não sabemos se é a campanha ou a página." aria-invalid={!!erro} aria-describedby={erro ? "servico-erro" : undefined} autoFocus />
              {erro && (
                <span id="servico-erro" className="text-xs text-destructive">
                  {erro}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="servico-contato">Melhor contato</Label>
              <Input id="servico-contato" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="E-mail ou WhatsApp" />
            </div>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" form="form-servico">
              <Send data-icon="inline-start" />
              Enviar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
