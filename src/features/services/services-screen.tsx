import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { useConta } from "@/app/use-conta"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { acharServico, servicos, TIPOS_DE_SERVICO, type Servico } from "@/content/servicos"
import { dataCurta, pedirServico, STATUS_DO_PEDIDO, textoDoErro, usePedidosDeServico } from "@/lib/conta/conteudo"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

// 19 Serviços (screen-contracts.md › 19 · PD-073 · PD-094): catálogo do grupo The Growth (`src/content/servicos.ts`)
// com Solicitar. O pedido é da empresa aberta e fica no banco, com quem pediu; o time da The Growth recebe por e-mail
// e responde fora da plataforma, e o andamento aparece em "Seus pedidos". Filtro por tipo na URL (`?tipo=`).
export function ServicesScreen() {
  const conta = useConta()
  const empresa = empresaAberta
  const pessoa = conta.modo === "dentro" ? conta.eu?.pessoa : null
  const emailDaConta = conta.modo === "dentro" ? (pessoa?.email ?? conta.usuario.email) : ""
  const [params, setParams] = useSearchParams()
  const tipo = TIPOS_DE_SERVICO.find((t) => t.toLowerCase() === params.get("tipo")?.toLowerCase()) ?? null
  const { dados, erro: erroDosPedidos, recarregar } = usePedidosDeServico(empresa?.id ?? null)
  const pedidos = dados?.pedidos ?? []
  const [aberto, setAberto] = useState<Servico | null>(null)
  const [necessidade, setNecessidade] = useState("")
  const [contato, setContato] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [nota, setNota] = useState<string | null>(null)
  const voltaFoco = useRef<HTMLElement | null>(null)
  const lista = servicos.filter((s) => !tipo || s.tipo === tipo)
  const emAnalise = new Set(pedidos.filter((p) => p.status === "em_analise").map((p) => p.servico))
  const nomeDoServico = (id: string) => acharServico(id)?.nome ?? "Serviço"
  useAskScreenContext("Serviços", [`${servicos.length} serviços`, ...pedidos.map((p) => `Pedido: ${nomeDoServico(p.servico)}, ${STATUS_DO_PEDIDO[p.status].toLowerCase()}`)])

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 6000)
    return () => clearTimeout(t)
  }, [nota])

  const abrir = (s: Servico, de: HTMLElement) => {
    voltaFoco.current = de
    setNecessidade("")
    setContato(emailDaConta)
    setErro(null)
    setAberto(s)
  }
  const fechar = () => {
    setAberto(null)
    requestAnimationFrame(() => voltaFoco.current?.focus())
  }
  const enviar = async () => {
    if (!aberto || !empresa || enviando) return
    if (!necessidade.trim()) {
      setErro("Conte em uma frase o que você precisa.")
      document.getElementById("servico-necessidade")?.focus()
      return
    }
    setEnviando(true)
    const r = await pedirServico(empresa.id, { servico: aberto.id, necessidade: necessidade.trim(), contato: contato.trim() || undefined })
    setEnviando(false)
    if (!r.ok) return setErro(textoDoErro(r.erro))
    // O nome do serviço vai como está no catálogo: sigla fica em maiúscula ("Implantação de CRM").
    setNota(`Pedido registrado: ${aberto.nome}. O andamento aparece em Seus pedidos.`)
    fechar()
    await recarregar()
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Serviços</h1>
          <p className="text-sm text-muted-foreground">Agência e consultoria do grupo The Growth</p>
        </div>
        <ExplorerSubNav label="Tipo de serviço">
          <button type="button" onClick={() => setParams({}, { replace: true })} aria-pressed={!tipo} className={!tipo ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
            Todos
          </button>
          {TIPOS_DE_SERVICO.map((t) => (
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
                  <h2 className="font-heading text-base leading-snug font-semibold tracking-tight">{s.nome}</h2>
                  <p className="text-xs text-muted-foreground">
                    {s.tipo} · {s.formato}
                  </p>
                </div>
                <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-foreground/85 marker:text-muted-foreground">
                  {s.entrega.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-muted-foreground">Sob proposta</span>
                  {emAnalise.has(s.id) ? (
                    <span className="inline-flex h-8 items-center text-xs font-medium">Pedido em análise</span>
                  ) : (
                    <Button size="sm" onClick={(e) => abrir(s, e.currentTarget)} disabled={!empresa || (!dados && !erroDosPedidos)}>
                      Solicitar
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      {!empresa ? (
        <p className="text-sm text-muted-foreground">Abra uma empresa para pedir um serviço: o pedido fica no nome dela.</p>
      ) : !dados ? (
        erroDosPedidos ? (
          <div className="flex flex-col items-start gap-2 text-sm">
            <span>Não foi possível carregar os pedidos da {empresa.nome}.</span>
            <Button variant="outline" size="xs" onClick={() => void recarregar()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <Skeleton className="h-24 w-full rounded-xl" />
        )
      ) : (
        pedidos.length > 0 && (
          <Panel flat title={`Seus pedidos · ${pedidos.length}`} titleId="pedidos" meta={empresa.nome}>
            <ul className="divide-y divide-border/70">
              {pedidos.map((p) => (
                <li key={p.id} className="grid grid-cols-1 gap-1 py-2.5 text-sm first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_7rem_8rem] sm:items-center sm:gap-6">
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{nomeDoServico(p.servico)}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {p.pessoa ? `${p.pessoa}: ` : ""}
                      {p.necessidade}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">{dataCurta(p.pedidoEm)}</span>
                  <span className={cn("text-xs", p.status === "proposta_enviada" ? "font-medium text-foreground" : "text-muted-foreground")}>{STATUS_DO_PEDIDO[p.status]}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )
      )}

      <Dialog open={!!aberto} onOpenChange={(v) => { if (!v) fechar() }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{aberto?.nome}</DialogTitle>
            <DialogDescription>Pedido para a {empresa?.nome}. A equipe da The Growth responde com uma proposta pelo contato abaixo.</DialogDescription>
          </DialogHeader>
          <form
            id="form-servico"
            noValidate
            className="flex flex-col gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              void enviar()
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="servico-necessidade">O que você precisa</Label>
              <Textarea id="servico-necessidade" value={necessidade} maxLength={2000} onChange={(e) => setNecessidade(e.target.value)} placeholder="Ex.: o CPA subiu e não sabemos se é a campanha ou a página." aria-invalid={!!erro && !necessidade.trim()} aria-describedby={erro ? "servico-erro" : undefined} autoFocus />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="servico-contato">Melhor contato</Label>
              <Input id="servico-contato" value={contato} maxLength={200} onChange={(e) => setContato(e.target.value)} placeholder="E-mail ou WhatsApp" />
            </div>
            {erro && (
              <span id="servico-erro" role="alert" className="text-xs text-destructive">
                {erro}
              </span>
            )}
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" form="form-servico" disabled={enviando}>
              Enviar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
