import { create } from 'zustand'
import { compileSafeExpr, type ScalarFn } from '../../math/calculus'
import { CALC_MODES, type CalcMainTab, type CalcSubMode } from './modes'

interface CalcStudioStore {
  mainTab: CalcMainTab
  subModeId: string
  axis: 'Ox' | 'Oy'
  rawExprs: Record<string, string>
  compiledExprs: Record<string, ScalarFn>
  syntaxError: string | null
  a: number
  b: number
  p: number
  q: number
  presetIdx: number
  sliceFrac: number
  chordsN: number
  sweepDeg: number
  unrollFrac: number
  playingUnroll: boolean
  showCodeModal: boolean

  setMainTab: (tab: CalcMainTab) => void
  setSubMode: (modeId: string) => void
  setAxis: (axis: 'Ox' | 'Oy') => void
  setExpr: (key: string, value: string) => void
  setBounds: (a: number, b: number) => void
  setParams: (p: number, q: number) => void
  setSliceFrac: (f: number) => void
  setChordsN: (n: number) => void
  setSweepDeg: (deg: number) => void
  setUnrollFrac: (f: number) => void
  setPlayingUnroll: (p: boolean) => void
  setShowCodeModal: (open: boolean) => void
  applyPreset: (index: number) => void
}

function compileAll(
  mode: CalcSubMode,
  raw: Record<string, string>,
  p: number,
  q: number,
  prevCompiled?: Record<string, ScalarFn>,
): { compiled: Record<string, ScalarFn>; error: string | null } {
  const compiled: Record<string, ScalarFn> = {}
  let error: string | null = null
  for (const inp of mode.inputs) {
    const res = compileSafeExpr(raw[inp.key] ?? '0', mode.varName, { p, q })
    if (res.fn) compiled[inp.key] = res.fn
    else {
      error = `${inp.key}: ${res.error ?? 'Syntax error'}`
      compiled[inp.key] = prevCompiled?.[inp.key] ?? (() => 0)
    }
  }
  return { compiled, error }
}

const initialMode = CALC_MODES.find((m) => m.id === 'vol_shell_oy') ?? CALC_MODES[0]
const initialPreset = initialMode.presets[0]
const initialCompiled = compileAll(
  initialMode,
  initialPreset.exprs,
  initialPreset.p,
  initialPreset.q,
)

export const useCalcStudioStore = create<CalcStudioStore>((set, get) => ({
  mainTab: initialMode.tab,
  subModeId: initialMode.id,
  axis: initialMode.defaultAxis ?? 'Oy',
  rawExprs: { ...initialPreset.exprs },
  compiledExprs: initialCompiled.compiled,
  syntaxError: initialCompiled.error,
  a: initialPreset.a,
  b: initialPreset.b,
  p: initialPreset.p,
  q: initialPreset.q,
  presetIdx: 0,
  sliceFrac: 0.55,
  chordsN: 10,
  sweepDeg: 270,
  unrollFrac: 0.0,
  playingUnroll: false,
  showCodeModal: false,

  setMainTab: (tab) => {
    const first = CALC_MODES.find((m) => m.tab === tab)
    if (!first) return
    const pr = first.presets[0]
    const comp = compileAll(first, pr.exprs, pr.p, pr.q)
    set({
      mainTab: tab,
      subModeId: first.id,
      axis: first.defaultAxis ?? 'Ox',
      rawExprs: { ...pr.exprs },
      compiledExprs: comp.compiled,
      syntaxError: comp.error,
      a: pr.a,
      b: pr.b,
      p: pr.p,
      q: pr.q,
      presetIdx: 0,
      unrollFrac: 0,
      playingUnroll: false,
    })
  },

  setSubMode: (modeId) => {
    const mode = CALC_MODES.find((m) => m.id === modeId)
    if (!mode) return
    const pr = mode.presets[0]
    const comp = compileAll(mode, pr.exprs, pr.p, pr.q)
    set({
      mainTab: mode.tab,
      subModeId: mode.id,
      axis: mode.defaultAxis ?? 'Ox',
      rawExprs: { ...pr.exprs },
      compiledExprs: comp.compiled,
      syntaxError: comp.error,
      a: pr.a,
      b: pr.b,
      p: pr.p,
      q: pr.q,
      presetIdx: 0,
      unrollFrac: 0,
      playingUnroll: false,
    })
  },

  setAxis: (axis) => set({ axis }),

  setExpr: (key, value) => {
    const st = get()
    const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
    const nextRaw = { ...st.rawExprs, [key]: value }
    const res = compileSafeExpr(value, mode.varName, { p: st.p, q: st.q })
    if (res.fn) {
      set({
        rawExprs: nextRaw,
        compiledExprs: { ...st.compiledExprs, [key]: res.fn },
        syntaxError: null,
      })
    } else {
      set({
        rawExprs: nextRaw,
        syntaxError: `${key}: ${res.error ?? 'Syntax error'}`,
      })
    }
  },

  setBounds: (a, b) => set({ a, b }),

  setParams: (p, q) => {
    const st = get()
    const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
    const comp = compileAll(mode, st.rawExprs, p, q, st.compiledExprs)
    set({ p, q, compiledExprs: comp.compiled, syntaxError: comp.error })
  },

  setSliceFrac: (sliceFrac) => set({ sliceFrac }),
  setChordsN: (chordsN) => set({ chordsN }),
  setSweepDeg: (sweepDeg) => set({ sweepDeg }),
  setUnrollFrac: (unrollFrac) => set({ unrollFrac }),
  setPlayingUnroll: (playingUnroll) => set({ playingUnroll }),
  setShowCodeModal: (showCodeModal) => set({ showCodeModal }),

  applyPreset: (index) => {
    const st = get()
    const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
    const pr = mode.presets[index]
    if (!pr) return
    const comp = compileAll(mode, pr.exprs, pr.p, pr.q)
    set({
      rawExprs: { ...pr.exprs },
      compiledExprs: comp.compiled,
      syntaxError: comp.error,
      a: pr.a,
      b: pr.b,
      p: pr.p,
      q: pr.q,
      presetIdx: index,
    })
  },
}))
