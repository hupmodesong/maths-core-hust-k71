import React, { useEffect, useMemo, useRef } from 'react'
import { create } from 'zustand'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { useAppStore } from '../../store/useAppStore'
import { prefersReducedMotion } from '../../utils/tween'
import {
  evalLeibnizMix,
  type LeibnizUId,
  type LeibnizVId,
} from '../../math/hustCalcExtras'

const U_OPTIONS: { id: LeibnizUId; latex: string; icon: React.ReactNode }[] = [
  { id: 'x', latex: 'x', icon: PresetIcons.curveLine('#58C4DD') },
  { id: 'x-plus-1', latex: 'x+1', icon: PresetIcons.curveLine('#58C4DD') },
  { id: 'x2', latex: 'x^2', icon: PresetIcons.curvePoly2('#58C4DD') },
  { id: 'x3', latex: 'x^3', icon: PresetIcons.curvePoly3('#58C4DD') },
]

const V_OPTIONS: { id: LeibnizVId; latex: string; icon: React.ReactNode }[] = [
  { id: 'exp', latex: 'e^x', icon: PresetIcons.curveExp('#F4D03F') },
  { id: 'exp2x', latex: 'e^{2x}', icon: PresetIcons.curveExp('#F4D03F') },
  { id: 'sin', latex: '\\sin x', icon: PresetIcons.curveSin('#F4D03F') },
  { id: 'cos', latex: '\\cos x', icon: PresetIcons.curveCos('#F4D03F') },
  { id: 'ln1px', latex: '\\ln(1+x)', icon: PresetIcons.curveLog('#83C167') },
]

const TERM_COLORS = ['#58C4DD', '#83C167', '#F4D03F', '#9A72AC', '#5CD0B3']

type ViewTab = 'construct' | 'curves'
type AnimPhase = 'idle' | 'split' | 'merge'

interface LeibnizState {
  uId: LeibnizUId
  vId: LeibnizVId
  n: number
  builtLevel: number
  animPhase: AnimPhase
  phaseProgress: number
  isPlaying: boolean
  showConcrete: boolean
  viewTab: ViewTab
  activeTermK: number | null
  showFactors: boolean
  setField: (patch: Partial<LeibnizState>) => void
  startConstruction: () => void
  stepLevel: (delta: number) => void
}

export const useLeibnizStore = create<LeibnizState>((set, get) => ({
  uId: 'x2',
  vId: 'sin',
  n: 3,
  builtLevel: 3,
  animPhase: 'idle',
  phaseProgress: 1,
  isPlaying: false,
  showConcrete: false,
  viewTab: 'construct',
  activeTermK: null,
  showFactors: false,
  setField: (patch) => set(patch),
  startConstruction: () => {
    const { n } = get()
    set({
      viewTab: 'construct',
      activeTermK: null,
      builtLevel: 0,
      animPhase: 'split',
      phaseProgress: prefersReducedMotion() ? 1 : 0,
      isPlaying: true,
      n: Math.max(1, n),
    })
  },
  stepLevel: (delta) => {
    const { builtLevel, n } = get()
    const target = Math.max(0, Math.min(Math.min(n, 5), builtLevel + delta))
    set({
      isPlaying: false,
      activeTermK: null,
      builtLevel: target,
      animPhase: delta > 0 && target > 0 && !prefersReducedMotion() ? 'split' : 'idle',
      phaseProgress: delta > 0 && target > 0 && !prefersReducedMotion() ? 0 : 1,
    })
  },
}))

function symbolicDerivLatex(sym: 'u' | 'v', order: number): string {
  if (order === 0) return sym
  if (order === 1) return `${sym}'`
  if (order === 2) return `${sym}''`
  if (order === 3) return `${sym}'''`
  return `${sym}^{(${order})}`
}

function nodeKey(lvl: number, k: number): string {
  return `${lvl}-${k}`
}

/** Computes all ancestor nodes & edges contributing to leaf (targetLvl, targetK). */
function getAncestorTrace(targetLvl: number, targetK: number) {
  const nodes = new Set<string>()
  const edges = new Set<string>()
  const queue: Array<[number, number]> = [[targetLvl, targetK]]
  nodes.add(nodeKey(targetLvl, targetK))
  while (queue.length > 0) {
    const [lvl, k] = queue.pop()!
    if (lvl <= 0) continue
    // Parent came from differentiating u (k-1 -> k) or differentiating v (k -> k)
    if (k - 1 >= 0 && k - 1 <= lvl - 1) {
      edges.add(`${lvl - 1}-${k - 1}->${lvl}-${k}`)
      if (!nodes.has(nodeKey(lvl - 1, k - 1))) {
        nodes.add(nodeKey(lvl - 1, k - 1))
        queue.push([lvl - 1, k - 1])
      }
    }
    if (k >= 0 && k <= lvl - 1) {
      edges.add(`${lvl - 1}-${k}->${lvl}-${k}`)
      if (!nodes.has(nodeKey(lvl - 1, k))) {
        nodes.add(nodeKey(lvl - 1, k))
        queue.push([lvl - 1, k])
      }
    }
  }
  return { nodes, edges }
}

