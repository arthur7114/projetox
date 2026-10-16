import { ChevronDown } from "lucide-react"

import { useAskContext } from "@/components/shell/ask-context"
import { CompanyMenu } from "@/components/shell/company-menu"
import { NotificationsMenu } from "@/components/shell/notifications-menu"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { periodosReais } from "@/lib/conta/periodo"
import { empresaReal } from "@/mocks/companies"

// O seed responde por um período só (PD-033). Os outros continuam na lista — a plataforma os terá —
// mas ficam marcados, e a tela mostra a faixa "sem dado" quando um deles é escolhido.
const PERIODS = ["1–30 set", "Últimos 7 dias", "Últimos 30 dias", "1–31 ago"]
// Na empresa real o Período ▾ é de verdade (fase 3 · lib/conta/periodo.ts): este mês, últimos 7 e 30 dias e o mês passado.
const OPCOES_DE_PERIODO = empresaReal ? periodosReais().map((p) => p.rotulo) : PERIODS
const COMPARISONS = ["vs período anterior", "vs mesmo período do ano anterior", "sem comparação"]

function ContextSelect({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: string
  options: string[]
  onChange: (v: string) => void
  label: string
  className?: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={label} className={className} />}>
        {value}
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(String(v))}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o} value={o} closeOnClick>
              {o}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Header comum a toda tela (PD-012 · PD-037 · PD-041): Empresa ▾ (com resumo) · Período ▾ · comparação ▾ … [🔔] [Ask AI].
// Seleções vivem no AskContextProvider (visuais, sem persistência) para o Ask AI refletir o período escolhido.
// A Comparação sai por **container query**, não por viewport: a largura útil depende da sidebar e do
// painel do Ask AI, então a 768px (onde a sidebar vira rail de 256px) a régua de viewport mostrava um
// controle que não cabia e a página inteira rolava 39px na horizontal (critique 07 · 2026-09-21).
// Ask AI nunca sai da tela. Abaixo de `md` os separadores saem: com "Clínica Aurora" no seletor (PD-041) o
// header passava 28px da tela a 390px.
export function AppHeader() {
  const { open, setOpen, header, setHeader } = useAskContext()

  return (
    <header className="@container flex h-14 min-w-0 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border @max-md:hidden" />
      <CompanyMenu />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border @max-md:hidden" />
      <ContextSelect label="Período" value={header.period} options={OPCOES_DE_PERIODO} onChange={(v) => setHeader({ period: v })} />
      <ContextSelect label="Comparação" value={header.comparison} options={COMPARISONS} onChange={(v) => setHeader({ comparison: v })} className="@max-xl:hidden" />
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {/* Notificações no aplicativo (PD-037): o sino fica ao lado do Perguntar à IA e, como ele, nunca sai. */}
        <NotificationsMenu />
        <Button variant={open ? "secondary" : "outline"} size="sm" onClick={() => setOpen(!open)} aria-pressed={open} aria-label="Perguntar à IA" aria-keyshortcuts="/" title="Atalho: /">
          {/* Sem ícone de brilho (PD-076): o rótulo diz o que é. Em container estreito fica "IA", porque o
              rótulo inteiro empurrava a página para 427px num viewport de 390; o nome acessível segue no aria-label. */}
          <span>
            <span className="@max-md:hidden">Perguntar à </span>IA
          </span>
          <kbd aria-hidden className="ml-1 hidden rounded border bg-muted px-1 font-sans text-[11px] leading-4 text-muted-foreground @xl:inline">/</kbd>
        </Button>
      </div>
    </header>
  )
}
