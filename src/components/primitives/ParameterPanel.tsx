import type { MathPreset } from '../../types/curriculum'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'
import { ScrubbableNumberInput } from './ScrubbableNumberInput'

export interface SliderSpec {
  id: string
  label: string
  latexLabel?: string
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
  return (
    <div className="space-y-2.5">
      {presets && presets.length > 0 && onSelectPreset && (
        <div className="space-y-1">
          <label className="block text-[11px] text-[#808080]">
            Example
          </label>
          <select
            value={activePresetId || ''}
            onChange={(e) => {
              const found = presets.find((p) => p.id === e.target.value)
              if (found) onSelectPreset(found)
            }}
            className="w-full px-2 py-1 rounded border text-[11.5px] outline-none cursor-pointer transition-colors hover:border-[#404040]"
            style={{
              backgroundColor: '#000000',
              borderColor: '#1f1f1f',
              color: '#ffffff',
            }}
          >
            {!activePresetId && <option value="">Adjusted</option>}
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {sliders.length > 0 && (
        <div className="space-y-2">
          {sliders.map((s) => (
            <div key={s.id} className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={s.id}
                  className="text-[11px] truncate"
                  style={{
                    color: s.accent ? `var(--hl-${s.accent})` : '#a3a3a3',
                  }}
                >
                  {s.latexLabel ? (
                    <KaTeXBlock math={s.latexLabel} throttleMs={0} />
                  ) : (
                    <MathText text={s.label} />
                  )}
                </label>
                <div className="w-14 shrink-0">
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
