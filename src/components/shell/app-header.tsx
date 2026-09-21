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

const PERIODS = ["Sep 01–30", "Últimos 7 dias", "Últimos 30 dias", "Ago 01–31"]
const COMPARISONS = ["vs período anterior", "vs mesmo período do ano anterior", "sem comparação"]

function ContextSelect({
  value,
  options,
  onChange,
  label,
}: {
  value: string
  options: string[]
  onChange: (v: string) => void
  label: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={label} />}>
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
export function AppHeader() {
  const { open, setOpen, header, setHeader } = useAskContext()

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border" />
      <ContextSelect label="Company" value={header.company} options={[company.name]} onChange={(v) => setHeader({ company: v })} />
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border" />
      <ContextSelect label="Período" value={header.period} options={PERIODS} onChange={(v) => setHeader({ period: v })} />
      <ContextSelect label="Comparação" value={header.comparison} options={COMPARISONS} onChange={(v) => setHeader({ comparison: v })} />
      <div className="ml-auto">
        <Button variant={open ? "secondary" : "outline"} size="sm" onClick={() => setOpen(!open)} aria-pressed={open} aria-label="Ask AI">
          <Sparkles data-icon="inline-start" className="text-brand-cobalt" />
          Ask AI
        </Button>
      </div>
    </header>
  )
}