function buildLevelFormulaLatex(
  lvl: number,
  mix: ReturnType<typeof evalLeibnizMix>,
  showConcrete: boolean,
  activeTermK: number | null,
  highlightAllAlive = false,
): string {
  if (lvl === 0) {
    if (showConcrete) {
      return `\\textcolor{#58C4DD}{${mix.uLatex}}\\,\\textcolor{#F4D03F}{${mix.vLatex}}`
    }
    return `\\textcolor{#58C4DD}{u}\\,\\textcolor{#F4D03F}{v}`
  }
  const levelMix = evalLeibnizMix(mix.uId, mix.vId, lvl)
  // Order descending by k so left-to-right matches the tree leaves: u^(n)v + ... + uv^(n)
  const alive = levelMix.terms.filter((t) => t.alive).slice().reverse()
  const termsLatex = alive.map((t) => {
    const isFocused = highlightAllAlive || activeTermK === null || activeTermK === t.k
    const col = TERM_COLORS[t.k % TERM_COLORS.length]
    const coeff = t.binomNum > 1 ? `\\textcolor{#83C167}{${t.binomNum}}\\,` : ''
    const uPart = showConcrete
      ? `\\textcolor{#58C4DD}{${t.uDerivLatex}}`
      : `\\textcolor{#58C4DD}{${symbolicDerivLatex('u', t.k)}}`
    const vPart = showConcrete
      ? `\\textcolor{#F4D03F}{${t.vDerivLatex}}`
      : `\\textcolor{#F4D03F}{${symbolicDerivLatex('v', lvl - t.k)}}`
    const core = showConcrete ? `${coeff}${uPart}\\cdot ${vPart}` : `${coeff}${uPart}${vPart}`
    if (!isFocused) return `\\textcolor{#404040}{${t.binomNum > 1 ? t.binomNum : ''}${showConcrete ? `${t.uDerivLatex}\\cdot ${t.vDerivLatex}` : `${symbolicDerivLatex('u', t.k)}${symbolicDerivLatex('v', lvl - t.k)}`}}`
    return activeTermK === t.k ? `\\boxed{\\textcolor{${col}}{${core}}}` : core
  })
  return termsLatex.join(' + ')
}

