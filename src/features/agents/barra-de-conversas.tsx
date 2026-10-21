import { differenceInCalendarDays, formatDistanceStrict } from "date-fns"
import { ptBR } from "date-fns/locale"
import { MoreHorizontal, Pencil, Pin, PinOff, Search, SquarePen, Trash2 } from "lucide-react"
import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { Link } from "react-router"

import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import type { ConversaNaLista } from "@/lib/conta/agentes"
import { cn } from "@/lib/utils"

// A barra de conversas do Marketing OS (PD-090), no padrão do ChatGPT e do Claude: Nova conversa, busca, as fixadas no
// topo e as outras por data (Hoje · Ontem · últimos 7 e 30 dias · Antes). Cada item diz o agente e quando foi a última
// mensagem; o menu do item renomeia (no lugar), fixa e exclui (com confirmação). As conversas são de quem conversou.

const GRUPOS = ["Hoje", "Ontem", "Últimos 7 dias", "Últimos 30 dias", "Antes"] as const
type Grupo = (typeof GRUPOS)[number]

function grupoDe(instante: string, agora: number): Grupo {
  const d = differenceInCalendarDays(agora, new Date(instante))
  if (d <= 0) return "Hoje"
  if (d === 1) return "Ontem"
  if (d < 7) return "Últimos 7 dias"
  if (d < 30) return "Últimos 30 dias"
  return "Antes"
}

/** "agora" · "há 5 minutos" · "há 2 dias". */
function quando(instante: string, agora: number): string {
  const t = Date.parse(instante)
  if (!Number.isFinite(t) || agora - t < 60_000) return "agora"
  return formatDistanceStrict(t, agora, { locale: ptBR, addSuffix: true })
}

export type AcoesDaBarra = {
  renomear: (c: ConversaNaLista, titulo: string) => Promise<boolean>
  fixar: (c: ConversaNaLista) => Promise<boolean>
  excluir: (c: ConversaNaLista) => Promise<boolean>
}

