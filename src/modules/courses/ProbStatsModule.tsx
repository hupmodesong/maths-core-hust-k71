import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { normalPdf, sampleCltMeans, type CltPopulation } from '../../math/probabilityStochastic'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface ProbState {
  population: CltPopulation
  sampleSize: number
  trials: number
}

const PRESETS: MathPreset<ProbState>[] = [
  {
    id: 'ps-uniform',
    label: 'Uniform Population (Fast Bell Convergence)',
    tier: 'starter',
    description: 'Averaging n >= 5 flat uniform numbers already creates a clean Gaussian bell.',
    state: { population: 'uniform', sampleSize: 10, trials: 1200 },
  },
  {
    id: 'ps-exponential',
    label: 'Skewed Exponential (n=1 Skew vs n=30 Bell)',
    tier: 'standard',
    description: 'At n=1 the histogram is sharply skewed; raising n -> 30 symmetrizes it into N(0, 1/n).',
    state: { population: 'exponential', sampleSize: 20, trials: 1400 },
  },
  {
    id: 'ps-cauchy',
    label: 'Cauchy Heavy Tails (CLT Breaks!)',
    tier: 'edge',
    description: 'Cauchy has infinite variance: averaging n=30 samples NEVER narrows into a bell curve!',
    state: { population: 'cauchy', sampleSize: 25, trials: 1200 },
  },
]