const ConstructionTree: React.FC = () => {
  const language = useAppStore((s) => s.language)
  const {
    uId,
    vId,
    n,
    builtLevel,
    animPhase,
    phaseProgress,
    showConcrete,
    activeTermK,
    setField,
  } = useLeibnizStore()

  const maxTreeLevel = Math.min(n, 5)
  const activeLvl = Math.min(builtLevel, maxTreeLevel)
  const mix = useMemo(() => evalLeibnizMix(uId, vId, Math.max(1, maxTreeLevel)), [uId, vId, maxTreeLevel])
  const visibleRows = mix.pascalRows.slice(0, activeLvl + 1)

  const W = 760
  const padX = 74
  const rowH = maxTreeLevel >= 5 ? 64 : maxTreeLevel >= 4 ? 70 : 78
  const padY = 34
  const H = padY * 2 + Math.max(1, maxTreeLevel) * rowH
  const colGap = Math.min(138, (W - padX * 2) / Math.max(1, maxTreeLevel))

  // k = times u is differentiated.
  // Place k = lvl (u^{(lvl)} v) on LEFT and k = 0 (u v^{(lvl)}) on RIGHT
  // so ↙ (sky u') ALWAYS goes down-LEFT and ↘ (gold v') ALWAYS goes down-RIGHT.
  const pos = (lvl: number, k: number): [number, number] => [
    W / 2 + (lvl / 2 - k) * colGap,
    padY + lvl * rowH,
  ]

  const trace = useMemo(
    () => (activeTermK !== null ? getAncestorTrace(activeLvl, activeTermK) : null),
    [activeTermK, activeLvl],
  )

  // Determine active expanding edge progress
  const expandingLvl = animPhase === 'split' || animPhase === 'merge' ? activeLvl - 1 : -1

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      {/* Compact directional key */}
      <div className="px-3.5 py-1.5 border-b border-[#141414] bg-[#040404] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9a9a9a] shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[#58C4DD] font-semibold">↙</span>
            <KaTeXBlock math={'\\frac{d}{dx}\\,\\textcolor{#58C4DD}{u}'} throttleMs={0} />
            <span className="text-[#737373] hidden sm:inline">
              {language === 'vi' ? '(trái)' : '(left)'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[#F4D03F] font-semibold">↘</span>
            <KaTeXBlock math={'\\frac{d}{dx}\\,\\textcolor{#F4D03F}{v}'} throttleMs={0} />
            <span className="text-[#737373] hidden sm:inline">
              {language === 'vi' ? '(phải)' : '(right)'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#83C167]" />
            <span>{language === 'vi' ? 'Gộp nhánh → hệ số Pascal' : 'Merged paths → Pascal weight'}</span>
          </span>
        </div>
        <span className="font-mono-num text-[10px] text-[#737373]">
          {language === 'vi' ? `Cấp ${activeLvl} / ${maxTreeLevel}` : `Level ${activeLvl} / ${maxTreeLevel}`}
          {n > 5 ? ` · (tree shows 0–5 of ${n})` : ''}
        </span>
      </div>

      {/* Scrollable tree stage */}
      <div className="flex-1 overflow-auto px-3 py-4 flex items-center">
        <div
          className="relative mx-auto w-full shrink-0"
          style={{
            maxWidth: maxTreeLevel >= 4 ? 820 : 720,
            minWidth: maxTreeLevel >= 4 ? 640 : 440,
            aspectRatio: `${W} / ${H}`,
          }}
        >
          {/* SVG connecting edges + animated construction light dots */}
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <filter id="lb-glow-blue" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ghost guide slots for unbuilt levels up to maxTreeLevel */}
            {activeLvl < maxTreeLevel &&
              mix.pascalRows.slice(activeLvl + 1).map((row, offset) => {
                const lvl = activeLvl + 1 + offset
                return row.map((node) => {
                  const [x, y] = pos(lvl, node.k)
                  return (
                    <circle
                      key={`ghost-${lvl}-${node.k}`}
                      cx={x}
                      cy={y}
                      r={3}
                      fill="#1a1a1a"
                    />
                  )
                })
              })}

            {/* Edges between built levels */}
            {visibleRows.slice(0, -1).map((row, lvl) =>
              row.map((parent) => {
                const [x1, y1] = pos(lvl, parent.k)
                const [xU, yU] = pos(lvl + 1, parent.k + 1) // ↙ differentiate u (LEFT)
                const [xV, yV] = pos(lvl + 1, parent.k) // ↘ differentiate v (RIGHT)
                const uAlive = parent.alive && parent.k + 1 <= mix.degreeU
                const vAlive = parent.alive
                const isNew = lvl === expandingLvl && animPhase === 'split'
                const drawT = isNew ? Math.min(1, Math.max(0, phaseProgress)) : 1

                const edges = [
                  {
                    key: `${lvl}-${parent.k}->${lvl + 1}-${parent.k + 1}`,
                    x2: xU,
                    y2: yU,
                    color: '#58C4DD',
                    alive: uAlive,
                  },
                  {
                    key: `${lvl}-${parent.k}->${lvl + 1}-${parent.k}`,
                    x2: xV,
                    y2: yV,
                    color: '#F4D03F',
                    alive: vAlive,
                  },
                ]

                return edges.map((e) => {
                  const sy1 = y1 + 17
                  const sy2 = e.y2 - 17
                  const mx = x1 + (e.x2 - x1) * drawT
                  const my = sy1 + (sy2 - sy1) * drawT
                  const traced = trace ? trace.edges.has(e.key) : true
                  const opacity = !e.alive ? 0.22 : trace ? (traced ? 0.95 : 0.14) : 0.72
                  const strokeW = trace && traced && e.alive ? 2.4 : e.alive ? 1.6 : 1

                  return (
                    <g key={e.key}>
                      <line
                        x1={x1}
                        y1={sy1}
                        x2={mx}
                        y2={my}
                        stroke={e.alive ? e.color : '#333333'}
                        strokeWidth={strokeW}
                        strokeOpacity={opacity}
                        strokeDasharray={e.alive ? undefined : '3 3'}
                        strokeLinecap="round"
                      />
                      {isNew && drawT > 0.04 && drawT < 0.98 && e.alive && (
                        <circle
                          cx={mx}
                          cy={my}
                          r={4}
                          fill={e.color}
                          filter="url(#lb-glow-blue)"
                        />
                      )}
                    </g>
                  )
                })
              }),
            )}
          </svg>

          {/* Real KaTeX HTML node cards overlaid at exact % coordinates */}
          {visibleRows.map((row, lvl) => {
            // Position row label on left margin
            const rowTopPct = ((padY + lvl * rowH) / H) * 100
            return (
              <React.Fragment key={`row-${lvl}`}>
                <div
                  className="absolute left-1.5 -translate-y-1/2 text-[10.5px] text-[#737373] pointer-events-none select-none"
                  style={{ top: `${rowTopPct}%` }}
                >
                  <KaTeXBlock
                    math={
                      lvl === 0
                        ? 'f'
                        : lvl === 1
                          ? "f'"
                          : lvl === 2
                            ? "f''"
                            : lvl === 3
                              ? "f'''"
                              : `f^{(${lvl})}`
                    }
                    throttleMs={0}
                  />
                </div>

                {row.map((node) => {
                  const [x, y] = pos(lvl, node.k)
                  const leftPct = (x / W) * 100
                  const topPct = (y / H) * 100
                  const isLeaf = lvl === activeLvl
                  const isNewRow = lvl === activeLvl && (animPhase === 'split' || animPhase === 'merge')
                  const isMerging =
                    lvl === activeLvl &&
                    node.binom > 1 &&
                    node.alive &&
                    (animPhase === 'merge' || (animPhase === 'split' && phaseProgress > 0.82))
                  const isTraced = trace ? trace.nodes.has(nodeKey(lvl, node.k)) : true
                  const isSelected = isLeaf && activeTermK === node.k
                  const accent = TERM_COLORS[node.k % TERM_COLORS.length]

                  const showNode = !isNewRow || phaseProgress > 0.55 || animPhase === 'merge'
                  const coeffTex = node.binom > 1 ? `\\textcolor{#83C167}{${node.binom}}\\,` : ''
                  const levelEval = evalLeibnizMix(uId, vId, Math.max(1, lvl))
                  const termMatch = levelEval.terms.find((t) => t.k === node.k)
                  const concreteU = lvl === 0 ? mix.uLatex : (termMatch?.uDerivLatex ?? '0')
                  const concreteV = lvl === 0 ? mix.vLatex : (termMatch?.vDerivLatex ?? '0')

                  const nodeLatex = !node.alive
                    ? `\\textcolor{#fc6255}{${symbolicDerivLatex('u', node.k)} = 0}`
                    : showConcrete
                      ? `${coeffTex}\\textcolor{#58C4DD}{${concreteU}}\\cdot\\textcolor{#F4D03F}{${concreteV}}`
                      : `${coeffTex}\\textcolor{#58C4DD}{${symbolicDerivLatex('u', node.k)}}\\,\\textcolor{#F4D03F}{${symbolicDerivLatex('v', lvl - node.k)}}`

                  // Pascal addition micro-badge (e.g. "1 + 1 = 2")
                  const parentLeft = lvl > 0 && node.k > 0 ? mix.pascalRows[lvl - 1]?.[node.k - 1]?.binom ?? 0 : 0
                  const parentRight = lvl > 0 && node.k <= lvl - 1 ? mix.pascalRows[lvl - 1]?.[node.k]?.binom ?? 0 : 0
                  const showMergeBadge = node.alive && node.binom > 1 && parentLeft > 0 && parentRight > 0 && (isSelected || isMerging)

                  return (
                    <div
                      key={nodeKey(lvl, node.k)}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        opacity: showNode ? (trace ? (isTraced ? 1 : 0.22) : node.alive ? 1 : 0.42) : 0,
                        transition: 'opacity 220ms ease, transform 220ms ease',
                      }}
                    >
                      {showMergeBadge && (
                        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-[#83C1671f] border border-[#83C16766] text-[9.5px] font-mono-num text-[#83C167] anim-term-pop">
                          {`${parentLeft}+${parentRight}=${node.binom}`}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={!isLeaf || !node.alive}
                        onMouseEnter={() => isLeaf && node.alive && setField({ activeTermK: node.k })}
                        onMouseLeave={() => setField({ activeTermK: null })}
                        onClick={() =>
                          isLeaf &&
                          node.alive &&
                          setField({ activeTermK: activeTermK === node.k ? null : node.k })
                        }
                        className={`relative px-2 py-1 rounded-md border text-[11.5px] whitespace-nowrap transition-all ${
                          isLeaf && node.alive ? 'cursor-pointer' : 'cursor-default'
                        } ${isMerging ? 'anim-node-merge' : ''} ${
                          isNewRow && animPhase === 'merge' ? 'anim-term-pop' : ''
                        }`}
                        style={{
                          backgroundColor: isSelected
                            ? `${accent}24`
                            : node.alive
                              ? '#090909'
                              : '#080404',
                          borderColor: !node.alive
                            ? '#fc625555'
                            : isSelected
                              ? accent
                              : isMerging
                                ? '#83C167'
                                : isLeaf
                                  ? `${accent}88`
                                  : '#262626',
                          textDecoration: !node.alive ? 'line-through' : 'none',
                        }}
                      >
                        <KaTeXBlock math={nodeLatex} throttleMs={0} />
                      </button>
                    </div>
                  )
                })}
              </React.Fragment>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const LeibnizCanvas: React.FC = () => {
  const language = useAppStore((s) => s.language)
  const {
    uId,
    vId,
    n,
    builtLevel,
    animPhase,
    showConcrete,
    viewTab,
    activeTermK,
    showFactors,
    setField,
  } = useLeibnizStore()

  const maxTreeLevel = Math.min(n, 5)
  const activeLvl = viewTab === 'curves' ? n : Math.min(builtLevel, maxTreeLevel)
  const mix = useMemo(() => evalLeibnizMix(uId, vId, Math.max(1, n)), [uId, vId, n])
  const levelMix = useMemo(
    () => (activeLvl === 0 ? null : evalLeibnizMix(uId, vId, activeLvl)),
    [uId, vId, activeLvl],
  )
  const aliveTerms = levelMix ? levelMix.terms.filter((t) => t.alive) : []

  // Keep rAF ref to drive smooth split -> merge -> next level choreography
  const phaseStartRef = useRef<number>(0)
  useEffect(() => {
    if (animPhase === 'idle') return
    if (prefersReducedMotion()) {
      setField({ phaseProgress: 1, animPhase: 'idle' })
      return
    }
    const duration = animPhase === 'split' ? 780 : 620
    phaseStartRef.current = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - phaseStartRef.current) / duration)
      setField({ phaseProgress: p })
      if (p < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        const st = useLeibnizStore.getState()
        if (st.animPhase === 'split') {
          const curLvl = Math.min(st.builtLevel, Math.min(st.n, 5))
          const hasMerge = curLvl >= 2
          if (hasMerge) {
            setField({ animPhase: 'merge', phaseProgress: 0 })
          } else if (st.isPlaying && curLvl < Math.min(st.n, 5)) {
            window.setTimeout(() => {
              const s2 = useLeibnizStore.getState()
              if (s2.isPlaying) {
                setField({ builtLevel: curLvl + 1, animPhase: 'split', phaseProgress: 0 })
              }
            }, 420)
          } else {
            setField({ animPhase: 'idle', phaseProgress: 1, isPlaying: false })
          }
        } else if (st.animPhase === 'merge') {
          const curLvl = Math.min(st.builtLevel, Math.min(st.n, 5))
          if (st.isPlaying && curLvl < Math.min(st.n, 5)) {
            window.setTimeout(() => {
              const s2 = useLeibnizStore.getState()
              if (s2.isPlaying) {
                setField({ builtLevel: curLvl + 1, animPhase: 'split', phaseProgress: 0 })
              }
            }, 520)
          } else {
            setField({ animPhase: 'idle', phaseProgress: 1, isPlaying: false })
          }
        }
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [animPhase, builtLevel, setField])

  // Beat-by-beat live explanation caption
  const beatCaption = useMemo(() => {
    if (activeLvl === 0) {
      return language === 'vi'
        ? 'Bắt đầu với tích u · v. Bấm Phát hoặc Bước + để lấy đạo hàm từng lần một.'
        : 'Start with the product u · v. Press Play or Step + to differentiate one level at a time.'
    }
    if (activeLvl === 1) {
      return language === 'vi'
        ? 'Lần 1: đạo hàm tách u·v thành nhánh trái xanh (u′v) và nhánh phải vàng (uv′) — Quy tắc tích!'
        : 'Split 1: d/dx splits u · v into the blue left branch (u′v) and gold right branch (uv′) — the Product Rule.'
    }
    const deadCount = levelMix ? levelMix.terms.filter((t) => !t.alive).length : 0
    if (deadCount > 0) {
      return language === 'vi'
        ? `Cấp ${activeLvl}: hai nhánh giữa gộp lại tạo hệ số Pascal, còn ${deadCount} hạng tử có u⁽ᵏ⁾ = 0 biến mất vì k > deg(u).`
        : `Level ${activeLvl}: inner paths merge into Pascal weights, while ${deadCount} term${deadCount > 1 ? 's vanish' : ' vanishes'} because u⁽ᵏ⁾ = 0.`
    }
    return language === 'vi'
      ? `Cấp ${activeLvl}: mỗi hạng tử lại tách đôi; các nhánh gặp nhau tại cùng (k, n−k) cộng dồn tạo hệ số C(n,k).`
      : `Level ${activeLvl}: every term splits again; paths colliding at the same (k, n−k) add up to form the binomial coefficient.`
  }, [activeLvl, levelMix, language])

  const assembledLatex = useMemo(
    () =>
      `\\bigl(${
        showConcrete
          ? `\\textcolor{#58C4DD}{${mix.uLatex}}\\,\\textcolor{#F4D03F}{${mix.vLatex}}`
          : `\\textcolor{#58C4DD}{u}\\,\\textcolor{#F4D03F}{v}`
      }\\bigr)^{(${activeLvl})} = ${buildLevelFormulaLatex(activeLvl, mix, showConcrete, activeTermK)}`,
    [activeLvl, mix, showConcrete, activeTermK],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-black">
      {/* Top Animated Formula Assembly Header */}
      <div className="px-3.5 py-2.5 border-b border-[#1a1a1a] bg-gradient-to-b from-[#070707] to-black space-y-2 shrink-0">
        <div
          key={`eq-${activeLvl}-${showConcrete ? 'c' : 's'}-${uId}-${vId}`}
          className="text-center overflow-x-auto no-scrollbar anim-term-pop"
        >
          <KaTeXBlock math={assembledLatex} displayMode throttleMs={0} />
        </div>

        {/* Live Step Caption + View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11.5px] text-[#a3a3a3] leading-snug max-w-[66ch]">
            <MathText text={beatCaption} />
          </p>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center rounded border border-[#242424] bg-[#080808] p-0.5">
              {(
                [
                  ['construct', language === 'vi' ? 'Dựng công thức' : 'Formula Construction'],
                  ['curves', language === 'vi' ? 'Đồ thị hàm' : 'Function Graph'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setField({ viewTab: id })}
                  className="h-6 px-2.5 rounded-sm text-[11px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: viewTab === id ? '#1f1f1f' : 'transparent',
                    color: viewTab === id ? '#ffffff' : '#808080',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Stage: Clean Construction Tree OR Spacious Function Graph */}
      {viewTab === 'construct' ? (
        <ConstructionTree />
      ) : (
        <div className="flex-1 min-h-[300px]">
          <PlotCanvas2D
            key={`${uId}-${vId}-${n}`}
            initialScale={46}
            initialOffset={vId === 'ln1px' ? [1.2, 0] : [0, 0]}
            legendItems={[
              { label: `Total`, latex: `(uv)^{(${n})}`, style: 'solid' },
              ...(activeTermK !== null
                ? [{ label: `Selected term`, latex: `k=${activeTermK}`, style: 'sky' as const }]
                : []),
              ...(showFactors
                ? [
                    { label: 'u(x)', latex: 'u(x)', style: 'sky' as const },
                    { label: 'v(x)', latex: 'v(x)', style: 'amber' as const },
                  ]
                : []),
            ]}
            hudItems={[
              { label: 'Order', latex: 'n', value: String(n), accent: 'sky' },
              {
                label: 'Surviving terms',
                value: `${mix.terms.filter((t) => t.alive).length} / ${mix.terms.length}`,
                accent: 'emerald',
              },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)

              const plot = (
                fn: (x: number) => number,
                color: string,
                lineWidth: number,
                dashed = false,
                alpha = 1,
              ) => {
                ctx.save()
                ctx.strokeStyle = color
                ctx.lineWidth = lineWidth
                ctx.globalAlpha = alpha
                if (dashed) ctx.setLineDash([5, 4])
                ctx.beginPath()
                let on = false
                for (let i = 0; i <= 360; i++) {
                  const x = wxMin + (i / 360) * (wxMax - wxMin)
                  const y = fn(x)
                  if (!Number.isFinite(y) || Math.abs(y) > 80) {
                    on = false
                    continue
                  }
                  const [sx, sy] = toScreen(x, y)
                  if (!on) {
                    ctx.moveTo(sx, sy)
                    on = true
                  } else ctx.lineTo(sx, sy)
                }
                ctx.stroke()
                ctx.restore()
              }

              if (showFactors) {
                plot((x) => mix.evalU(0, x), '#58C4DD', 1.25, true, 0.45)
                plot((x) => mix.evalV(0, x), '#F4D03F', 1.25, true, 0.45)
              }

              // Keep curve view clean: only highlight individual term when hovered/selected
              if (activeTermK !== null) {
                const chosen = mix.terms.find((t) => t.k === activeTermK && t.alive)
                if (chosen) {
                  const col = TERM_COLORS[chosen.k % TERM_COLORS.length]
                  plot(chosen.evalTerm, col, 2.8, false, 1)
                }
              }

              plot(mix.evalDn, '#ffffff', 2.4, false, activeTermK === null ? 1 : 0.45)
            }}
          />
        </div>
      )}

      {/* Interactive Term Breakdown Cards (left-to-right matching tree leaves) */}
      <div className="px-3 py-2 border-t border-[#1a1a1a] bg-[#040404] flex flex-wrap items-center gap-1.5 overflow-x-auto shrink-0">
        {(levelMix ? levelMix.terms.slice().reverse() : [{ k: 0, binomNum: 1, uDerivLatex: mix.uLatex, vDerivLatex: mix.vLatex, termLatex: `${mix.uLatex}${mix.vLatex}`, alive: true }]).map((t) => {
          const col = t.alive ? TERM_COLORS[t.k % TERM_COLORS.length] : '#444444'
          const active = activeTermK === t.k
          const latexLabel = !t.alive
            ? `0`
            : showConcrete
              ? `${t.binomNum > 1 ? `${t.binomNum}\\cdot ` : ''}${t.uDerivLatex}\\cdot ${t.vDerivLatex}`
              : `${t.binomNum > 1 ? `${t.binomNum}\\,` : ''}${symbolicDerivLatex('u', t.k)}\\,${symbolicDerivLatex('v', activeLvl - t.k)}`

          return (
            <button
              key={t.k}
              type="button"
              disabled={!t.alive}
              onMouseEnter={() => t.alive && setField({ activeTermK: t.k })}
              onMouseLeave={() => setField({ activeTermK: null })}
              onClick={() => t.alive && setField({ activeTermK: active ? null : t.k })}
              className="px-2.5 py-1 rounded-md border text-[11.5px] flex items-center gap-1.5 cursor-pointer disabled:opacity-35 disabled:cursor-default transition-all"
              style={{
                borderColor: active ? col : t.alive ? '#242424' : '#181818',
                backgroundColor: active ? `${col}1E` : '#080808',
                color: t.alive ? '#e5e5e5' : '#666666',
              }}
            >
              <span className="font-mono-num text-[9.5px]" style={{ color: col }}>
                k={t.k}
              </span>
              <KaTeXBlock math={latexLabel} throttleMs={0} />
              {!t.alive && (
                <span className="text-[9.5px] text-[#fc6255]">
                  <KaTeXBlock math={`u^{(${t.k})}=0`} throttleMs={0} />
                </span>
              )}
            </button>
          )
        })}
        {aliveTerms.length > 0 && activeTermK === null && (
          <span className="text-[10.5px] text-[#666666] ml-auto hidden sm:inline">
            {language === 'vi' ? 'Rê chuột vào hạng tử để soi đường đi' : 'Hover a term to trace its paths'}
          </span>
        )}
      </div>
    </div>
  )
}

const LeibnizControls: React.FC = () => {
  const language = useAppStore((s) => s.language)
  const {
    uId,
    vId,
    n,
    builtLevel,
    isPlaying,
    showConcrete,
    showFactors,
    viewTab,
    setField,
    startConstruction,
    stepLevel,
  } = useLeibnizStore()

  const maxTreeLevel = Math.min(n, 5)

  return (
    <div className="space-y-3">
      {/* Primary Construction Playback Controls */}
      <div className="space-y-1.5 pb-2.5 border-b border-[#1a1a1a]">
        <button
          type="button"
          onClick={() => {
            if (isPlaying) setField({ isPlaying: false })
            else startConstruction()
          }}
          className="w-full h-8.5 px-3 rounded-md bg-white text-black text-[12px] font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer transition-opacity"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>
            {isPlaying
              ? language === 'vi' ? 'Tạm dừng' : 'Pause'
              : language === 'vi' ? 'Phát dựng công thức' : 'Play Construction'}
          </span>
        </button>

        <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
          <button
            type="button"
            disabled={builtLevel <= 0}
            onClick={() => stepLevel(-1)}
            className="h-7.5 px-2 rounded border border-[#262626] bg-[#080808] text-[11px] text-[#d4d4d4] hover:text-white hover:bg-[#141414] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{language === 'vi' ? 'Lùi' : 'Step'}</span>
          </button>
          <button
            type="button"
            disabled={builtLevel >= maxTreeLevel}
            onClick={() => stepLevel(1)}
            className="h-7.5 px-2 rounded border border-[#262626] bg-[#080808] text-[11px] text-[#d4d4d4] hover:text-white hover:bg-[#141414] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>{language === 'vi' ? 'Tiếp' : 'Step'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setField({ builtLevel: 0, animPhase: 'idle', phaseProgress: 1, isPlaying: false, activeTermK: null })
            }
            title={language === 'vi' ? 'Đặt lại về u·v' : 'Reset to u·v'}
            className="h-7.5 w-8 rounded border border-[#262626] bg-[#080808] text-[#a3a3a3] hover:text-white hover:bg-[#141414] flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Symbolic vs Concrete display toggle */}
      <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#1f1f1f] bg-[#060606]">
        <button
          type="button"
          onClick={() => setField({ showConcrete: false })}
          className="h-7 rounded-sm text-[11px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: !showConcrete ? '#1c1c1c' : 'transparent',
            color: !showConcrete ? '#ffffff' : '#808080',
          }}
        >
          <KaTeXBlock math={'u,\\, v'} throttleMs={0} />
        </button>
        <button
          type="button"
          onClick={() => setField({ showConcrete: true })}
          className="h-7 rounded-sm text-[11px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: showConcrete ? '#1c1c1c' : 'transparent',
            color: showConcrete ? '#ffffff' : '#808080',
          }}
        >
          {language === 'vi' ? 'Hàm cụ thể' : 'Substituted'}
        </button>
      </div>

      <ScrubbableNumberInput
        latexLabel={'\\text{Order } n'}
        value={n}
        onChange={(val) => {
          const nextN = Math.max(1, Math.min(10, Math.round(val)))
          setField({
            n: nextN,
            builtLevel: Math.min(nextN, 5),
            isPlaying: false,
            animPhase: 'idle',
            phaseProgress: 1,
            activeTermK: null,
          })
        }}
        step={1}
        min={1}
        max={10}
        precision={0}
      />

      <div className="space-y-1.5 pt-2 border-t border-[#1a1a1a]">
        <div className="text-[11px] text-[#58C4DD]">
          <KaTeXBlock math={'u(x)'} throttleMs={0} /> · {language === 'vi' ? 'đa thức' : 'polynomial'}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {U_OPTIONS.map((o) => (
            <VisualPresetButton
              key={o.id}
              compact
              active={uId === o.id}
              onClick={() => setField({ uId: o.id, activeTermK: null })}
              latex={o.latex}
              thumbnail={o.icon}
              accentColor="#58C4DD"
            />
          ))}
        </div>
      </div>

      <div className="space-y-1.5 pt-2 border-t border-[#1a1a1a]">
        <div className="text-[11px] text-[#F4D03F]">
          <KaTeXBlock math={'v(x)'} throttleMs={0} /> · {language === 'vi' ? 'chu kỳ / log' : 'cyclic / log'}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {V_OPTIONS.map((o) => (
            <VisualPresetButton
              key={o.id}
              compact
              active={vId === o.id}
              onClick={() => setField({ vId: o.id, activeTermK: null })}
              latex={o.latex}
              thumbnail={o.icon}
              accentColor="#F4D03F"
            />
          ))}
        </div>
      </div>

      {viewTab === 'curves' && (
        <label className="flex items-center gap-2 text-[11.5px] text-[#a3a3a3] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={showFactors}
            onChange={(e) => setField({ showFactors: e.target.checked })}
            className="accent-white"
          />
          <span>
            {language === 'vi' ? 'Hiện nét đứt ' : 'Overlay dashed '}
            <KaTeXBlock math={'u(x),\\, v(x)'} throttleMs={0} />
          </span>
        </label>
      )}
    </div>
  )
}

export const LeibnizHigherDerivativesModule: MathModuleContract = {
  id: 'leibniz-higher-derivatives',
  courseCode: 'MI1111E',
  title: "Leibniz's Rule & Higher-Order Derivatives",
  kind: 'visual',
  beginnerSummary:
    'Watch Leibniz’s formula construct itself level by level: each differentiation splits every term into a blue u-derivative (left) and a gold v-derivative (right). Paths landing on the same term add together to create Pascal’s binomial coefficients, while higher derivatives of polynomial u vanish to zero.',
  formulaAnatomy: {
    title: "Leibniz's General Product Rule",
    fullLatex:
      '(\\textcolor{#58C4DD}{u}\\textcolor{#F4D03F}{v})^{(n)} = \\sum_{k=0}^{n} \\textcolor{#83C167}{\\binom{n}{k}} \\textcolor{#58C4DD}{u^{(k)}} \\textcolor{#F4D03F}{v^{(n-k)}}',
    terms: [
      { id: 'lb-u', latex: 'u^{(k)}', color: 'blue', label: 'Polynomial u', meaning: 'Dies to 0 once k > deg(u).' },
      { id: 'lb-v', latex: 'v^{(n-k)}', color: 'yellow', label: 'Cyclic v', meaning: 'Differentiated the remaining n − k times.' },
      { id: 'lb-b', latex: '\\binom{n}{k}', color: 'green', label: 'Pascal Weight', meaning: 'Number of split-tree paths landing on (k, n−k).' },
    ],
  },
  workedDerivations: [
    {
      title: 'n = 1 (Product Rule)',
      latex: "(uv)' = u'v + uv'",
      explanation: 'One split: differentiate u (left branch) or differentiate v (right branch).',
    },
    {
      title: 'n = 2 (Path Collision)',
      latex: "(uv)'' = u''v + 2u'v' + uv''",
      explanation: 'Two different routes reach u′v′ (first u then v, or first v then u), creating the coefficient 2.',
    },
    {
      title: 'General Order n',
      latex: '(uv)^{(n)} = \\sum_{k=0}^{n} \\binom{n}{k} u^{(k)} v^{(n-k)}',
      explanation: 'The sum truncates cleanly at k = deg(u) whenever u is a polynomial.',
    },
  ],
  guidedSteps: [
    { id: 'lb-1', prompt: 'Press Play Construction with u(x) = x² and n = 3.', hint: 'Watch the middle term pulse green as paths add up (1 + 1 = 2, then 1 + 2 = 3), and watch u‴ = 0 cross out.' },
    { id: 'lb-2', prompt: 'Hover any term card at the bottom to highlight every path in the tree that builds it.', hint: 'Switch to Substituted to inspect concrete derivatives like 2·2x·cos x.' },
  ],
  glossary: [
    { term: "Leibniz's Rule", symbol: '(uv)^{(n)}', plainEnglish: 'Binomial expansion for the n-th derivative of a product.' },
  ],
  theoryLatex: [
    '(uv)^{(n)} = \\sum_{k=0}^{n} \\binom{n}{k} u^{(k)} v^{(n-k)}',
    '\\deg(u) = d \\implies \\text{at most } d+1 \\text{ nonzero terms}',
  ],
  hypotheses: [
    'Both u(x) and v(x) must be n-times differentiable on the interval.',
  ],
  CanvasComponent: LeibnizCanvas,
  ControlsComponent: LeibnizControls,
}
