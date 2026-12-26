import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { ALL_MODULES, getModulesForCourse, getModuleById } from '../../modules/registry'
import { getLiveExpressionConfig } from '../../modules/liveExpressionBridge'
import { UPPER_DIVISION_CHAPTER_MODULES } from '../../data/upperDivisionChapters'

describe('HUST K71 expanded university syllabus coverage', () => {
  it('covers all 19 courses with deep Year 1-2 courses and multi-chapter upper-division courses', () => {
    expect(HUST_K71_COURSES).toHaveLength(19)
    expect(ALL_MODULES.length).toBeGreaterThanOrEqual(70)

    const ids = ALL_MODULES.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)

    // Deep Year 1-2 core requirements
    expect(getModulesForCourse('MI1111E').length).toBeGreaterThanOrEqual(10)
    expect(getModulesForCourse('MI1141E').length).toBeGreaterThanOrEqual(10)
    expect(getModulesForCourse('MI1121E').length).toBeGreaterThanOrEqual(6)
    expect(getModulesForCourse('MI1131E').length).toBeGreaterThanOrEqual(5)
    expect(getModulesForCourse('MI3030E').length).toBeGreaterThanOrEqual(4)
    expect(getModulesForCourse('MI3010E').length).toBeGreaterThanOrEqual(4)

    for (const course of HUST_K71_COURSES) {
      const mods = getModulesForCourse(course.code)
      expect(mods.length, `Course ${course.code} must have >= 3 modules`).toBeGreaterThanOrEqual(3)
      for (const m of mods) {
        expect(m.beginnerSummary.trim().length).toBeGreaterThan(20)
        expect(m.guidedSteps.length).toBeGreaterThanOrEqual(1)
        expect(m.glossary.length).toBeGreaterThanOrEqual(1)
        expect(m.theoryLatex.length).toBeGreaterThanOrEqual(1)
        expect(m.hypotheses.length).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('validates all KaTeX formulas in theoryLatex, formulaAnatomy, and workedDerivations', () => {
    for (const m of ALL_MODULES) {
      for (const tex of m.theoryLatex) {
        expect(() =>
          katex.renderToString(tex, { displayMode: true, throwOnError: true, strict: false }),
        ).not.toThrow()
      }

      const anatomy = m.formulaAnatomy ?? getFormulaAnatomyForModule(m.id)
      if (anatomy) {
        expect(() =>
          katex.renderToString(anatomy.fullLatex, {
            displayMode: true,
            throwOnError: true,
            strict: false,
          }),
        ).not.toThrow()
        for (const term of anatomy.terms) {
          expect(() =>
            katex.renderToString(term.latex, { throwOnError: true, strict: false }),
          ).not.toThrow()
        }
      }

      if (m.workedDerivations) {
        for (const step of m.workedDerivations) {
          expect(() =>
            katex.renderToString(step.latex, {
              displayMode: true,
              throwOnError: true,
              strict: false,
            }),
          ).not.toThrow()
        }
      }
    }
  })

  it('ensures every upper-division chapter links to an existing visualizer module', () => {
    expect(UPPER_DIVISION_CHAPTER_MODULES.length).toBe(26)
    for (const ch of UPPER_DIVISION_CHAPTER_MODULES) {
      expect(getModuleById(ch.id)).toBeDefined()
    }
  })

  it('provides live expression bridge configs for all 6 function-driven modules', () => {
    const expectedIds = [
      'limits-epsilon-delta',
      'derivative-geometry',
      'fundamental-theorem',
      'calculus-studio',
      'gradient-descent',
      'numerical-analysis',
    ]

    for (const id of expectedIds) {
      const cfg = getLiveExpressionConfig(id)
      expect(cfg, `Missing live expression config for ${id}`).toBeDefined()
      if (!cfg) continue
      expect(cfg.suggestions.length).toBeGreaterThanOrEqual(2)
      const res = cfg.applyExpr(cfg.suggestions[0].expr)
      expect(res.ok, `applyExpr failed for ${id}: ${res.error}`).toBe(true)
      const bad = cfg.applyExpr('sin(')
      expect(bad.ok).toBe(false)
    }
  })

  it('prevents JSX double-quoted double-backslash KaTeX bugs and validates static KaTeXBlock math props', () => {
    const rawModules = (
      import.meta as unknown as {
        glob: (pattern: string, opts: { query: string; import: string; eager: boolean }) => Record<string, string>
      }
    ).glob('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true })

    const entries = Object.entries(rawModules)
    expect(entries.length).toBeGreaterThan(20)

    const badAttrRe = /(?:math|latex|symbol)="[^"]*\\\\/
    const uppercaseRe = /\buppercase\b/
    const staticKatexRe = /<KaTeXBlock\b[^>]*\bmath=\{(["'])((?:\\.|(?!\1).)*)\1\}/g
    const staticPlainAttrRe = /<KaTeXBlock\b[^>]*\bmath="([^"]*)"/g

    for (const [rel, content] of entries) {
      expect(badAttrRe.test(content), `Double-backslash in JSX quoted attr in ${rel}`).toBe(false)
      expect(uppercaseRe.test(content), `Leftover uppercase class in ${rel}`).toBe(false)

      for (const m of content.matchAll(staticKatexRe)) {
        const raw = m[2].replace(/\\\\/g, '\\').replace(/\\'/g, "'").replace(/\\"/g, '"')
        expect(() =>
          katex.renderToString(raw, { displayMode: true, throwOnError: true, strict: false }),
          `Invalid static KaTeXBlock math in ${rel}: ${raw}`,
        ).not.toThrow()
      }

      for (const m of content.matchAll(staticPlainAttrRe)) {
        expect(() =>
          katex.renderToString(m[1], { displayMode: true, throwOnError: true, strict: false }),
          `Invalid plain-attr KaTeXBlock math in ${rel}: ${m[1]}`,
        ).not.toThrow()
      }
    }
  })
})
