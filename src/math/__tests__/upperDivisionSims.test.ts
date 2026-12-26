import { describe, expect, it } from 'vitest'
import { UPPER_DIVISION_CHAPTER_MODULES } from '../../data/upperDivisionChapters'
import {
  getDefaultSimParams,
  getUpperDivSimConfig,
} from '../../modules/courses/upperDivisionSimEngine'

describe('Upper-division interactive simulation engine', () => {
  it('provides a valid interactive simulation for all 26 upper-division chapters', () => {
    expect(UPPER_DIVISION_CHAPTER_MODULES).toHaveLength(26)

    for (const ch of UPPER_DIVISION_CHAPTER_MODULES) {
      const cfg = getUpperDivSimConfig(ch.id)
      expect(cfg, `Missing interactive simulation for ${ch.id}`).toBeDefined()
      if (!cfg) continue

      const defaults = getDefaultSimParams(cfg)
      const out = cfg.compute(defaults)
      expect(out.metrics.length).toBeGreaterThanOrEqual(2)
      expect(out.caption.length).toBeGreaterThan(20)

      if (out.visual.kind === 'plot') {
        expect(out.visual.series.length).toBeGreaterThanOrEqual(1)
        for (const s of out.visual.series) {
          for (const [x, y] of s.points) {
            expect(Number.isFinite(x), `Non-finite x in ${ch.id}/${s.label}`).toBe(true)
            expect(Number.isFinite(y), `Non-finite y in ${ch.id}/${s.label}`).toBe(true)
          }
        }
      } else if (out.visual.kind === 'bars') {
        expect(out.visual.items.length).toBeGreaterThanOrEqual(2)
        for (const item of out.visual.items) {
          expect(Number.isFinite(item.value), `Non-finite bar value in ${ch.id}`).toBe(true)
        }
      } else if (out.visual.kind === 'matrix') {
        expect(out.visual.cells.length).toBe(out.visual.size * out.visual.size)
      } else if (out.visual.kind === 'scatter') {
        expect(out.visual.points.length).toBeGreaterThan(10)
      }
    }
  })
})
