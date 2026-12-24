import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { FORMULA_BUILDERS, getFormulaBuilderForModule } from '../../data/formulaBuilders'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { getLiveExpressionConfig } from '../../modules/liveExpressionBridge'
import { CONCEPT_DIAGRAM_IDS, hasConceptDiagram } from '../../components/guide/ConceptDiagram'

describe('HUST K71 curriculum module coverage', () => {
  it('covers all 19 unique Syllabus.md courses with interactive beginner-friendly modules', () => {
    expect(HUST_K71_COURSES).toHaveLength(19)
    expect(ALL_MODULES.length).toBeGreaterThanOrEqual(28)

    for (const course of HUST_K71_COURSES) {
      const mods = getModulesForCourse(course.code)
      expect(mods.length, `Course ${course.code} has no module`).toBeGreaterThanOrEqual(1)
      for (const m of mods) {
        expect(m.beginnerSummary.trim().length).toBeGreaterThan(20)
        expect(m.guidedSteps.length).toBeGreaterThanOrEqual(1)
        expect(m.glossary.length).toBeGreaterThanOrEqual(1)
        expect(m.theoryLatex.length).toBeGreaterThanOrEqual(1)
        expect(m.hypotheses.length).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('provides valid KaTeX FormulaBuilderSpec for every module in ALL_MODULES', () => {
    expect(Object.keys(FORMULA_BUILDERS).length).toBe(ALL_MODULES.length)

    for (const m of ALL_MODULES) {
      const spec = getFormulaBuilderForModule(m.id)
      expect(spec, `Missing FormulaBuilderSpec for ${m.id}`).toBeDefined()
      if (!spec) continue

      expect(spec.slots.length).toBeGreaterThanOrEqual(2)

      const assembledParts: string[] = []
      if (spec.prefixLatex) assembledParts.push(spec.prefixLatex)

      for (const slot of spec.slots) {
        expect(slot.options.length).toBeGreaterThanOrEqual(3)
        const correctOpts = slot.options.filter((o) => o.correct)
        expect(correctOpts, `Slot ${slot.id} in ${m.id} must have exactly 1 correct option`).toHaveLength(1)

        for (const opt of slot.options) {
          expect(opt.latex.trim().length).toBeGreaterThan(0)
          expect(opt.feedback.trim().length).toBeGreaterThan(10)
          expect(() =>
            katex.renderToString(opt.latex, { throwOnError: true, strict: false }),
          ).not.toThrow()
        }

        assembledParts.push(`${slot.beforeLatex ?? ''}${correctOpts[0].latex}${slot.afterLatex ?? ''}`)
      }

      if (spec.suffixLatex) assembledParts.push(spec.suffixLatex)
      const fullTex = assembledParts.join(' ')
      expect(() =>
        katex.renderToString(fullTex, { displayMode: true, throwOnError: true, strict: false }),
      ).not.toThrow()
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

  it('provides a bespoke ConceptDiagram SVG for every module in ALL_MODULES', () => {
    expect(CONCEPT_DIAGRAM_IDS.length).toBe(ALL_MODULES.length)
    for (const m of ALL_MODULES) {
      expect(hasConceptDiagram(m.id), `Missing ConceptDiagram for ${m.id}`).toBe(true)
    }
  })
})
