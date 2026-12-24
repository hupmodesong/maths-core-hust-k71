import type { MathPreset } from '../../types/curriculum'
import { ScrubbableNumberInput } from './ScrubbableNumberInput'

export interface SliderSpec {
  id: string
  label: string
  value: number
  min: number
  max: number
  step: number
  precision?: number
  accent?: 'sky' | 'amber' | 'rose' | 'emerald'
  onChange: (v: number) => void
}

interface ParameterPanelProps<TState> {
  sliders: SliderSpec[]
  presets?: MathPreset<TState>[]
  activePresetId?: string
  onSelectPreset?: (preset: MathPreset<TState>) => void
}

export function ParameterPanel<TState>({
  sliders,
  presets,
  activePresetId,
  onSelectPreset,
}: ParameterPanelProps<TState>) {
  const activePreset = presets?.find((p) => p.id === activePresetId)

  return (
    <div className="space-y-3.5">
      {presets && presets.length > 0 && onSelectPreset && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-medium shrink-0"
              style={{ color: 'var(--fg-secondary)' }}
            >
              Preset
            </span>
            <select
              value={activePresetId || ''}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value)
                if (found) onSelectPreset(found)
              }}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-xs outline-none cursor-pointer transition-colors hover:border-[var(--fg-muted)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-grid)',
                color: 'var(--fg-primary)',
              }}
            >
              {!activePresetId && <option value="">Custom parameters</option>}
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.tier.toUpperCase()}] {p.label}
                </option>
              ))}
            </select>
          </div>
          {activePreset && (
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--fg-secondary)' }}
            >
              {activePreset.description}
            </p>
          )}
        </div>
      )}

      {sliders.length > 0 && (
        <div
          className="rounded-lg border p-3 space-y-3"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-grid)',
          }}
        >
          {sliders.map((s) => (
            <div key={s.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={s.id}
                  className="text-xs font-medium"
                  style={{
                    color: s.accent
                      ? `var(--hl-${s.accent})`
                      : 'var(--fg-secondary)',
                  }}
                >
                  {s.label}
                </label>
                <div className="w-16">
                  <ScrubbableNumberInput
                    value={s.value}
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    precision={s.precision ?? 2}
                    onChange={s.onChange}
                  />
                </div>
              </div>
              <input
                id={s.id}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                onChange={(e) => s.onChange(Number(e.target.value))}
                className="w-full"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
