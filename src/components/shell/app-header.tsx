import { ChevronDown } from "lucide-react"
import { useLocation } from "react-router"

import { useAskContext } from "@/components/shell/ask-context"
import { CompanyMenu } from "@/components/shell/company-menu"
import { NotificationsMenu } from "@/components/shell/notifications-menu"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { periodosReais, ROTULOS_DE_COMPARACAO } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"

// O Período ▾ é de verdade (fase 3 · lib/conta/periodo.ts): este mês, últimos 7 e 30 dias e o mês passado.
const OPCOES_DE_PERIODO = periodosReais().map((p) => p.rotulo)
const COMPARISONS = ROTULOS_DE_COMPARACAO

/** Telas que não leem o período do topo: o Monitor de GEO/AEO compara uma coleta com a anterior (PD-221 · PD-220). */
const SEM_PERIODO = /^\/geo(\/|$)/

/** Gatilho de contexto do cabeçalho (direção visual › 3.7): ghost de 32px, o chevron em meta. */
const GATILHO = "gap-1.5 px-2 [&_svg]:text-muted-foreground"

type Escolha = { rotulo: string; valor: string; opcoes: string[]; mudar: (v: string) => void }

function ContextSelect({
  value,
  options,
  onChange,
  label,
  className,
  extra,
}: {
  value: string
  options: string[]
  onChange: (v: string) => void
  label: string
  className?: string
  /** Um segundo grupo no mesmo menu (a comparação dentro do período, quando o cabeçalho é estreito). */
  extra?: Escolha
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={label} className={cn(GATILHO, className)} />}>
        {value}
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        <DropdownMenuGroup>
          {extra && <DropdownMenuLabel>{label}</DropdownMenuLabel>}
          <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(String(v))}>
            {options.map((o) => (
              <DropdownMenuRadioItem key={o} value={o} closeOnClick>
                {o}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        {extra && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{extra.rotulo}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={extra.valor} onValueChange={(v) => extra.mudar(String(v))}>
                {extra.opcoes.map((o) => (
                  <DropdownMenuRadioItem key={o} value={o} closeOnClick>
                    {o}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Header comum a toda tela (PD-037 · PD-041 · PD-208): Empresa ▾ (com resumo) · Período ▾ · comparação ▾ … [🔔]; o
// Perguntar à IA saiu daqui para a bolinha do canto inferior direito (PD-208).
// Seleções vivem no AskContextProvider (visuais, sem persistência) para o Ask AI refletir o período escolhido.
// A Comparação sai por **container query**, não por viewport: a largura útil depende da sidebar e do
// painel do Ask AI, então a 768px (onde a sidebar vira rail de 256px) a régua de viewport mostrava um
// controle que não cabia e a página inteira rolava 39px na horizontal (critique 07 · 2026-09-21).
// Abaixo de `md` os separadores saem: com "Clínica Aurora" no seletor (PD-041) o
// header passava 28px da tela a 390px.
export function AppHeader() {
  const { header, setHeader } = useAskContext()
  const comPeriodo = !SEM_PERIODO.test(useLocation().pathname)

  return (
    <header className="@container flex h-14 min-w-0 shrink-0 items-center gap-1.5 border-b bg-background px-3 sm:px-4">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border @max-md:hidden" />
      {/* Hierarquia (direção visual › 3.7): a empresa em tinta 500 manda; o período em apoio; a comparação em meta. */}
      <CompanyMenu />
      {comPeriodo && (
      <>
      <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-border @max-md:hidden" />
      {/* O menu do período também traz a comparação (o mesmo estado): no cabeçalho estreito é o único lugar dela. */}
      <ContextSelect
        label="Período"
        value={header.period}
        options={OPCOES_DE_PERIODO}
        onChange={(v) => setHeader({ period: v })}
        className="font-normal text-ink-2"
        extra={{ rotulo: "Comparação", valor: header.comparison, opcoes: COMPARISONS, mudar: (v) => setHeader({ comparison: v }) }}
      />
      <ContextSelect
        label="Comparação"
        value={header.comparison}
        options={COMPARISONS}
        onChange={(v) => setHeader({ comparison: v })}
        className="font-normal text-muted-foreground @max-xl:hidden"
      />
      </>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {/* Notificações no aplicativo (PD-037): o sino nunca sai. O Perguntar à IA virou a bolinha do canto (PD-208). */}
        <NotificationsMenu />
      </div>
    </header>
  )
}
