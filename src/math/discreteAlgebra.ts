export interface GraphEdge {
  u: number
  v: number
  w: number
}

export interface TraversalTrace {
  visitedOrder: number[]
  parent: Record<number, number | null>
  distances: Record<number, number>
  treeEdges: [number, number][]
}

export function runBfs(
  numNodes: number,
  edges: GraphEdge[],
  start = 0,
): TraversalTrace {
  const adj: number[][] = Array.from({ length: numNodes }, () => [])
  for (const e of edges) {
    adj[e.u].push(e.v)
    adj[e.v].push(e.u)
  }
  const visited = new Set<number>([start])
  const queue: number[] = [start]
  const visitedOrder: number[] = []
  const parent: Record<number, number | null> = { [start]: null }
  const distances: Record<number, number> = { [start]: 0 }
  const treeEdges: [number, number][] = []

  while (queue.length > 0) {
    const u = queue.shift()!
    visitedOrder.push(u)
    for (const v of adj[u].sort((a, b) => a - b)) {
      if (!visited.has(v)) {
        visited.add(v)
        parent[v] = u
        distances[v] = distances[u] + 1
        treeEdges.push([u, v])
        queue.push(v)
      }
    }
  }
  return { visitedOrder, parent, distances, treeEdges }
}

export function runDfs(
  numNodes: number,
  edges: GraphEdge[],
  start = 0,
): TraversalTrace {
  const adj: number[][] = Array.from({ length: numNodes }, () => [])
  for (const e of edges) {
    adj[e.u].push(e.v)
    adj[e.v].push(e.u)
  }
  const visited = new Set<number>()
  const visitedOrder: number[] = []
  const parent: Record<number, number | null> = { [start]: null }
  const distances: Record<number, number> = { [start]: 0 }
  const treeEdges: [number, number][] = []

  const dfs = (u: number, p: number | null, depth: number) => {
    visited.add(u)
    visitedOrder.push(u)
    if (p !== null) {
      parent[u] = p
      distances[u] = depth
      treeEdges.push([p, u])
    }
    for (const v of adj[u].sort((a, b) => a - b)) {
      if (!visited.has(v)) dfs(v, u, depth + 1)
    }
  }
  dfs(start, null, 0)
  return { visitedOrder, parent, distances, treeEdges }
}

export function runDijkstra(
  numNodes: number,
  edges: GraphEdge[],
  start = 0,
): TraversalTrace {
  const adj: { to: number; w: number }[][] = Array.from(
    { length: numNodes },
    () => [],
  )
  for (const e of edges) {
    adj[e.u].push({ to: e.v, w: e.w })
    adj[e.v].push({ to: e.u, w: e.w })
  }
  const dist: Record<number, number> = {}
  const parent: Record<number, number | null> = {}
  for (let i = 0; i < numNodes; i++) {
    dist[i] = Infinity
    parent[i] = null
  }
  dist[start] = 0
  const used = new Set<number>()
  const visitedOrder: number[] = []

  for (let step = 0; step < numNodes; step++) {
    let u = -1
    for (let i = 0; i < numNodes; i++) {
      if (!used.has(i) && (u === -1 || dist[i] < dist[u])) u = i
    }
    if (u === -1 || !Number.isFinite(dist[u])) break
    used.add(u)
    visitedOrder.push(u)
    for (const edge of adj[u]) {
      const cand = dist[u] + edge.w
      if (cand < dist[edge.to]) {
        dist[edge.to] = cand
        parent[edge.to] = u
      }
    }
  }
  const treeEdges: [number, number][] = []
  for (let i = 0; i < numNodes; i++) {
    if (parent[i] !== null) treeEdges.push([parent[i]!, i])
  }
  return { visitedOrder, parent, distances: dist, treeEdges }
}

export function runPrimMst(
  numNodes: number,
  edges: GraphEdge[],
  start = 0,
): TraversalTrace & { totalWeight: number } {
  const adj: { to: number; w: number }[][] = Array.from(
    { length: numNodes },
    () => [],
  )
  for (const e of edges) {
    adj[e.u].push({ to: e.v, w: e.w })
    adj[e.v].push({ to: e.u, w: e.w })
  }
  const inMst = new Set<number>([start])
  const visitedOrder: number[] = [start]
  const treeEdges: [number, number][] = []
  const parent: Record<number, number | null> = { [start]: null }
  const distances: Record<number, number> = { [start]: 0 }
  let totalWeight = 0

  while (inMst.size < numNodes) {
    let bestU = -1
    let bestV = -1
    let bestW = Infinity
    for (const u of inMst) {
      for (const e of adj[u]) {
        if (!inMst.has(e.to) && e.w < bestW) {
          bestW = e.w
          bestU = u
          bestV = e.to
        }
      }
    }
    if (bestV === -1) break
    inMst.add(bestV)
    visitedOrder.push(bestV)
    treeEdges.push([bestU, bestV])
    parent[bestV] = bestU
    distances[bestV] = bestW
    totalWeight += bestW
  }
  return { visitedOrder, parent, distances, treeEdges, totalWeight }
}

