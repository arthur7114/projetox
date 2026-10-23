import { Activity, Bell, CalendarClock, Coins, FileText, Info, Plug, Radar, UserPlus } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { useNotifications } from "@/app/use-notifications"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { quandoFoi, type Notificacao } from "@/lib/conta/notificacoes"
import { cn } from "@/lib/utils"

// O tipo fica no ícone e no nome acessível; um tipo que outra área criar depois chega com o ícone do sistema.
const TIPO: Record<string, { icone: typeof Bell; nome: string }> = {
  achado: { icone: Activity, nome: "Achado" },
  conexao: { icone: Plug, nome: "Conexão" },
  creditos: { icone: Coins, nome: "Créditos de IA" },
  convite: { icone: UserPlus, nome: "Convite" },
  relatorio: { icone: FileText, nome: "Relatório pronto" },
  resumo: { icone: CalendarClock, nome: "Resumo da IA" },
  geo: { icone: Radar, nome: "Monitor de GEO/AEO" },
  sistema: { icone: Info, nome: "Aviso" },
}
const tipoDe = (t: string) => TIPO[t] ?? TIPO.sistema

const naoLidas = (n: number) => `${n} ${n === 1 ? "não lida" : "não lidas"}`

function Linha({ n, onOpen }: { n: Notificacao; onOpen: () => void }) {
  const { icone: Icone, nome } = tipoDe(n.tipo)
  const corpo = (
    <>
      <Icone aria-hidden className={cn("mt-0.5 size-4", n.tipo === "conexao" && !n.lida ? "text-destructive" : "text-muted-foreground")} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="sr-only">{nome}: </span>
        <span className="flex items-baseline justify-between gap-3">
          <span className={cn("flex min-w-0 items-start gap-2 text-sm tracking-tight", n.lida ? "font-medium" : "font-semibold")}>
            <span className="min-w-0 group-hover:underline">{n.titulo}</span>
            {!n.lida && (
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
                <span className="sr-only">não lida</span>
              </span>
            )}
          </span>
          <time dateTime={n.criadaEm} className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {quandoFoi(n.criadaEm)}
          </time>
        </span>
        {n.texto && <span className="line-clamp-2 text-xs text-muted-foreground">{n.texto}</span>}
      </span>
    </>
  )
  const classe = "group grid w-full grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 rounded-xl px-3 py-2.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
  return (
    <li>
      {n.link ? (
        <Link to={n.link} onClick={onOpen} className={classe}>
          {corpo}
        </Link>
      ) : (
        // Aviso sem destino: clicar só marca como lido.
        <button type="button" onClick={onOpen} className={classe}>
          {corpo}
        </button>
      )}
    </li>
  )
}

/**
 * Sino do header (PD-037 · PD-093): os avisos gerados no banco para a pessoa (achado novo de Precisa de ação, falha de
 * conexão, saldo de créditos, convite aceito, relatório pronto e resumo da IA), da empresa aberta e do espaço. Abrir lê
 * de novo; cada aviso leva ao lugar do fato e fica lido.
 */
export function NotificationsMenu() {
  const { items, unread, estado, refresh, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const nome = unread ? `Notificações, ${naoLidas(unread)}` : "Notificações"
  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v) refresh()
      }}
    >
      <PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label={nome} className="relative" />}>
        <Bell />
        {unread > 0 && (
          <span aria-hidden className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1.5rem))] gap-0 p-0">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex flex-col">
            <PopoverTitle className="text-sm font-semibold">Notificações</PopoverTitle>
            {items.length > 0 && <PopoverDescription className="text-xs">{unread ? naoLidas(unread) : "Tudo lido"}</PopoverDescription>}
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="xs" onClick={markAllRead}>
              Marcar todas como lidas
            </Button>
          )}
        </div>
        {estado === "carregando" && items.length === 0 ? (
          <div className="flex flex-col gap-3 px-4 py-4" aria-busy aria-label="Carregando notificações">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : estado === "erro" && items.length === 0 ? (
          <div className="flex flex-col items-start gap-2 px-4 py-5 text-sm">
            <p className="text-muted-foreground">Não foi possível carregar as notificações.</p>
            <Button variant="outline" size="xs" onClick={refresh}>
              Tentar de novo
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">Nenhuma notificação por enquanto. Achados que precisam de ação, falhas de conexão, saldo de créditos e convites aceitos chegam aqui.</p>
        ) : (
          <ul className="flex max-h-[min(28rem,70vh)] flex-col overflow-y-auto p-1.5" aria-label="Notificações recentes">
            {items.map((n) => (
              <Linha
                key={n.id}
                n={n}
                onOpen={() => {
                  markRead(n.id)
                  setOpen(false)
                }}
              />
            ))}
          </ul>
        )}
        <div className="border-t px-4 py-2.5 text-xs">
          <Link to="/settings?secao=notifications" onClick={() => setOpen(false)} className="rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Ajustar notificações
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
