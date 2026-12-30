import { create } from 'zustand'
import { compileSafeExpr, type ScalarFn } from '../../math/calculus'
import { prefersReducedMotion } from '../../utils/tween'
import { CALC_MODES, type CalcMainTab, type CalcSubMode } from './modes'

export type ConstructionStage = 'strip' | 'revolve' | 'stack'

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
  constructionStage: ConstructionStage
  stackN: number
  speed: number
  playingSweep: boolean
  playingStack: boolean
  playing2D: boolean
  showCrossSection: boolean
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
  setConstructionStage: (stage: ConstructionStage) => void
  setStackN: (n: number) => void
  cycleSpeed: () => void
  setPlayingSweep: (p: boolean) => void
  setPlayingStack: (p: boolean) => void
  setPlaying2D: (p: boolean) => void
  setShowCrossSection: (show: boolean) => void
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

const initialMode = CALC_MODES.find((m) => m.id === 'vol_disk_ox') ?? CALC_MODES[0]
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
  axis: initialMode.defaultAxis ?? 'Ox',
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
  constructionStage: 'revolve',
  stackN: 12,
  speed: 1,
  playingSweep: false,
  playingStack: false,
  playing2D: false,
  showCrossSection: true,
  unrollFrac: 0.0,
  playingUnroll: false,
  showCodeModal: false,

  setMainTab: (tab) => {
    const first = CALC_MODES.find((m) => m.tab === tab)
    if (!first) return
    const pr = first.presets[0]
    const comp = compileAll(first, pr.exprs, pr.p, pr.q)
    set((cur) => ({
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
      constructionStage: 'revolve',
      sweepDeg: cur.sweepDeg === 0 ? 270 : cur.sweepDeg,
      playingSweep: false,
      playingStack: false,
      playing2D: false,
      unrollFrac: 0,
      playingUnroll: false,
    }))
  },

  setSubMode: (modeId) => {
    const mode = CALC_MODES.find((m) => m.id === modeId)
    if (!mode) return
    const pr = mode.presets[0]
    const comp = compileAll(mode, pr.exprs, pr.p, pr.q)
    set((cur) => ({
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
      constructionStage: 'revolve',
      sweepDeg: cur.sweepDeg === 0 ? 270 : cur.sweepDeg,
      playingSweep: false,
      playingStack: false,
      playing2D: false,
      unrollFrac: 0,
      playingUnroll: false,
    }))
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
  setSweepDeg: (sweepDeg) => set({ sweepDeg: Math.max(0, Math.min(360, sweepDeg)) }),
  setConstructionStage: (stage) => {
    const cur = get()
    const mode = CALC_MODES.find((m) => m.id === cur.subModeId) ?? CALC_MODES[0]
    const reduced = prefersReducedMotion()
    if (stage === 'strip') {
      set({
        constructionStage: 'strip',
        playingSweep: false,
        playingStack: false,
        playing2D: false,
        sweepDeg: 0,
      })
    } else if (stage === 'revolve') {
      set({
        constructionStage: 'revolve',
        playingStack: false,
        playing2D: false,
        sweepDeg: mode.is3D
          ? reduced
            ? 270
            : cur.sweepDeg < 15 || cur.sweepDeg >= 355
              ? 15
              : cur.sweepDeg
          : cur.sweepDeg,
        playingSweep: mode.is3D && !reduced,
      })
    } else {
      set({
        constructionStage: 'stack',
        playingSweep: false,
        playingStack: false,
        playing2D: false,
        sweepDeg: mode.is3D && cur.sweepDeg < 180 ? 300 : cur.sweepDeg,
      })
    }
  },
  setStackN: (stackN) => set({ stackN: Math.max(4, Math.min(40, Math.round(stackN))) }),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  setPlayingSweep: (playingSweep) => set({ playingSweep }),
  setPlayingStack: (playingStack) => set({ playingStack }),
  setPlaying2D: (playing2D) => set({ playing2D }),
  setShowCrossSection: (showCrossSection) => set({ showCrossSection }),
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
