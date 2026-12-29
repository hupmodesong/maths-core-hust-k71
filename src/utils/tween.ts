const activeRafByKey = new Map<string, number>()
let activeCount = 0

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function isTweenActive(): boolean {
  return activeCount > 0
}

export function cancelAllTweens(): void {
  if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    for (const rafId of activeRafByKey.values()) {
      window.cancelAnimationFrame(rafId)
    }
  }
  activeRafByKey.clear()
  activeCount = 0
}

function shouldRunSynchronously(durationMs: number): boolean {
  if (durationMs <= 0) return true
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    return true
  }
  if (prefersReducedMotion()) return true
  try {
    const meta = import.meta as ImportMeta & { env?: { MODE?: string } }
    if (meta.env?.MODE === 'test') return true
  } catch {
    // Ignore when import.meta.env is unavailable
  }
  return false
}

export function tweenValues<T extends Record<string, number>>(opts: {
  from: T
  to: T
  durationMs?: number
  key?: string
  onUpdate: (vals: T) => void
  onComplete?: () => void
}): () => void {
  const { from, to, durationMs = 380, key, onUpdate, onComplete } = opts

  if (key && activeRafByKey.has(key)) {
    const prevRaf = activeRafByKey.get(key)
    if (prevRaf !== undefined && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(prevRaf)
    }
    activeRafByKey.delete(key)
    activeCount = Math.max(0, activeCount - 1)
  }

  const keys = Object.keys(to) as Array<keyof T>
  if (keys.length === 0 || shouldRunSynchronously(durationMs)) {
    onUpdate({ ...to })
    onComplete?.()
    return () => {}
  }

  let cancelled = false
  let rafId = 0
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const tweenKey = key ?? `__tween_${start}_${Math.random().toString(36).slice(2)}`

  activeCount += 1

  const finish = () => {
    if (activeRafByKey.get(tweenKey) === rafId) {
      activeRafByKey.delete(tweenKey)
      activeCount = Math.max(0, activeCount - 1)
    }
  }

  const tick = (now: number) => {
    if (cancelled) {
      finish()
      return
    }
    const elapsed = Math.max(0, now - start)
    const rawT = Math.min(1, elapsed / durationMs)
    const eased = easeInOutCubic(rawT)
    const next = {} as T
    for (const k of keys) {
      const a = Number.isFinite(from[k]) ? from[k] : to[k]
      const b = to[k]
      next[k] = (a + (b - a) * eased) as T[keyof T]
    }
    onUpdate(next)

    if (rawT < 1) {
      rafId = window.requestAnimationFrame(tick)
      activeRafByKey.set(tweenKey, rafId)
    } else {
      onUpdate({ ...to })
      finish()
      onComplete?.()
    }
  }

  rafId = window.requestAnimationFrame(tick)
  activeRafByKey.set(tweenKey, rafId)

  return () => {
    if (cancelled) return
    cancelled = true
    if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId)
    }
    finish()
  }
}

export function tweenStoreFields<S extends object>(
  store: { getState: () => S; setState: (partial: Partial<S>) => void },
  target: Partial<S>,
  opts?: { durationMs?: number; key?: string; onComplete?: () => void },
): () => void {
  const current = store.getState() as Record<string, unknown>
  const immediatePatch: Record<string, unknown> = {}
  const fromNums: Record<string, number> = {}
  const toNums: Record<string, number> = {}

  for (const [k, v] of Object.entries(target as Record<string, unknown>)) {
    const cur = current[k]
    if (typeof v === 'number' && Number.isFinite(v) && typeof cur === 'number' && Number.isFinite(cur)) {
      if (cur !== v) {
        fromNums[k] = cur
        toNums[k] = v
      }
    } else {
      immediatePatch[k] = v
    }
  }

  if (Object.keys(immediatePatch).length > 0) {
    store.setState(immediatePatch as Partial<S>)
  }

  if (Object.keys(toNums).length === 0) {
    opts?.onComplete?.()
    return () => {}
  }

  return tweenValues({
    from: fromNums,
    to: toNums,
    durationMs: opts?.durationMs,
    key: opts?.key,
    onUpdate: (vals) => {
      store.setState(vals as Partial<S>)
    },
    onComplete: opts?.onComplete,
  })
}
