import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { createRng, fmtNum } from '../../math/constants'
import { tourLength } from '../../math/optimization'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'

interface CombState {
  algo: 'sa' | 'greedy'
  numCities: number
  saSteps: number
  seed: number
  customCities: [number, number][] | null
}

const PRESETS: MathPreset<CombState>[] = [
  {
    id: 'co-sa',
    label: 'Simulated Annealing (Escapes Local Crossings)',
    tier: 'starter',
    description: 'Click canvas to place custom cities, or adjust iterations to watch 2-opt untangle crossings.',
    state: { algo: 'sa', numCities: 14, saSteps: 600, seed: 19, customCities: null },
  },
  {
    id: 'co-greedy',
    label: 'Greedy Nearest Neighbor (Long Final Jump Trap!)',
    tier: 'edge',
    description: 'Picking closest unvisited city strands distant cities requiring huge wrap-around jumps.',
    state: { algo: 'greedy', numCities: 14, saSteps: 600, seed: 19, customCities: null },
  },
]

const useCoStore = create<
  CombState & {
    activePresetId: string
    setAlgo: (a: CombState['algo']) => void
    setNumCities: (n: number) => void
    setSaSteps: (s: number) => void
    addCity: (wx: number, wy: number) => void
    clearCustomCities: () => void
    nextSeed: () => void
    applyPreset: (p: MathPreset<CombState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setAlgo: (algo) => set({ algo, activePresetId: '' }),
  setNumCities: (numCities) => set({ numCities, customCities: null, activePresetId: '' }),
  setSaSteps: (saSteps) => set({ saSteps }),
  addCity: (wx, wy) =>
    set((s) => ({
      customCities: [...(s.customCities ?? []), [wx, wy] as [number, number]].slice(0, 30),
      activePresetId: '',
    })),
  clearCustomCities: () => set({ customCities: [], activePresetId: '' }),
  nextSeed: () => set((s) => ({ seed: s.seed + 7, customCities: null })),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const CombCanvas: React.FC = () => {
  const st = useCoStore()

  const { cities, order, length } = useMemo(() => {
    const rng = createRng(st.seed)
    const pts: [number, number][] =
      st.customCities !== null
        ? st.customCities
        : Array.from({ length: st.numCities }, () => [(rng() - 0.5) * 5.2, (rng() - 0.5) * 4.2])

    if (pts.length < 2) return { cities: pts, order: pts.map((_, i) => i), length: 0 }

    if (st.algo === 'greedy') {
      const used = new Set([0])
      const ord = [0]
      while (ord.length < pts.length) {
        const cur = ord[ord.length - 1]
        let best = -1
        let bestD = Infinity
        for (let j = 0; j < pts.length; j++) {
          if (!used.has(j)) {
            const d = Math.hypot(pts[cur][0] - pts[j][0], pts[cur][1] - pts[j][1])
            if (d < bestD) {
              bestD = d
              best = j
            }
          }
        }
        used.add(best)
        ord.push(best)
      }
      return { cities: pts, order: ord, length: tourLength(pts, ord) }
    }

    let ord = pts.map((_, i) => i)
    let curLen = tourLength(pts, ord)
    for (let step = 0; step < st.saSteps; step++) {
      const T = 1.5 * Math.pow(0.992, step)
      const i = Math.floor(rng() * pts.length)
      const j = Math.floor(rng() * pts.length)
      if (i === j) continue
      const lo = Math.min(i, j)
      const hi = Math.max(i, j)
      const cand = [...ord.slice(0, lo), ...ord.slice(lo, hi + 1).reverse(), ...ord.slice(hi + 1)]
      const candLen = tourLength(pts, cand)
      const delta = candLen - curLen
      if (delta < 0 || rng() < Math.exp(-delta / Math.max(1e-4, T))) {
        ord = cand
        curLen = candLen
      }
    }
    return { cities: pts, order: ord, length: curLen }
  }, [st.algo, st.numCities, st.saSteps, st.seed, st.customCities])

  return (
    <PlotCanvas2D
      showGrid={false}
      initialScale={84}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            st.algo === 'sa'
              ? `P(\\text{accept } \\Delta L) = \\exp\\!\\left(-\\frac{\\Delta L}{T_k}\\right),\\; L = ${fmtNum(length, 2)}`
              : `\\text{Greedy Nearest Neighbor},\\; L = ${fmtNum(length, 2)}`
          }
          explanation="Simulated Annealing accepts temporary detours at high T to untangle crossings into a shorter loop."
        />
      }
      onWorldClick={(wx, wy) => st.addCity(Number(wx.toFixed(2)), Number(wy.toFixed(2)))}
      hudItems={[
        { label: 'SOLVER', value: st.algo === 'sa' ? 'SIM ANNEALING' : 'GREEDY NN', accent: st.algo === 'sa' ? 'emerald' : 'amber' },
        { label: 'CITIES', value: `${cities.length}`, accent: 'sky' },
        { label: 'TOUR LENGTH', value: fmtNum(length, 3), accent: 'sky' },
      ]}
      legendItems={[{ label: 'Click canvas to place custom cities', style: st.algo === 'sa' ? 'sky' : 'amber' }]}
      draw={({ ctx, theme, toScreen }) => {
        if (order.length >= 2) {
          ctx.strokeStyle = st.algo === 'sa' ? theme.sky : theme.amber
          ctx.lineWidth = 2.2
          ctx.beginPath()
          order.forEach((cityIdx, i) => {
            const [sx, sy] = toScreen(cities[cityIdx][0], cities[cityIdx][1])
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.closePath()
          ctx.stroke()
        }

        cities.forEach((c, idx) => {
          const [sx, sy] = toScreen(c[0], c[1])
          ctx.fillStyle = idx === 0 ? theme.emerald : theme.bg
          ctx.strokeStyle = idx === 0 ? theme.emerald : theme.sky
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(sx, sy, 5.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        })
      }}
    />
  )
}

const CombControls: React.FC = () => {
  const st = useCoStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {(['sa', 'greedy'] as const).map((a) => (
          <button
            key={a}
            onClick={() => st.setAlgo(a)}
            className="py-1 rounded font-mono-num text-[10px] uppercase cursor-pointer"
            style={
              st.algo === a
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {a === 'sa' ? 'Simulated Annealing' : 'Greedy Nearest'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={st.nextSeed}
          className="py-1 rounded border font-mono-num text-[10px] cursor-pointer"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
        >
          Random Map
        </button>
        <button
          onClick={st.clearCustomCities}
          className="py-1 rounded border font-mono-num text-[10px] cursor-pointer"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)', color: 'var(--hl-amber)' }}
        >
          Clear (Click to Place)
        </button>
      </div>

      <ParameterPanel
        sliders={[
          { id: 'co-n', label: 'Random Cities N', value: st.numCities, min: 6, max: 24, step: 1, precision: 0, accent: 'sky', onChange: st.setNumCities },
          { id: 'co-s', label: 'Annealing Iterations', value: st.saSteps, min: 0, max: 1200, step: 50, precision: 0, accent: 'emerald', onChange: st.setSaSteps },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const CombinatorialOptModule: MathModuleContract = {
  id: 'combinatorial-tsp',
  courseCode: 'MI3611E',
  title: 'Combinatorial Optimization: TSP & Simulated Annealing',
  subtitleVi: 'Tối ưu tổ hợp & Thuật toán tiến hóa / Luyện kim',
  beginnerSummary:
    'For NP-hard routing problems like the Traveling Salesman Problem, exact search scales factorially; 2-opt local swaps and Simulated Annealing escape greedy local traps to approach global minimum tour length.',
  guidedSteps: [
    {
      id: 'co-s1',
      prompt: 'Compare "Greedy Nearest Neighbor" vs "Simulated Annealing" on the same city map.',
      hint: 'Check the HUD Tour Length: Greedy gets trapped by a long closing edge, whereas Simulated Annealing untangles crossings.',
    },
  ],
  glossary: [{ term: 'Metropolis Criterion', symbol: 'P = e^{-\\Delta L / T}', plainEnglish: 'Probability of accepting a slightly worse tour at temperature T to escape local traps.' }],
  theoryLatex: ['P(\\text{accept } \\Delta L > 0) = \\exp\\!\\left(-\\frac{\\Delta L}{T_k}\\right), \\qquad T_k = T_0 \\gamma^k'],
  hypotheses: ['Cooling too fast traps the search in crossed local optima (analogous to rapid quenching in metallurgy).'],
  CanvasComponent: CombCanvas,
  ControlsComponent: CombControls,
}
