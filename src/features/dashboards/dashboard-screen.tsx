import { ChevronRight, Copy, FileText, Link2, MessageSquarePlus } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { WidgetGrid } from "@/features/dashboards/components/widget"
import { encodeShare, shareUrl } from "@/features/dashboards/share"
import { useDashboards } from "@/features/dashboards/use-dashboards"
import { activeCompany, activeCompanyId } from "@/mocks/companies"
import { summarize } from "@/mocks/dashboards"
import { currentUser } from "@/mocks/misc"
import { period } from "@/mocks/seed"

/** Hoje no protótipo é 21 set. */
const HOJE = "21 set"

// 16.1 Dashboard (screen-contracts.md › 16.1 · PD-070): um dashboard montado com as peças da biblioteca, predefinido ou
// personalizado. Compartilhar gera o link só de leitura (16.3); Enviar como relatório leva a Relatórios com o dashboard
// como escopo (PD-066); no personalizado, Pedir mudança volta à conversa com a IA (16.2).
export function DashboardScreen() {
  const { dashboardId } = useParams()
  const navigate = useNavigate()
  const { find, isCustom, linkOf, share, unshare } = useDashboards()
  const d = find(dashboardId)
  const [compartilhar, setCompartilhar] = useState(false)
  const [nota, setNota] = useState<string | null>(null)
  useAskScreenContext(d ? `Dashboard ${d.title}` : "Dashboards", d ? d.widgets.map((w) => summarize(w)).map((s) => `${s.title}: ${s.lines.slice(0, 3).join("; ")}`) : ["Dashboard não encontrado"])

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 4000)
    return () => clearTimeout(t)
  }, [nota])

  if (!d)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Dashboard não encontrado</h1>
        <p className="text-sm text-muted-foreground">Ele não existe na {activeCompany.name} ou foi excluído.</p>
        <Link to="/dashboards" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Ver Dashboards
        </Link>
      </div>
    )

  const personalizado = isCustom(d.id)
  const token = linkOf(d.id)
  const link = token ? shareUrl(token) : null
  const gerarLink = () => share(d.id, encodeShare({ c: activeCompanyId, d, by: currentUser.name, at: HOJE }))

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-3">
        <nav aria-label="Caminho" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/dashboards" className="hover:text-foreground hover:underline">
            Dashboards
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">
            {d.title}
          </span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{d.title}</h1>
            <p className="text-sm text-muted-foreground">
              {personalizado ? `Pedido: “${d.prompt ?? d.description}”` : d.forWhom} · Dados até {period.dataUntil}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {personalizado && (
              <Link to={`/dashboards/novo?de=${d.id}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                <MessageSquarePlus data-icon="inline-start" />
                Pedir mudança
              </Link>
            )}
            <Button size="sm" variant="outline" onClick={() => setCompartilhar(true)}>
              <Link2 data-icon="inline-start" />
              {link ? "Compartilhado" : "Compartilhar"}
            </Button>
            <Button size="sm" onClick={() => navigate(`/reports?novo=1&dashboard=${encodeURIComponent(d.id)}`)}>
              <FileText data-icon="inline-start" />
              Enviar como relatório
            </Button>
          </div>
        </div>
        <StatusNote message={nota} />
      </header>

      <WidgetGrid widgets={d.widgets} />

      <Dialog open={compartilhar} onOpenChange={setCompartilhar}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Compartilhar {d.title}</DialogTitle>
            <DialogDescription>Quem tiver o link vê o dashboard sem entrar na plataforma, só para ler: sem menu, sem ações.</DialogDescription>
          </DialogHeader>
          {link ? (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Input readOnly value={link} aria-label="Link do dashboard" onFocus={(e) => e.currentTarget.select()} />
                <Button
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard?.writeText(link).catch(() => undefined)
                    setNota("Link copiado.")
                  }}
                >
                  <Copy data-icon="inline-start" />
                  Copiar
                </Button>
              </div>
              <a href={link} target="_blank" rel="noreferrer" className="w-fit text-xs font-medium text-primary underline-offset-4 hover:underline">
                Abrir como quem recebe
              </a>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Os números são os da {activeCompany.name}, com dados até {period.dataUntil}.</p>
          )}
          <DialogFooter>
            {link ? (
              <Button
                variant="ghost"
                onClick={() => {
                  unshare(d.id)
                  setNota("Link encerrado. Quem tinha o link não vê mais o dashboard.")
                  setCompartilhar(false)
                }}
              >
                Parar de compartilhar
              </Button>
            ) : (
              <Button onClick={gerarLink}>
                <Link2 data-icon="inline-start" />
                Gerar link
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
