import { useRef, useState } from "react"

import { useNotifications } from "@/app/use-notifications"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { ENVIO_POR_EMAIL, TIPOS, salvarPreferencia, usePreferencias, type Preferencia, type TipoAjustavel } from "@/lib/conta/notificacoes"
import { cn } from "@/lib/utils"

const GRADE = "grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_7rem] sm:items-center sm:gap-6"

/**
 * Configurações › Notificações (PD-093): o que chega a cada pessoa, por tipo e canal, guardado no banco. "No aplicativo"
 * desligado tira o tipo do sino na hora; o envio por e-mail ainda não existe, então o canal aparece "em breve".
 */
export function PreferenciasDeNotificacao({ avisar }: { avisar: (texto: string) => void }) {
  const { dados, erro, recarregar } = usePreferencias()
  const { refresh } = useNotifications()
  const [local, setLocal] = useState<Preferencia[] | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  // A última troca de cada tipo: a resposta de uma troca mais velha do mesmo tipo é descartada, e a de outro tipo só
  // mexe no dele (duas trocas rápidas não se desfazem quando as respostas chegam fora de ordem ou uma falha).
  const ultima = useRef<Partial<Record<TipoAjustavel, number>>>({})
  const lista = local ?? dados?.preferencias ?? null

  if (!lista) {
    return (
      <Card className="shadow-e1 ring-0">
        <CardContent className="flex flex-col gap-3" aria-busy={!erro}>
          {erro ? (
            <div className="flex flex-col items-start gap-2 text-sm">
              <p className="text-muted-foreground">Não foi possível carregar as preferências.</p>
              <Button variant="outline" size="xs" onClick={() => void recarregar()}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            <>
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </>
          )}
        </CardContent>
      </Card>
    )
  }

  /** Troca só o tipo pedido na lista da tela. */
  const trocar = (tipo: TipoAjustavel, mudar: (p: Preferencia) => Preferencia) =>
    setLocal((l) => (l ?? lista).map((p) => (p.tipo === tipo ? mudar(p) : p)))

  const alternar = async (tipo: TipoAjustavel, ligado: boolean) => {
    const vez = (ultima.current[tipo] ?? 0) + 1
    ultima.current[tipo] = vez
    setFalha(null)
    trocar(tipo, (p) => ({ ...p, noApp: ligado }))
    const r = await salvarPreferencia(tipo, { noApp: ligado })
    if (ultima.current[tipo] !== vez) return
    if (!r.ok) {
      trocar(tipo, (p) => ({ ...p, noApp: !ligado }))
      setFalha(`Não foi possível salvar “${TIPOS[tipo].nome}”. Tente de novo.`)
      return
    }
    const salva = r.dados.preferencias.find((p) => p.tipo === tipo)
    if (salva) trocar(tipo, () => salva)
    refresh()
    avisar(`${TIPOS[tipo].nome}: ${ligado ? "ligado" : "desligado"} no aplicativo.`)
  }

  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-3">
        <div className={cn(GRADE, "max-sm:hidden sm:items-end")} aria-hidden>
          <span />
          <span className="text-xs font-medium text-muted-foreground">No aplicativo</span>
          <span className="flex flex-col text-xs font-medium text-muted-foreground">
            Por e-mail
            {!ENVIO_POR_EMAIL && <span className="font-normal">Em breve</span>}
          </span>
        </div>
        <ul className="divide-y divide-border/70 text-sm">
          {lista.map((p) => {
            const t = TIPOS[p.tipo]
            if (!t) return null
            return (
              <li key={p.tipo} className={cn(GRADE, "py-3 first:pt-0 last:pb-0")}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">{t.nome}</span>
                  <span className="text-xs text-muted-foreground">{t.quando}</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Switch aria-label={`${t.nome} no aplicativo`} checked={p.noApp} onCheckedChange={(v) => void alternar(p.tipo, v)} />
                  <span className="sm:hidden">No aplicativo</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Switch aria-label={`${t.nome} por e-mail${ENVIO_POR_EMAIL ? "" : ", em breve"}`} checked={ENVIO_POR_EMAIL && p.porEmail} disabled={!ENVIO_POR_EMAIL} />
                  <span className="sm:hidden">Por e-mail{!ENVIO_POR_EMAIL && " · em breve"}</span>
                </span>
              </li>
            )
          })}
        </ul>
        {falha && (
          <p role="alert" className="text-sm text-destructive">
            {falha}
          </p>
        )}
        <p className="border-t pt-3 text-xs text-muted-foreground">
          “No aplicativo” chega ao sino, no topo da tela, e vale só para você. Avisos do sistema chegam sempre. Relatórios e resumos da IA têm a própria entrega, escolhida em cada um.
        </p>
      </CardContent>
    </Card>
  )
}