const useProbStore = create<
  ProbState & {
    activePresetId: string
    setPopulation: (p: CltPopulation) => void
    setSampleSize: (n: number) => void
    setTrials: (t: number) => void
    applyPreset: (p: MathPreset<ProbState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setPopulation: (population) => set({ population, activePresetId: '' }),
  setSampleSize: (sampleSize) => set({ sampleSize }),
  setTrials: (trials) => set({ trials }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const ProbCanvas: React.FC = () => {
  const { population, sampleSize, trials } = useProbStore()

  const { bins, mean, std, maxDensity } = useMemo(() => {
    const means = sampleCltMeans(population, sampleSize, trials, 42)
    const empMean = means.reduce((a, b) => a + b, 0) / means.length
    const empVar = means.reduce((s, v) => s + (v - empMean) ** 2, 0) / means.length
    const empStd = Math.sqrt(empVar)

    const numBins = 32
    const minX = -3.2
    const maxX = 3.2
    const binW = (maxX - minX) / numBins
    const counts = Array(numBins).fill(0)
    for (const m of means) {
      const idx = Math.floor((m - minX) / binW)
      if (idx >= 0 && idx < numBins) counts[idx]++
    }
    const densities = counts.map((c) => c / (means.length * binW))
    const maxD = Math.max(0.5, ...densities)
    return {
      bins: densities.map((d, i) => ({ x: minX + i * binW, w: binW, d })),
      mean: empMean,
      std: empStd,
      maxDensity: maxD,
    }
  }, [population, sampleSize, trials])

  return (
    <PlotCanvas2D
      initialScale={75}
      initialOffset={[0, 1.1]}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            population === 'cauchy'
              ? `\\sigma^2 = \\infty \\implies \\text{CLT fails}`
              : `\\bar{X}_n \\sim \\mathcal{N}\\!\\left(\\mu,\\,\\frac{\\sigma^2}{${sampleSize}}\\right),\\; SE = ${fmtNum(1 / Math.sqrt(sampleSize), 3)}`
          }
          explanation={
            population === 'cauchy'
              ? 'Cauchy lacks a finite variance, so averaging n samples never narrows into a bell curve.'
              : 'Averaging n samples shrinks spread by 1/√n and pulls the histogram onto the amber Normal bell.'
          }
        />
      }
      hudItems={[
        { label: 'Population', value: population[0].toUpperCase() + population.slice(1), accent: population === 'cauchy' ? 'rose' : 'sky' },
        { label: 'Sample n', value: `${sampleSize}`, accent: 'amber' },
        { label: 'Mean x̄', value: fmtNum(mean, 3) },
        { label: 'Emp SE', value: fmtNum(std, 3), accent: 'emerald' },
      ]}
      legendItems={[
        { label: 'Sample-Mean Histogram', style: 'sky' },
        { label: 'Theoretical CLT Bell', style: 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        const yScale = 2.6 / maxDensity
        bins.forEach((b) => {
          const [sx1, sy1] = toScreen(b.x, b.d * yScale)
          const [sx2, sy0] = toScreen(b.x + b.w, 0)
          ctx.fillStyle = population === 'cauchy' ? theme.rose : theme.sky
          ctx.globalAlpha = 0.28
          ctx.fillRect(sx1 + 1, sy1, Math.max(1, sx2 - sx1 - 2), sy0 - sy1)
          ctx.globalAlpha = 1
          ctx.strokeStyle = population === 'cauchy' ? theme.rose : theme.sky
          ctx.lineWidth = 1
          ctx.strokeRect(sx1 + 1, sy1, Math.max(1, sx2 - sx1 - 2), sy0 - sy1)
        })

        if (population !== 'cauchy') {
          const theoSigma = 1 / Math.sqrt(sampleSize)
          ctx.strokeStyle = theme.amber
          ctx.lineWidth = 2.4
          ctx.beginPath()
          for (let i = 0; i <= 140; i++) {
            const x = -3.2 + (i / 140) * 6.4
            const y = normalPdf(x, 0, theoSigma) * yScale
            const [sx, sy] = toScreen(x, y)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
        }
        const [tx, ty] = toScreen(0, 2.2)
        drawCanvasTag(
          ctx,
          tx - 78,
          ty,
          population === 'cauchy' ? 'Heavy tails: mean never narrows!' : `Bell narrows at σ/√n (n=${sampleSize})`,
          theme.bg,
          population === 'cauchy' ? theme.rose : theme.amber,
          population === 'cauchy' ? theme.rose : theme.amber,
        )
      }}
    />
  )
}

const ProbControls: React.FC = () => {
  const st = useProbStore()
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1">
        {(['uniform', 'exponential', 'bimodal', 'cauchy'] as const).map((pop) => (
          <button
            key={pop}
            onClick={() => st.setPopulation(pop)}
            className="py-1 font-mono-num text-[10px] border cursor-pointer"
            style={
              st.population === pop
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)', borderColor: 'var(--inv-bg)' }
                : { backgroundColor: 'var(--bg-canvas)', color: 'var(--fg-secondary)', borderColor: 'var(--border-grid)' }
            }
          >
            {pop[0].toUpperCase() + pop.slice(1)}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'ps-n',
            label: 'Sample Size n per Mean',
            value: st.sampleSize,
            min: 1,
            max: 50,
            step: 1,
            precision: 0,
            onChange: st.setSampleSize,
          },
          {
            id: 'ps-trials',
            label: 'Number of Trials',
            value: st.trials,
            min: 200,
            max: 3000,
            step: 100,
            precision: 0,
            onChange: st.setTrials,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const ProbStatsModule: MathModuleContract = {
  id: 'prob-clt',
  courseCode: 'MI3030E',
  title: 'Central Limit Theorem & Heavy-Tail Failure',
  subtitleVi: 'Định lý giới hạn trung tâm & Phân phối xác suất',
  beginnerSummary:
    'Even if individual measurements come from a wild, skewed, or two-humped population, averaging n independent samples turns the distribution of the average into a narrow, predictable Gaussian bell curve!',
  guidedSteps: [
    {
      id: 'ps-s1',
      prompt: 'Pick "Skewed Exponential" and slide Sample Size n from 1 to 30.',
      hint: 'At n=1 you see the raw skewed exponential; by n=20 the sample means snap onto the dashed Normal curve with width σ/√n.',
    },
    {
      id: 'ps-s2',
      prompt: 'Click "Cauchy Heavy Tails" and raise n to 50.',
      hint: 'The Central Limit Theorem requires finite variance (σ² < ∞). Cauchy lacks a finite mean or variance, so averaging never narrows!',
    },
  ],
  glossary: [
    {
      term: 'Standard Error',
      symbol: 'SE = \\sigma / \\sqrt{n}',
      plainEnglish: 'How tightly sample averages cluster around the true mean.',
    },
  ],
  theoryLatex: [
    '\\sqrt{n}\\left(\\bar{X}_n - \\mu\\right) \\xrightarrow{d} \\mathcal{N}(0, \\sigma^2) \\quad \\text{(when } \\sigma^2 < \\infty \\text{)}',
  ],
  hypotheses: [
    'Independent identically distributed (i.i.d.) samples with finite variance σ² < ∞ are mandatory; heavy-tailed Cauchy data violates this.',
  ],
  CanvasComponent: ProbCanvas,
  ControlsComponent: ProbControls,
}
