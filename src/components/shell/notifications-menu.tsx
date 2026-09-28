import { Bell, CalendarClock, CheckCheck, Coins, FileText, Plug, Sparkles } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import type { AppNotification, NotificationKind } from "@/app/notifications-context"
import { useNotifications } from "@/app/use-notifications"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const ICON: Record<NotificationKind, typeof Bell> = { achado: Sparkles, rotina: CalendarClock, relatorio: FileText, conexao: Plug, creditos: Coins }

function Row({ n, onOpen }: { n: AppNotification; onOpen: () => void }) {
  const Icon = ICON[n.kind]
  return (
    <li>
      <Link
        to={n.to}
        onClick={onOpen}
        className="group grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 rounded-xl px-3 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <Icon aria-hidden className={cn("mt-0.5 size-4", n.severity === "high" ? "text-destructive" : "text-muted-foreground")} />
        <span className="flex min-w-0 flex-col gap-0.5">
          {/* O tipo fica no ícone (e no nome acessível): o rótulo em caixa alta acima do título repetia o
              ícone e o título, e empurrava o conteúdo uma linha para baixo (revisão · 2026-09-23). */}
          <span className="sr-only">{n.label}: </span>
          <span className="flex items-baseline justify-between gap-3">
            <span className="flex min-w-0 items-start gap-2 text-sm font-semibold tracking-tight">
              <span className="min-w-0 group-hover:underline">{n.title}</span>
              {n.unread && (
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
                  <span className="sr-only">não lida</span>
                </span>
              )}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{n.when}</span>
          </span>
          <span className="line-clamp-2 text-xs text-muted-foreground">{n.detail}</span>
        </span>
      </Link>
    </li>
  )
}

/**
 * Sino do header (PD-037): onde chega o que é entregue "no aplicativo" — achados pelas preferências de
 * Configurações, resultados de rotina, relatórios prontos e erro de conexão. Antes as rotinas prometiam
 * "Notificação no aplicativo" e não havia lugar que recebesse (usability-review U11).
 */
export function NotificationsMenu() {
  const { items, unread, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const nome = unread ? `Notificações, ${unread} ${unread === 1 ? "não lida" : "não lidas"}` : "Notificações"
  return (
    <Popover open={open} onOpenChange={setOpen}>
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
            <PopoverDescription className="text-xs">{unread ? `${unread} ${unread === 1 ? "não lida" : "não lidas"}` : "Tudo lido"}</PopoverDescription>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="xs" onClick={markAllRead}>
              <CheckCheck data-icon="inline-start" />
              Marcar todas como lidas
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">Nenhuma notificação. Achados, relatórios e resumos da IA entregues no aplicativo aparecem aqui.</p>
        ) : (
          <ul className="flex max-h-[min(28rem,70vh)] flex-col overflow-y-auto p-1.5" aria-label="Notificações recentes">
            {items.map((n) => (
              <Row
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
