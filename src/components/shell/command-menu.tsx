import { BarChart3, CalendarClock, FilePlus2, LayoutDashboard, MessageSquare, Plus, Radar, ShoppingBag } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router"

import { useAskContext } from "@/components/shell/ask-context"
import { navDestinations } from "@/components/shell/nav"
import { focusAsk, GO_KEYS } from "@/components/shell/shortcuts"
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@/components/ui/command"

const isEditable = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable || el.closest('[role="dialog"], [role="menu"], [role="listbox"]') !== null
}

/**
 * Atalhos do shell (PD-025): `Ctrl/Cmd+K` abre a paleta com rotas e ações; `/` leva ao Ask;
 * `g` + letra navega (g d = Dashboards). Nada dispara dentro de campo, diálogo ou menu.
 */

// Destinos fora do menu (PD-065) continuam na paleta: Desempenho e E-commerce são Dashboards; Achados, o "ver
// todos" do Início. Área "em breve" fica fora: a paleta é para ir aonde há o que fazer; as áreas em Beta entram, com o
// rótulo (PD-087).
const EXTRAS = [
  { title: "Desempenho", to: "/performance", icon: BarChart3, group: "Dashboards" },
  { title: "E-commerce", to: "/commerce", icon: ShoppingBag, group: "Dashboards" },
  { title: "Achados", to: "/intelligence", icon: Radar, group: "Início" },
]
export function CommandMenu() {
  const [open, setOpen] = useState(false)
  // Fechar a paleta devolve o foco a quem estava com ele: Esc deixava o usuário no <body>, no topo
  // do documento (critique 2ª rodada · 2026-09-22).
  const returnFocus = useRef<HTMLElement | null>(null)
  const navigate = useNavigate()
  const { setOpen: setAsk } = useAskContext()
  const chord = useRef<number | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => {
          if (!v) returnFocus.current = document.activeElement as HTMLElement | null
          return !v
        })
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isEditable(e.target)) return
      if (e.key === "/") {
        e.preventDefault()
        focusAsk(setAsk)
        return
      }
      if (chord.current !== null && Date.now() - chord.current < 800) {
        chord.current = null
        const to = Object.entries(GO_KEYS).find(([, k]) => k === e.key.toLowerCase())?.[0]
        if (to) {
          e.preventDefault()
          navigate(to)
        }
        return
      }
      if (e.key === "g") chord.current = Date.now()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [navigate, setAsk])

  const go = (fn: () => void) => () => {
    setOpen(false)
    fn()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) requestAnimationFrame(() => returnFocus.current?.focus())
      }} title="Ir para" description="Telas e ações. Digite para filtrar.">
      <Command>
        <CommandInput placeholder="Buscar tela ou ação…" />
        <CommandList>
          <CommandEmpty>Nada com esse nome.</CommandEmpty>
          <CommandGroup heading="Ações">
            <CommandItem onSelect={go(() => focusAsk(setAsk))}>
              <MessageSquare />
              Perguntar à IA
              <CommandShortcut>/</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={go(() => navigate("/goals?nova=1"))}>
              <Plus />
              Nova meta
            </CommandItem>
            <CommandItem onSelect={go(() => navigate("/reports?novo=1"))}>
              <FilePlus2 />
              Novo relatório
            </CommandItem>
            <CommandItem onSelect={go(() => navigate("/reports?nova=1"))}>
              <CalendarClock />
              Novo resumo da IA
            </CommandItem>
            <CommandItem onSelect={go(() => navigate("/dashboards/novo"))}>
              <LayoutDashboard />
              Criar dashboard
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Ir para">
            {[...navDestinations.filter((n) => !n.soon), ...EXTRAS].map((n) => (
              <CommandItem key={n.to} value={n.group ? `${n.title} ${n.group}` : n.title} onSelect={go(() => navigate(n.to))}>
                <n.icon />
                {n.title}
                {n.group && <span className="text-xs text-muted-foreground">{n.group}</span>}
                {"beta" in n && n.beta && <span className="text-xs text-muted-foreground">beta</span>}
                {GO_KEYS[n.to] && <CommandShortcut>G {GO_KEYS[n.to].toUpperCase()}</CommandShortcut>}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
