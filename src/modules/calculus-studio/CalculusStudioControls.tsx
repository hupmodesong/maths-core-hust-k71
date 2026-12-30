import React from 'react'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { CALC_MODES, type CalcMainTab } from './modes'
import { useCalcStudioStore } from './store'

const MAIN_TABS: { id: CalcMainTab; label: string }[] = [
  { id: 'area', label: 'Area' },
  { id: 'arc', label: 'Arc' },
  { id: 'volume', label: 'Volume' },
  { id: 'surface', label: 'Surface' },
]

export const CalculusStudioControls: React.FC = () => {
  const st = useCalcStudioStore()
  const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
  const subModes = CALC_MODES.filter((m) => m.tab === st.mainTab)
  const preset = mode.presets[st.presetIdx] ?? mode.presets[0]
  const activeAxis = mode.hasAxisToggle ? st.axis : (mode.defaultAxis ?? 'Ox')
  const formula =
    typeof mode.formulaLatex === 'string' ? mode.formulaLatex : mode.formulaLatex[activeAxis]

  return (
    <div className="space-y-2.5">
      {/* Compact 4-Tab Bar */}
      <div
        className="grid grid-cols-4 gap-1 p-0.5 rounded border"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        {MAIN_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => st.setMainTab(t.id)}
            className="py-1 rounded font-mono-num text-[11px] cursor-pointer"
            style={
              st.mainTab === t.id
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sub-mode Pills */}
      <div className="flex flex-wrap gap-1">
        {subModes.map((m) => (
          <button
            key={m.id}
            onClick={() => st.setSubMode(m.id)}
            className="px-2 py-0.5 rounded border font-mono-num text-[10px] cursor-pointer"
            style={
              st.subModeId === m.id
                ? { borderColor: 'var(--hl-sky)', color: 'var(--hl-sky)' }
                : { borderColor: 'var(--border-grid)', color: 'var(--fg-secondary)' }
            }
          >
            {m.pill}
          </button>
        ))}
      </div>

      {/* Axis of revolution toggle (Surface Area) */}
      {mode.hasAxisToggle && (
        <div
          className="rounded border p-1.5 flex items-center justify-between gap-2"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
        >
          <span className="text-[10.5px] pl-1" style={{ color: 'var(--fg-secondary)' }}>
            Axis
          </span>
          <div className="grid grid-cols-2 gap-1 flex-1 max-w-[140px]">
            {(['Ox', 'Oy'] as const).map((ax) => (
              <button
                key={ax}
                type="button"
                onClick={() => st.setAxis(ax)}
                className="py-1 rounded text-[11px] cursor-pointer transition-colors"
                style={
                  activeAxis === ax
                    ? {
                        backgroundColor: ax === 'Ox' ? 'var(--hl-sky)' : 'var(--hl-emerald)',
                        color: 'var(--hl-on-accent)',
                        fontWeight: 600,
                      }
                    : { color: 'var(--fg-secondary)', backgroundColor: 'var(--bg-panel)' }
                }
              >
                <KaTeXBlock math={ax} throttleMs={0} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact Preset Dropdown */}
      <div
        className="rounded border p-2 flex items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <span className="font-mono-num text-[10px] shrink-0" style={{ color: 'var(--fg-secondary)' }}>
          Preset
        </span>
        <select
          value={st.presetIdx}
          onChange={(e) => st.applyPreset(Number(e.target.value))}
          className="flex-1 min-w-0 px-2 py-1 rounded border font-mono-num text-[11px] outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-grid)',
            color: 'var(--fg-primary)',
          }}
        >
          {mode.presets.map((p, idx) => (
            <option key={p.name} value={idx}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Formula + Live Substituted Coefficients */}
      <div
        className="rounded border p-2 overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <KaTeXBlock math={formula} displayMode />
      </div>

      {/* Live Variable Sliders (p, q, slice, bounds) */}
      <ParameterPanel
        sliders={[
          {
            id: 'calc-p',
            label: preset.pLabel ?? 'Coefficient p',
            value: st.p,
            min: 0.2,
            max: 5,
            step: 0.1,
            accent: 'sky',
            onChange: (p) => st.setParams(p, st.q),
          },
          {
            id: 'calc-q',
            label: preset.qLabel ?? 'Coefficient q',
            value: st.q,
            min: 0.1,
            max: 4,
            step: 0.1,
            accent: 'emerald',
            onChange: (q) => st.setParams(st.p, q),
          },
          {
            id: 'calc-slice',
            label: `Slice ${mode.varName}₀`,
            latexLabel: mode.varName === 'theta' ? '\\theta_0' : `${mode.varName}_0`,
            value: st.sliceFrac,
            min: 0.02,
            max: 0.98,
            step: 0.01,
            accent: 'amber',
            onChange: (v: number) => {
              st.setPlaying2D(false)
              st.setSliceFrac(v)
            },
          },
          ...(((mode.is3D && st.constructionStage === 'stack') ||
            ((mode.id === 'area_fx' || mode.id === 'area_polar') && st.constructionStage !== 'strip'))
            ? [
                {
                  id: 'calc-stack-n',
                  label:
                    mode.id === 'vol_washer_ox'
                      ? 'Washers N'
                      : mode.id === 'vol_disk_ox'
                        ? 'Disks N'
                        : mode.supportsShellUnroll
                          ? 'Shells N'
                          : mode.id === 'surf_fx'
                            ? 'Frustums N'
                            : mode.id === 'area_polar'
                              ? 'Sectors N'
                              : 'Rectangles N',
                  latexLabel: 'N',
                  value: st.stackN,
                  min: 4,
                  max: mode.supportsShellUnroll || mode.id === 'surf_fx' ? 36 : 40,
                  step: 1,
                  precision: 0,
                  accent: 'amber' as const,
                  onChange: (n: number) => {
                    st.setPlayingStack(false)
                    st.setPlaying2D(false)
                    st.setStackN(n)
                  },
                },
              ]
            : []),
          ...(mode.tab === 'arc'
            ? [
                {
                  id: 'calc-chords',
                  label: 'Chords N',
                  latexLabel: 'N',
                  value: st.chordsN,
                  min: 2,
                  max: 60,
                  step: 1,
                  precision: 0,
                  accent: 'amber' as const,
                  onChange: (n: number) => {
                    st.setPlaying2D(false)
                    st.setChordsN(n)
                  },
                },
              ]
            : []),
          ...(mode.is3D
            ? [
                {
                  id: 'calc-sweep',
                  label: 'Sweep φ (°)',
                  latexLabel: '\\varphi\\,(^\\circ)',
                  value: st.sweepDeg,
                  min: 0,
                  max: 360,
                  step: 5,
                  precision: 0,
                  onChange: (deg: number) => {
                    st.setPlayingSweep(false)
                    st.setSweepDeg(deg)
                  },
                },
              ]
            : []),
        ]}
      />

      {/* Expression Inputs (with live LaTeX preview) + Bounds */}
      <div className="space-y-2">
        {mode.inputs.map((inp) => (
          <FormulaInputBox
            key={inp.key}
            label={inp.label}
            latexPrefix={
              inp.key === 'f'
                ? mode.id === 'vol_shell_ox' ? 'f(y)' : 'f(x)'
                : inp.key === 'g'
                  ? mode.id === 'vol_shell_ox' ? 'g(y)' : 'g(x)'
                  : inp.key === 'rOuter'
                    ? 'r_{\\text{out}}(\\theta)'
                    : inp.key === 'rInner'
                      ? 'r_{\\text{in}}(\\theta)'
                      : inp.key === 'xt'
                        ? 'x(t)'
                        : 'y(t)'
            }
            value={st.rawExprs[inp.key] ?? ''}
            onChange={(val) => st.setExpr(inp.key, val)}
            error={st.syntaxError}
            hint={`var: ${mode.varName}, p, q`}
          />
        ))}

        <div className="space-y-3 pt-1">
          <ScrubbableNumberInput
            label={`Bound ${mode.boundLabels[0]}`}
            value={st.a}
            step={0.1}
            min={-10}
            max={10}
            onChange={(v) => st.setBounds(v, st.b)}
          />
          <ScrubbableNumberInput
            label={`Bound ${mode.boundLabels[1]}`}
            value={st.b}
            step={0.1}
            min={-10}
            max={10}
            onChange={(v) => st.setBounds(st.a, v)}
          />
        </div>
      </div>
    </div>
  )
}
