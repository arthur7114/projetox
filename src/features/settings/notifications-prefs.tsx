import { useConnections } from "@/app/use-connections"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"

/** Preferências de notificação (da pessoa · PD-042) por canal. `alternar` avisa a tela antes de trocar. */
export function PreferenciasDeNotificacao({ alternar }: { alternar: (label: string, canal: "inApp" | "email") => void }) {
  const { notifications } = useConnections()
  return (
    <Card>
      <CardContent>
        <ul className="divide-y divide-border/70 text-sm">
          {notifications.map((n) => (
            <li key={n.label} className="grid grid-cols-1 gap-2 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-8">
              <span>{n.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                no aplicativo
                <Switch aria-label={`${n.label} no aplicativo`} checked={n.inApp} onCheckedChange={() => alternar(n.label, "inApp")} />
              </span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                e-mail
                <Switch aria-label={`${n.label} por e-mail`} checked={n.email} onCheckedChange={() => alternar(n.label, "email")} />
              </span>
            </li>
          ))}
        </ul>
        {/* PD-037: "no aplicativo" tem lugar — o sino do header; ligar e desligar aqui muda o que chega lá. */}
        <p className="mt-3 text-xs text-muted-foreground">“No aplicativo” chega ao sino, no topo da tela. Cada relatório e cada resumo da IA têm a própria entrega.</p>
      </CardContent>
    </Card>
  )
}
