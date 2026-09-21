import { ExplorerControl as Control, ExplorerToolbarShell } from "@/components/domain/explorer-controls"
import { DropdownMenuCheckboxItem, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { DIMENSION_LABEL, PRESETS, PRESET_IDS, VIZ_LABEL, type Dimension, type ExplorerState, type PresetId, type Viz } from "@/features/performance/explorer-state"
import { METRICS, PLATFORMS, STATUSES, metricMeta, type CampaignStatus, type MetricKey, type Platform } from "@/mocks/performance"

type Props = {
  state: ExplorerState
  onPreset: (id: PresetId) => void
  onChange: (patch: Partial<ExplorerState>) => void
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

// Toolbar do Explorer (PD-013 · PD-017): preset → métricas + dimensão + filtros → viz, sobre a
// barra compartilhada com o E-commerce (`explorer-controls`).
export function ExplorerToolbar({ state, onPreset, onChange }: Props) {
  const activeFilters =
    (PLATFORMS.length - state.platforms.length) + (STATUSES.length - state.statuses.length) + (state.attentionOnly ? 1 : 0)
  const presetLabel = state.preset === "custom" ? "Personalizado" : PRESETS[state.preset].label
  const filterParts = [
    ...(state.platforms.length < PLATFORMS.length ? [state.platforms.join(" · ") || "sem plataforma"] : []),
    ...(state.statuses.length < STATUSES.length ? [state.statuses.join(" · ") || "sem status"] : []),
    ...(state.attentionOnly ? ["com item de Intelligence"] : []),
  ]
  const filterSummary = activeFilters ? filterParts.join(" · ") : "Todos"

  return (
    <ExplorerToolbarShell
      presetControl={
        <Control label="Visão" value={presetLabel}>
          <DropdownMenuRadioGroup value={state.preset} onValueChange={(v) => onPreset(v as PresetId)}>
            {PRESET_IDS.map((id) => (
              <DropdownMenuRadioItem key={id} value={id} closeOnClick>{PRESETS[id].label}</DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </Control>
      }
      onBackToPreset={state.preset === "custom" ? () => onPreset(state.basePreset) : undefined}
      backLabel={PRESETS[state.basePreset].label}
    >
      <Control label="Métricas" value={state.metrics.map((m) => metricMeta[m].label).join(" · ") || "—"}>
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

      <Control label="Dimensão" value={DIMENSION_LABEL[state.dimension]}>
        <DropdownMenuRadioGroup value={state.dimension} onValueChange={(v) => onChange({ dimension: v as Dimension })}>
          {(Object.keys(DIMENSION_LABEL) as Dimension[]).map((d) => (
            <DropdownMenuRadioItem key={d} value={d} closeOnClick>{DIMENSION_LABEL[d]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </Control>

      <Control label="Filtros" value={filterSummary}>
        <DropdownMenuGroup>
          <DropdownMenuLabel>Plataforma</DropdownMenuLabel>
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
          <DropdownMenuLabel>Atenção</DropdownMenuLabel>
          <DropdownMenuCheckboxItem checked={state.attentionOnly} onCheckedChange={(v) => onChange({ attentionOnly: Boolean(v) })}>
            Só com item de Inteligência
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
      </Control>

      <Control label="Gráfico" value={VIZ_LABEL[state.viz]}>
        <DropdownMenuRadioGroup value={state.viz} onValueChange={(v) => onChange({ viz: v as Viz })}>
          {(Object.keys(VIZ_LABEL) as Viz[]).map((v) => (
            <DropdownMenuRadioItem key={v} value={v} closeOnClick>{VIZ_LABEL[v]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </Control>
    </ExplorerToolbarShell>
  )
}

export type { MetricKey }
