import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { simulateAr1 } from '../../math/probabilityStochastic'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'

interface TsState {
  phi: number
  sigma: number
  seed: number
}

const PRESETS: MathPreset<TsState>[] = [
  {
    id: 'ts-stationary',
    label: 'Stationary AR(1) (φ = 0.65, Fast ACF Decay)',
    tier: 'starter',
    description: 'Mean-reverting series whose autocorrelation decays geometrically as φ^k.',
    state: { phi: 0.65, sigma: 0.6, seed: 101 },
  },
  {
    id: 'ts-osc',
    label: 'Alternating AR(1) (φ = -0.80, Sawtooth ACF)',
    tier: 'standard',
    description: 'Negative φ makes consecutive steps bounce above and below zero.',
    state: { phi: -0.8, sigma: 0.6, seed: 101 },
  },
  {
    id: 'ts-unit-root',
    label: 'Unit Root Random Walk (φ = 1.00 — Non-Stationary!)',
    tier: 'edge',
    description: 'At |φ| >= 1, shocks never decay: variance grows linearly with time and ACF stays near 1.',
    state: { phi: 1.0, sigma: 0.6, seed: 101 },
  },
]

const useTsStore = create<
  TsState & {
    activePresetId: string
    setPhi: (p: number) => void
    setSigma: (s: number) => void
    applyPreset: (p: MathPreset<TsState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setPhi: (phi) => set({ phi, activePresetId: '' }),
  setSigma: (sigma) => set({ sigma, activePresetId: '' }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const TsCanvas: React.FC = () => {
  const st = useTsStore()
  const { series, acf } = useMemo(
    () => simulateAr1(st.phi, st.sigma, 100, st.seed),
    [st.phi, st.sigma, st.seed],
  )
  const stationary = Math.abs(st.phi) < 1

  return (
    <PlotCanvas2D
      showGrid={false}
      initialScale={50}
      topLeftBanner={
        <GraphFormulaCard
          latex={`X_t = ${fmtNum(st.phi, 2)}X_{t-1} + \\varepsilon_t,\\quad \\rho(k) = \\phi^k`}
          explanation={
            stationary
              ? 'Because |φ| < 1, random shocks decay geometrically and the bottom ACF bars shrink toward zero.'
              : 'At |φ| ≥ 1 (unit root), past shocks never fade so the series drifts like a random walk.'
          }
        />
      }
      hudItems={[
        { label: 'AR(1) φ', value: fmtNum(st.phi, 2), accent: 'sky' },
        { label: 'Stationary?', value: stationary ? 'Yes (|φ| < 1)' : 'No (unit root)', accent: stationary ? 'emerald' : 'rose' },
        { label: 'ACF lag-1', value: fmtNum(acf[1] ?? 0, 3), accent: 'amber' },
      ]}
      draw={({ ctx, width, height, theme }) => {
        // Top half: time series
        const topH = height * 0.45
        const midY = topH * 0.55
        const maxAbs = Math.max(2, ...series.map(Math.abs))
        const padX = 36

        ctx.strokeStyle = theme.axis
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(padX, midY)
        ctx.lineTo(width - padX, midY)
        ctx.stroke()

        ctx.strokeStyle = stationary ? theme.sky : theme.rose
        ctx.lineWidth = 2
        ctx.beginPath()
        series.forEach((v, i) => {
          const sx = padX + (i / (series.length - 1)) * (width - 2 * padX)
          const sy = midY - (v / maxAbs) * (topH * 0.36)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        drawMathCanvasText(ctx, 'Time series  Xₜ = φ Xₜ₋₁ + εₜ', padX, 24, theme.secondary, {
          fontSize: 11.5,
        })

        // Bottom half: ACF correlogram
        const baseY = height * 0.78
        const barH = height * 0.22
        ctx.strokeStyle = theme.axis
        ctx.beginPath()
        ctx.moveTo(padX, baseY)
        ctx.lineTo(width - padX, baseY)
        ctx.stroke()

        ctx.fillStyle = theme.secondary
        ctx.font = '11px "IBM Plex Sans", sans-serif'
        ctx.fillText('Sample autocorrelation (ACF lag 0–15)', padX, height * 0.53)

        const slotW = (width - 2 * padX) / acf.length
        acf.forEach((val, lag) => {
          const x = padX + lag * slotW + slotW * 0.2
          const w = Math.max(4, slotW * 0.6)
          const h = val * barH
          ctx.fillStyle = val >= 0 ? theme.amber : theme.rose
          ctx.fillRect(x, h >= 0 ? baseY - h : baseY, w, Math.abs(h))
        })

        drawCanvasTag(
          ctx,
          width - 210,
          24,
          stationary ? 'Stationary: shocks decay ✓' : 'Unit root: random walk drifts!',
          theme.bg,
          stationary ? theme.emerald : theme.rose,
          stationary ? theme.emerald : theme.rose,
        )
      }}
    />
  )
}

const TsControls: React.FC = () => {
  const st = useTsStore()
  return (
    <ParameterPanel
      sliders={[
        {
          id: 'ts-phi',
          label: 'Autoregressive φ',
          value: st.phi,
          min: -1.05,
          max: 1.05,
          step: 0.05,
          onChange: st.setPhi,
        },
        {
          id: 'ts-sig',
          label: 'Noise Std σ',
          value: st.sigma,
          min: 0.1,
          max: 1.5,
          step: 0.1,
          onChange: st.setSigma,
        },
      ]}
      presets={PRESETS}
      activePresetId={st.activePresetId}
      onSelectPreset={st.applyPreset}
    />
  )
}

export const TimeSeriesModule: MathModuleContract = {
  id: 'time-series-ar1',
  courseCode: 'MI4050E',
  title: 'Time Series AR(1), ACF & Unit-Root Stationarity',
  subtitleVi: 'Chuỗi thời gian AR(1) & Tính dừng',
  beginnerSummary:
    'An AR(1) process remembers a fraction φ of yesterday’s value plus fresh random noise. When |φ| < 1 it stays anchored around zero; at φ = 1 (a Random Walk) it forgets nothing and drifts away forever!',
  guidedSteps: [
    {
      id: 'ts-s1',
      prompt: 'Compare "Stationary AR(1)" vs "Unit Root Random Walk" in the bottom ACF bar chart.',
      hint: 'Stationary series show exponentially decaying ACF bars; random walks stay high across all lags.',
    },
  ],
  glossary: [
    {
      term: 'Unit Root',
      symbol: '|\\phi| = 1',
      plainEnglish: 'Boundary where a time series loses mean-reversion and becomes a random walk.',
    },
  ],
  theoryLatex: [
    'X_t = \\phi X_{t-1} + \\varepsilon_t, \\qquad \\rho(k) = \\phi^k \\text{ when } |\\phi| < 1',
  ],
  hypotheses: [
    'Weak stationarity requires |φ| < 1 so variance σ² / (1 - φ²) remains finite.',
  ],
  CanvasComponent: TsCanvas,
  ControlsComponent: TsControls,
}