/** Cyclic Z_n and Dihedral D_n group multiplication tables. */
export interface GroupElement {
  id: number
  label: string
  rot: number
  flip: boolean
}

export function buildGroup(
  kind: 'Z' | 'D',
  n: number,
): {
  elements: GroupElement[]
  table: number[][]
  isAbelian: boolean
} {
  const elements: GroupElement[] = []
  for (let r = 0; r < n; r++) {
    elements.push({ id: r, label: r === 0 ? 'e' : `r^${r}`, rot: r, flip: false })
  }
  if (kind === 'D') {
    for (let r = 0; r < n; r++) {
      elements.push({
        id: n + r,
        label: r === 0 ? 's' : `r^${r}s`,
        rot: r,
        flip: true,
      })
    }
  }
  const m = elements.length
  const findId = (rot: number, flip: boolean) => {
    const cleanR = ((rot % n) + n) % n
    return elements.findIndex((el) => el.rot === cleanR && el.flip === flip)
  }

  // (r^a s^b)(r^c s^d): if b=0 -> r^{a+c} s^d; if b=1 -> r^{a-c} s^{1-d}
  const table: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (__, j) => {
      const a = elements[i]
      const b = elements[j]
      if (!a.flip) {
        return findId(a.rot + b.rot, b.flip)
      }
      return findId(a.rot - b.rot, !b.flip)
    }),
  )

  let isAbelian = true
  for (let i = 0; i < m && isAbelian; i++) {
    for (let j = i + 1; j < m; j++) {
      if (table[i][j] !== table[j][i]) {
        isAbelian = false
        break
      }
    }
  }

  return { elements, table, isAbelian }
}

export interface RootStep {
  iter: number
  x: number
  fx: number
}

export function findRootTrace(
  f: (x: number) => number,
  df: (x: number) => number,
  method: 'bisection' | 'newton' | 'secant',
  a: number,
  b: number,
  x0: number,
  maxIter = 14,
): RootStep[] {
  const steps: RootStep[] = []
  if (method === 'bisection') {
    let lo = a
    let hi = b
    let flo = f(lo)
    for (let i = 0; i < maxIter; i++) {
      const mid = 0.5 * (lo + hi)
      const fmid = f(mid)
      steps.push({ iter: i, x: mid, fx: fmid })
      if (Math.abs(fmid) < 1e-8 || Math.abs(hi - lo) < 1e-8) break
      if (flo * fmid <= 0) {
        hi = mid
      } else {
        lo = mid
        flo = fmid
      }
    }
  } else if (method === 'newton') {
    let x = x0
    for (let i = 0; i < maxIter; i++) {
      const fx = f(x)
      steps.push({ iter: i, x, fx })
      if (!Number.isFinite(fx) || Math.abs(fx) < 1e-8) break
      const d = df(x)
      if (Math.abs(d) < 1e-9) break
      x = Math.max(-50, Math.min(50, x - fx / d))
    }
  } else {
    let xPrev = a
    let xCurr = x0
    for (let i = 0; i < maxIter; i++) {
      const fCurr = f(xCurr)
      const fPrev = f(xPrev)
      steps.push({ iter: i, x: xCurr, fx: fCurr })
      if (!Number.isFinite(fCurr) || Math.abs(fCurr) < 1e-8) break
      const denom = fCurr - fPrev
      if (Math.abs(denom) < 1e-9) break
      const next = xCurr - (fCurr * (xCurr - xPrev)) / denom
      xPrev = xCurr
      xCurr = Math.max(-50, Math.min(50, next))
    }
  }
  return steps
}

export function evalLagrangePoly(
  nodesX: number[],
  nodesY: number[],
  x: number,
): number {
  let sum = 0
  for (let i = 0; i < nodesX.length; i++) {
    let li = 1
    for (let j = 0; j < nodesX.length; j++) {
      if (i === j) continue
      li *= (x - nodesX[j]) / (nodesX[i] - nodesX[j])
    }
    sum += nodesY[i] * li
  }
  return sum
}
