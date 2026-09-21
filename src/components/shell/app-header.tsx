import { ChevronDown, Sparkles } from "lucide-react"

import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { company } from "@/mocks/seed"

const PERIODS = ["Set 01–30", "Últimos 7 dias", "Últimos 30 dias", "Ago 01–31"]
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

// Header comum a toda tela (PD-012): Company ▾ · Período ▾ · comparação ▾ … [Ask AI].
// Seleções vivem no AskContextProvider (visuais, sem persistência) para o Ask AI refletir o período escolhido.
// Abaixo de md a Comparação sai do header (continua no Ask AI); Ask AI nunca sai da tela.
export function AppHeader() {
  const { open, setOpen, header, setHeader } = useAskContext()

  return (
    <header className="flex h-14 min-w-0 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border" />
      <ContextSelect label="Company" value={header.company} options={[company.name]} onChange={(v) => setHeader({ company: v })} />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border" />
      <ContextSelect label="Período" value={header.period} options={PERIODS} onChange={(v) => setHeader({ period: v })} />
      <ContextSelect label="Comparação" value={header.comparison} options={COMPARISONS} onChange={(v) => setHeader({ comparison: v })} className="max-md:hidden" />
      <div className="ml-auto shrink-0">
        <Button variant={open ? "secondary" : "outline"} size="sm" onClick={() => setOpen(!open)} aria-pressed={open} aria-label="Ask AI">
          <Sparkles data-icon="inline-start" className="text-brand-cobalt" />
          Ask AI
        </Button>
      </div>
    </header>
  )
}
