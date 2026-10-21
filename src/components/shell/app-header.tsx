import { ChevronDown } from "lucide-react"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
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
import { periodosReais } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"

// O Período ▾ é de verdade (fase 3 · lib/conta/periodo.ts): este mês, últimos 7 e 30 dias e o mês passado.
const OPCOES_DE_PERIODO = periodosReais().map((p) => p.rotulo)
const COMPARISONS = ["vs período anterior", "vs mesmo período do ano anterior", "sem comparação"]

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

// Header comum a toda tela (PD-012 · PD-037 · PD-041): Empresa ▾ (com resumo) · Período ▾ · comparação ▾ … [🔔] [Ask AI].
// Seleções vivem no AskContextProvider (visuais, sem persistência) para o Ask AI refletir o período escolhido.
// A Comparação sai por **container query**, não por viewport: a largura útil depende da sidebar e do
// painel do Ask AI, então a 768px (onde a sidebar vira rail de 256px) a régua de viewport mostrava um
// controle que não cabia e a página inteira rolava 39px na horizontal (critique 07 · 2026-09-21).
// Ask AI só sai na tela que tem a própria caixa de conversa (o Início · PD-135). Abaixo de `md` os separadores saem: com "Clínica Aurora" no seletor (PD-041) o
// header passava 28px da tela a 390px.
export function AppHeader() {
  const { open, setOpen, header, setHeader, conversaNaTela } = useAskContext()

  return (
    <header className="@container flex h-14 min-w-0 shrink-0 items-center gap-1.5 border-b bg-background px-3 sm:px-4">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border @max-md:hidden" />
      {/* Hierarquia (direção visual › 3.7): a empresa em tinta 500 manda; o período em apoio; a comparação em meta. */}
      <CompanyMenu />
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
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {/* Notificações no aplicativo (PD-037): o sino fica ao lado do Perguntar à IA e, como ele, nunca sai. */}
        <NotificationsMenu />
        {/* Na tela com a própria caixa de conversa (o Início · PD-135) o botão sai: seria a mesma conversa duas vezes. */}
        {!conversaNaTela && (
        <Button variant={open ? "secondary" : "outline"} size="sm" onClick={() => setOpen(!open)} aria-pressed={open} aria-label="Perguntar à IA" aria-keyshortcuts="/" title="Atalho: /" className="gap-1.5 pl-2">
          {/* As barras da marca são o sinal da IA no app (nunca ✨ · PD-076): à vista no cabeçalho, para a pessoa achar o
              botão. Em container estreito o rótulo fica "IA", porque o inteiro empurrava a página para 427px num
              viewport de 390; o nome acessível segue no aria-label. */}
          <BarrasDaMarca modo="parado" className="size-3.5 fill-primary" />
          <span>
            <span className="@max-md:hidden">Perguntar à </span>IA
          </span>
          <kbd aria-hidden className="ml-0.5 hidden rounded-[5px] border bg-muted px-1 font-sans text-[11px] leading-4 text-muted-foreground @xl:inline">/</kbd>
        </Button>
        )}
      </div>
    </header>
  )
}