export function BarraDeConversas({
  conversas,
  carregando,
  erro,
  busca,
  onBusca,
  ativa,
  nomeDoAgente,
  acoes,
  onNavegar,
}: {
  conversas: ConversaNaLista[] | null
  carregando: boolean
  erro: string | null
  busca: string
  onBusca: (v: string) => void
  /** A conversa aberta, marcada na lista. */
  ativa: string | null
  nomeDoAgente: (id: string) => string
  acoes: AcoesDaBarra
  /** No celular, a barra é um Sheet: escolher uma conversa fecha. */
  onNavegar?: () => void
}) {
  // O tempo relativo anda sozinho: "agora" vira "há 1 minuto" sem recarregar a lista.
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setAgora(Date.now()), 60_000)
    return () => window.clearInterval(t)
  }, [])

  // A barra pode estar duas vezes na página (coluna e Sheet do celular): os ids dos grupos vêm do useId.
  const prefixo = useId()
  const [editando, setEditando] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState<ConversaNaLista | null>(null)
  const [excluindoAgora, setExcluindoAgora] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  const fixadas = (conversas ?? []).filter((c) => c.fixada)
  const porGrupo = GRUPOS.map((g) => ({ grupo: g, itens: (conversas ?? []).filter((c) => !c.fixada && grupoDe(c.atualizada, agora) === g) })).filter((g) => g.itens.length > 0)
  const secoes = [...(fixadas.length ? [{ grupo: "Fixadas", itens: fixadas }] : []), ...porGrupo]

  const confirmarExclusao = async () => {
    if (!excluindo || excluindoAgora) return
    setExcluindoAgora(true)
    const ok = await acoes.excluir(excluindo)
    setExcluindoAgora(false)
    setAviso(ok ? null : "Não foi possível excluir a conversa. Tente de novo.")
    setExcluindo(null)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 p-3 pb-2">
        <Link to="/agents" onClick={onNavegar} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "justify-start bg-background")}>
          <SquarePen data-icon="inline-start" aria-hidden />
          Nova conversa
        </Link>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={busca} onChange={(e) => onBusca(e.target.value)} placeholder="Buscar conversas" aria-label="Buscar conversas" className="h-8 bg-background pl-8 text-sm" />
        </div>
      </div>

      <nav aria-label="Conversas" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {aviso && (
          <p role="status" className="mx-1 mb-2 rounded-md bg-muted px-2 py-1.5 text-xs">
            {aviso}
          </p>
        )}
        {conversas === null ? (
          carregando ? (
            <div className="flex flex-col gap-2 px-1 pt-2" aria-busy="true" aria-label="Carregando as conversas">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : (
            <p className="px-2 pt-2 text-xs text-muted-foreground">{erro ? "Não foi possível carregar as conversas." : null}</p>
          )
        ) : secoes.length === 0 ? (
          <p className="px-2 pt-2 text-xs text-muted-foreground">{busca.trim() ? "Nenhuma conversa encontrada." : "Nenhuma conversa ainda. Escolha um agente para começar."}</p>
        ) : (
          secoes.map((s, gi) => (
            <section key={s.grupo} aria-labelledby={`${prefixo}-grupo-${gi}`} className="mt-3 first:mt-1">
              <h2 id={`${prefixo}-grupo-${gi}`} className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                {s.grupo}
              </h2>
              <ul className="flex flex-col">
                {s.itens.map((c) => (
                  <Item
                    key={c.id}
                    c={c}
                    ativa={c.id === ativa}
                    agente={nomeDoAgente(c.agente)}
                    quando={quando(c.atualizada, agora)}
                    editando={editando === c.id}
                    onEditar={(v) => setEditando(v ? c.id : null)}
                    onRenomear={async (titulo) => {
                      setEditando(null)
                      if (titulo === c.titulo) return
                      const ok = await acoes.renomear(c, titulo)
                      setAviso(ok ? null : "Não foi possível renomear a conversa.")
                    }}
                    onFixar={async () => {
                      const ok = await acoes.fixar(c)
                      setAviso(ok ? null : "Não foi possível fixar a conversa.")
                    }}
                    onExcluir={() => setExcluindo(c)}
                    onNavegar={onNavegar}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </nav>

      <Dialog open={!!excluindo} onOpenChange={(v) => !v && !excluindoAgora && setExcluindo(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir conversa?</DialogTitle>
            <DialogDescription>“{excluindo?.titulo}” e as imagens anexadas nela serão apagadas. Não dá para desfazer.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setExcluindo(null)} disabled={excluindoAgora}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => void confirmarExclusao()} disabled={excluindoAgora}>
              {excluindoAgora ? "Excluindo…" : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Item({
  c,
  ativa,
  agente,
  quando,
  editando,
  onEditar,
  onRenomear,
  onFixar,
  onExcluir,
  onNavegar,
}: {
  c: ConversaNaLista
  ativa: boolean
  agente: string
  quando: string
  editando: boolean
  onEditar: (v: boolean) => void
  onRenomear: (titulo: string) => void
  onFixar: () => void
  onExcluir: () => void
  onNavegar?: () => void
}) {
  const campo = useRef<HTMLInputElement>(null)
  // Enter e a saída do campo (blur) salvam: o que vier primeiro vale, e o outro não manda o pedido de novo.
  const salvo = useRef(false)
  // O menu devolve o foco ao botão quando fecha: o campo pega o foco depois disso.
  useEffect(() => {
    if (!editando) return
    salvo.current = false
    const t = window.setTimeout(() => {
      campo.current?.focus()
      campo.current?.select()
    }, 0)
    return () => window.clearTimeout(t)
  }, [editando])

  const salvar = (e?: FormEvent) => {
    e?.preventDefault()
    if (salvo.current) return
    salvo.current = true
    const titulo = (campo.current?.value ?? "").replace(/\s+/g, " ").trim()
    if (titulo) onRenomear(titulo.slice(0, 120))
    else onEditar(false)
  }

  if (editando)
    return (
      <li className="px-1 py-0.5">
        <form onSubmit={salvar}>
          <Input
            ref={campo}
            defaultValue={c.titulo}
            maxLength={120}
            aria-label="Novo nome da conversa"
            onBlur={() => salvar()}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault()
                salvo.current = true
                onEditar(false)
              }
            }}
            className="h-8 bg-background text-sm"
          />
        </form>
      </li>
    )

  return (
    <li className="group/item relative">
      <Link
        to={`/agents/${c.agente}?conversa=${encodeURIComponent(c.id)}`}
        onClick={onNavegar}
        aria-current={ativa ? "page" : undefined}
        className={cn(
          "flex min-w-0 flex-col rounded-md px-2 py-1.5 pr-8 outline-none transition-colors duration-160 hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring",
          ativa && "bg-accent hover:bg-accent",
        )}
      >
        <span className={cn("truncate text-sm", ativa && "font-medium")}>{c.titulo}</span>
        <span className="truncate text-xs text-muted-foreground">
          {agente} · {quando}
        </span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Ações da conversa ${c.titulo}`}
              className="absolute top-1.5 right-1 text-muted-foreground opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 max-md:opacity-100"
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => onEditar(true)}>
            <Pencil />
            Renomear
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onFixar}>
            {c.fixada ? <PinOff /> : <Pin />}
            {c.fixada ? "Desafixar" : "Fixar"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onExcluir}>
            <Trash2 />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
