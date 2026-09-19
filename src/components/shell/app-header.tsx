import { ChevronDown, Sparkles } from "lucide-react"
import { useState } from "react"

import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { company, period } from "@/mocks/seed"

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
// Seleções são visuais (sem persistência) nesta fase.
export function AppHeader() {
  const [companyName, setCompanyName] = useState(company.name)
  const [periodLabel, setPeriodLabel] = useState(period.label)
  const [comparison, setComparison] = useState(period.comparison)
  const { open, setOpen } = useAskContext()

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mx-1 h-4" />
      <ContextSelect label="Company" value={companyName} options={[company.name]} onChange={setCompanyName} />
      <Separator orientation="vertical" className="mx-1 h-4" />
      <ContextSelect label="Período" value={periodLabel} options={PERIODS} onChange={setPeriodLabel} />
      <ContextSelect label="Comparação" value={comparison} options={COMPARISONS} onChange={setComparison} />
      <div className="ml-auto">
        <Button variant={open ? "secondary" : "outline"} size="sm" onClick={() => setOpen(!open)} aria-pressed={open} aria-label="Ask AI">
          <Sparkles data-icon="inline-start" />
          Ask AI
        </Button>
      </div>
    </header>
  )
}
