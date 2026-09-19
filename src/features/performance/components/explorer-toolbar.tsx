import { ChevronDown, FilePlus2, RotateCcw } from "lucide-react"
import { useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { DIMENSION_LABEL, PRESETS, PRESET_IDS, VIZ_LABEL, type Dimension, type ExplorerState, type PresetId, type Viz } from "@/features/performance/explorer-state"
import { METRICS, PLATFORMS, STATUSES, metricMeta, type CampaignStatus, type MetricKey, type Platform } from "@/mocks/performance"

type Props = {
  state: ExplorerState
  onPreset: (id: PresetId) => void
  onChange: (patch: Partial<ExplorerState>) => void
}

function Control({ label, value, children, ariaLabel }: { label: string; value: string; children: React.ReactNode; ariaLabel: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={ariaLabel} className="gap-1 px-2" />}>
        <span className="text-muted-foreground">{label}</span>
        <span className="max-w-64 truncate">{value}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

// Toolbar do Explorer (PD-013 · PD-017): preset → métricas + dimensão + filtros → viz. Controles compactos, uma linha.
export function ExplorerToolbar({ state, onPreset, onChange }: Props) {
  const navigate = useNavigate()
  const activeFilters =
    (PLATFORMS.length - state.platforms.length) + (STATUSES.length - state.statuses.length) + (state.attentionOnly ? 1 : 0)
  const presetLabel = state.preset === "custom" ? "Personalizado" : PRESETS[state.preset].label

  return (
    <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Controles do Explorer">
      <Control label="Preset" value={presetLabel} ariaLabel="Preset">
        <DropdownMenuRadioGroup value={state.preset} onValueChange={(v) => onPreset(v as PresetId)}>
          {PRESET_IDS.map((id) => (
            <DropdownMenuRadioItem key={id} value={id} closeOnClick>{PRESETS[id].label}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </Control>
      {state.preset === "custom" && (
        <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => onPreset(state.basePreset)} aria-label="Voltar ao preset">
          <RotateCcw data-icon="inline-start" />
          voltar
        </Button>
      )}

      <Separator orientation="vertical" className="mx-1 h-4" />

      <Control label="Metrics" value={state.metrics.map((m) => metricMeta[m].label).join(" · ") || "—"} ariaLabel="Metrics">
        {METRICS.map((m) => (
          <DropdownMenuCheckboxItem
            key={m}
            checked={state.metrics.includes(m)}
            onCheckedChange={() => {
              const next = METRICS.filter((k) => toggle(state.metrics, m).includes(k))
              if (next.length) onChange({ metrics: next })
            }}
          >
            {metricMeta[m].label}
          </DropdownMenuCheckboxItem>
        ))}
      </Control>

      <Control label="Dimension" value={DIMENSION_LABEL[state.dimension]} ariaLabel="Dimension">
        <DropdownMenuRadioGroup value={state.dimension} onValueChange={(v) => onChange({ dimension: v as Dimension })}>
          {(Object.keys(DIMENSION_LABEL) as Dimension[]).map((d) => (
            <DropdownMenuRadioItem key={d} value={d} closeOnClick>{DIMENSION_LABEL[d]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </Control>

      <Control label="Filters" value={activeFilters ? `${activeFilters} ativo${activeFilters > 1 ? "s" : ""}` : "Todos"} ariaLabel="Filters">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Platform</DropdownMenuLabel>
          {PLATFORMS.map((p) => (
            <DropdownMenuCheckboxItem key={p} checked={state.platforms.includes(p)} onCheckedChange={() => onChange({ platforms: toggle<Platform>(state.platforms, p) })}>
              {p}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Status</DropdownMenuLabel>
          {STATUSES.map((s) => (
            <DropdownMenuCheckboxItem key={s} checked={state.statuses.includes(s)} onCheckedChange={() => onChange({ statuses: toggle<CampaignStatus>(state.statuses, s) })}>
              {s}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Attention</DropdownMenuLabel>
          <DropdownMenuCheckboxItem checked={state.attentionOnly} onCheckedChange={(v) => onChange({ attentionOnly: Boolean(v) })}>
            Só com item de Intelligence
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
      </Control>

      <Control label="Viz" value={VIZ_LABEL[state.viz]} ariaLabel="Visualization">
        <DropdownMenuRadioGroup value={state.viz} onValueChange={(v) => onChange({ viz: v as Viz })}>
          {(Object.keys(VIZ_LABEL) as Viz[]).map((v) => (
            <DropdownMenuRadioItem key={v} value={v} closeOnClick>{VIZ_LABEL[v]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </Control>

      <div className="ml-auto">
        <Button variant="outline" size="sm" onClick={() => navigate("/reports")}>
          <FilePlus2 data-icon="inline-start" />
          Report
        </Button>
      </div>
    </div>
  )
}

export type { MetricKey }
