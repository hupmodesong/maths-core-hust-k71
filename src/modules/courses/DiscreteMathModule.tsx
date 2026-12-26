import React, { useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import {
  runBfs,
  runDfs,
  runDijkstra,
  runPrimMst,
  type GraphEdge,
} from '../../math/discreteAlgebra'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'

interface DiscreteState {
  algo: 'bfs' | 'dfs' | 'dijkstra' | 'mst'
  nodes: [number, number][]
  edges: GraphEdge[]
  startNode: number
  step: number
}

const DEFAULT_NODES: [number, number][] = [
  [-2.6, 0.2],
  [-1.1, 1.8],
  [-1.0, -1.5],
  [0.6, 1.5],
  [0.7, -1.2],
  [2.5, 0.2],
]

const GRAPHS: Record<'connected' | 'tricky-shortcut' | 'disconnected', GraphEdge[]> = {
  connected: [
    { u: 0, v: 1, w: 2 },
    { u: 0, v: 2, w: 4 },
    { u: 1, v: 2, w: 1 },
    { u: 1, v: 3, w: 5 },
    { u: 2, v: 4, w: 3 },
    { u: 3, v: 4, w: 2 },
    { u: 3, v: 5, w: 3 },
    { u: 4, v: 5, w: 4 },
  ],
  'tricky-shortcut': [
    { u: 0, v: 1, w: 1 },
    { u: 1, v: 3, w: 1 },
    { u: 3, v: 5, w: 1 },
    { u: 0, v: 5, w: 9 },
    { u: 0, v: 2, w: 2 },
    { u: 2, v: 4, w: 2 },
    { u: 4, v: 5, w: 2 },
  ],
  disconnected: [
    { u: 0, v: 1, w: 2 },
    { u: 1, v: 2, w: 3 },
    { u: 0, v: 2, w: 1 },
    { u: 3, v: 4, w: 2 },
    { u: 4, v: 5, w: 4 },
  ],
}

const PRESETS: MathPreset<DiscreteState>[] = [
  {
    id: 'dm-bfs',
    label: 'BFS Layer-by-Layer Explorer',
    tier: 'starter',
    description: 'Explores unweighted neighbors ring by ring from the start node.',
    state: { algo: 'bfs', nodes: DEFAULT_NODES, edges: GRAPHS.connected, startNode: 0, step: 6 },
  },
  {
    id: 'dm-dijkstra',
    label: 'Dijkstra: Many Cheap Edges Beat Direct Edge',
    tier: 'standard',
    description: 'Click canvas to add nodes, or add weighted edges below to test your own graph!',
    state: { algo: 'dijkstra', nodes: DEFAULT_NODES, edges: GRAPHS['tricky-shortcut'], startNode: 0, step: 6 },
  },
  {
    id: 'dm-disconnected',
    label: 'Disconnected Graph (Unreachable Components)',
    tier: 'edge',
    description: 'Nodes {3,4,5} are unreachable from 0: distances stay ∞ and MST cannot span all vertices.',
    state: { algo: 'mst', nodes: DEFAULT_NODES, edges: GRAPHS.disconnected, startNode: 0, step: 6 },
  },
]

const useDmStore = create<
  DiscreteState & {
    activePresetId: string
    setAlgo: (a: DiscreteState['algo']) => void
    setStartNode: (n: number) => void
    setStep: (s: number) => void
    addNodeAt: (wx: number, wy: number) => void
    addEdge: (u: number, v: number, w: number) => void
    clearCustom: () => void
    applyPreset: (p: MathPreset<DiscreteState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setAlgo: (algo) => set({ algo, activePresetId: '' }),
  setStartNode: (startNode) => set({ startNode, activePresetId: '' }),
  setStep: (step) => set({ step }),
  addNodeAt: (wx, wy) =>
    set((s) => {
      if (s.nodes.length >= 12) return s
      const newIdx = s.nodes.length
      // Connect to nearest existing node with rounded Euclidean weight
      let nearest = 0
      let bestD = Infinity
      s.nodes.forEach((pt, idx) => {
        const d = Math.hypot(pt[0] - wx, pt[1] - wy)
        if (d < bestD) {
          bestD = d
          nearest = idx
        }
      })
      const w = Math.max(1, Math.round(bestD))
      return {
        nodes: [...s.nodes, [wx, wy]],
        edges: s.nodes.length > 0 ? [...s.edges, { u: nearest, v: newIdx, w }] : s.edges,
        step: newIdx + 1,
        activePresetId: '',
      }
    }),
  addEdge: (u, v, w) =>
    set((s) => {
      if (u === v || u < 0 || v < 0 || u >= s.nodes.length || v >= s.nodes.length) return s
      const filtered = s.edges.filter((e) => !((e.u === u && e.v === v) || (e.u === v && e.v === u)))
      return { edges: [...filtered, { u, v, w: Math.max(1, w) }], activePresetId: '' }
    }),
  clearCustom: () =>
    set({
      nodes: [[-1.5, 0], [1.5, 0]],
      edges: [{ u: 0, v: 1, w: 3 }],
      startNode: 0,
      step: 2,
      activePresetId: '',
    }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const DiscreteCanvas: React.FC = () => {
  const { algo, nodes, edges, startNode, step, addNodeAt } = useDmStore()
  const safeStart = Math.min(startNode, Math.max(0, nodes.length - 1))

  const trace = useMemo(() => {
    if (algo === 'bfs') return runBfs(nodes.length, edges, safeStart)
    if (algo === 'dfs') return runDfs(nodes.length, edges, safeStart)
    if (algo === 'dijkstra') return runDijkstra(nodes.length, edges, safeStart)
    return runPrimMst(nodes.length, edges, safeStart)
  }, [algo, nodes.length, edges, safeStart])

  const visitedSlice = trace.visitedOrder.slice(0, step)
  const visitedSet = new Set(visitedSlice)

  return (
    <PlotCanvas2D
      showGrid={false}
      initialScale={82}
      onWorldClick={(wx, wy) => addNodeAt(Number(wx.toFixed(2)), Number(wy.toFixed(2)))}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            algo === 'dijkstra'
              ? `d[v] = \\min\\!(d[v],\\; d[u] + w(u,v))`
              : algo === 'mst'
                ? `|E_{\\text{MST}}| = |V| - 1,\\; \\min\\sum w(e)`
                : `\\text{Traversal order: } ${algo === 'bfs' ? 'BFS' : 'DFS'}`
          }
          explanation="Solid blue edges form the active shortest-path or spanning tree; amber nodes show visited vertices."
        />
      }
      hudItems={[
        { label: 'Algorithm', value: algo === 'bfs' ? 'BFS' : algo === 'dfs' ? 'DFS' : algo === 'dijkstra' ? 'Dijkstra' : 'MST', accent: 'sky' },
        { label: 'Order', value: visitedSlice.join(' → ') || '—', accent: 'amber' },
        { label: 'Reached', value: `${visitedSlice.length} / ${nodes.length}`, accent: visitedSlice.length === nodes.length ? 'emerald' : 'rose' },
      ]}
      legendItems={[
        { label: 'Tree / Shortest Path (click canvas to add node)', style: 'sky' },
        { label: 'Visited Vertex', style: 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        const isTreeEdge = (u: number, v: number) =>
          trace.treeEdges.some(
            ([a, b]) =>
              ((a === u && b === v) || (a === v && b === u)) &&
              visitedSet.has(u) &&
              visitedSet.has(v),
          )

        edges.forEach((e) => {
          if (!nodes[e.u] || !nodes[e.v]) return
          const [x1, y1] = toScreen(nodes[e.u][0], nodes[e.u][1])
          const [x2, y2] = toScreen(nodes[e.v][0], nodes[e.v][1])
          const active = isTreeEdge(e.u, e.v)

          ctx.save()
          ctx.strokeStyle = active ? theme.sky : theme.axis
          ctx.lineWidth = active ? 3 : 1.3
          if (!active) ctx.setLineDash([4, 4])
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
          ctx.restore()

          const mx = (x1 + x2) / 2
          const my = (y1 + y2) / 2
          ctx.fillStyle = theme.bg
          ctx.fillRect(mx - 8, my - 8, 16, 16)
          ctx.fillStyle = active ? theme.sky : theme.secondary
          ctx.font = '11px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(String(e.w), mx, my)
        })

        nodes.forEach((pt, idx) => {
          const [sx, sy] = toScreen(pt[0], pt[1])
          const vis = visitedSet.has(idx)
          ctx.fillStyle = vis ? theme.amber : theme.bg
          ctx.strokeStyle = idx === safeStart ? theme.emerald : vis ? theme.amber : theme.fg
          ctx.lineWidth = idx === safeStart ? 3 : 2
          ctx.beginPath()
          ctx.arc(sx, sy, 18, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = vis ? theme.bg : theme.fg
          ctx.font = 'bold 12px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(String(idx), sx, sy)

          const d = trace.distances[idx]
          ctx.fillStyle = theme.secondary
          ctx.font = '10px "JetBrains Mono", monospace'
          ctx.fillText(
            d === undefined || !Number.isFinite(d) ? 'd=∞' : `d=${d}`,
            sx,
            sy + 28,
          )
        })
      }}
    />
  )
}

const DiscreteControls: React.FC = () => {
  const st = useDmStore()
  const [eu, setEu] = useState(0)
  const [ev, setEv] = useState(1)
  const [ew, setEw] = useState(2)

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-4 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {(['bfs', 'dfs', 'dijkstra', 'mst'] as const).map((a) => (
          <button
            key={a}
            onClick={() => st.setAlgo(a)}
            className="py-1 rounded font-mono-num text-[10px] cursor-pointer"
            style={
              st.algo === a
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {a === 'bfs' ? 'BFS' : a === 'dfs' ? 'DFS' : a === 'dijkstra' ? 'Dijkstra' : 'MST'}
          </button>
        ))}
      </div>

      {/* Custom Edge & Start Node Editor */}
      <div className="rounded border p-2 space-y-1.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] text-[#737373]">
            Graph editor
          </span>
          <button
            onClick={st.clearCustom}
            className="font-mono-num text-[9px] px-1.5 py-0.5 rounded border cursor-pointer"
            style={{ borderColor: 'var(--border-grid)', color: 'var(--fg-secondary)' }}
          >
            Minimal 2-Node
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 items-center font-mono-num text-[10px]">
          <input
            type="number"
            min={0}
            max={st.nodes.length - 1}
            value={eu}
            onChange={(e) => setEu(Number(e.target.value))}
            placeholder="u"
            className="px-1.5 py-1 rounded border text-center"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
          />
          <input
            type="number"
            min={0}
            max={st.nodes.length - 1}
            value={ev}
            onChange={(e) => setEv(Number(e.target.value))}
            placeholder="v"
            className="px-1.5 py-1 rounded border text-center"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
          />
          <input
            type="number"
            min={1}
            max={99}
            value={ew}
            onChange={(e) => setEw(Number(e.target.value))}
            placeholder="w"
            className="px-1.5 py-1 rounded border text-center"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
          />
          <button
            onClick={() => st.addEdge(eu, ev, ew)}
            className="py-1 rounded font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--hl-amber)', color: 'var(--hl-on-accent)' }}
          >
            +Edge
          </button>
        </div>
      </div>

      <ParameterPanel
        sliders={[
          { id: 'dm-start', label: 'Start Node', value: st.startNode, min: 0, max: Math.max(0, st.nodes.length - 1), step: 1, precision: 0, accent: 'emerald', onChange: st.setStartNode },
          { id: 'dm-step', label: 'Traversal Step', value: st.step, min: 1, max: Math.max(1, st.nodes.length), step: 1, precision: 0, accent: 'sky', onChange: st.setStep },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const DiscreteMathModule: MathModuleContract = {
  id: 'discrete-graphs',
  courseCode: 'MI3010E',
  title: 'Graph Algorithms: BFS, DFS, Dijkstra & MST',
  subtitleVi: 'Lý thuyết đồ thị & Thuật toán tìm đường',
  beginnerSummary:
    'Graph traversal and optimization algorithms turn relational networks into structured trees: BFS finds unweighted shortest hops, Dijkstra resolves non-negative weighted paths, and Prim constructs minimum spanning trees.',
  guidedSteps: [
    {
      id: 'dm-s1',
      prompt: 'Load "Dijkstra" and slide Traversal Step from 1 to 6, or click the canvas to add your own node.',
      hint: 'Notice Dijkstra skips the expensive direct edge (weight 9) and discovers 0→1→3→5 of total weight 3.',
    },
  ],
  glossary: [
    { term: 'Dijkstra’s Algorithm', plainEnglish: 'Greedy shortest-path finder assuming all edge weights are non-negative (w >= 0).' },
    { term: 'Minimum Spanning Tree (MST)', plainEnglish: 'Cheapest cycle-free subset of edges connecting every node.' },
  ],
  theoryLatex: ['d[v] = \\min(d[v],\\; d[u] + w(u,v)), \\qquad |E_{\\text{tree}}| = |V| - 1 \\text{ (if connected)}'],
  hypotheses: ['Dijkstra requires non-negative edge weights w >= 0; negative edges break the greedy permanence assumption.'],
  CanvasComponent: DiscreteCanvas,
  ControlsComponent: DiscreteControls,
}
