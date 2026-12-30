import { describe, expect, it } from 'vitest'
import { getModuleById, getModulesForCourse } from '../../modules/registry'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { INTERACTIVE_PACKS } from '../../data/interactive'
import { UI_TEXT } from '../../data/i18n'
import { findHitHandle, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { evalHeroCalc, evalHeroDet, evalHeroFourier } from '../../components/layout/HeroMiniLab'
import {
  COURSE_PREREQ_EDGES,
  getDownstreamCourses,
  getUpstreamCourses,
} from '../../data/knowledgeGraph'
import {
  buildExamSession,
  formatExamTimer,
  gradeExamSession,
} from '../../utils/examEngine'
import {
  compileSandboxExpr1D,
  compileSandboxExpr2D,
  evalFieldDiagnostics,
  numericDerivative,
  simpsonIntegral,
} from '../../utils/sandboxMath'
import { buildLocationHash, parseLocationHash } from '../../utils/urlSync'
import { easeInOutCubic, tweenStoreFields, tweenValues } from '../../utils/tween'
import { useAppStore } from '../../store/useAppStore'

describe('Interactive Studio overhaul', () => {
  it('maps every interactive pack to a real registered module with valid English text', () => {
    const keys = Object.keys(INTERACTIVE_PACKS)
    expect(keys.length).toBeGreaterThanOrEqual(24)

    for (const moduleId of keys) {
      expect(getModuleById(moduleId), `Unknown moduleId in INTERACTIVE_PACKS: ${moduleId}`).toBeDefined()
      const pack = INTERACTIVE_PACKS[moduleId]

      for (const step of pack.storySteps ?? []) {
        expect(step.title.trim().length, `Empty title in ${step.id}`).toBeGreaterThan(0)
        expect(step.body.trim().length, `Empty body in ${step.id}`).toBeGreaterThan(0)
        step.applyState?.()
      }

      if (pack.liveNarration) {
        const narr = pack.liveNarration()
        if (narr) {
          expect(narr.trim().length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('guarantees every visual challenge passes deterministically after solve()', () => {
    let challengeCount = 0
    for (const [moduleId, pack] of Object.entries(INTERACTIVE_PACKS)) {
      for (const ch of pack.challenges ?? []) {
        challengeCount++
        expect(ch.title.trim().length).toBeGreaterThan(0)
        expect(ch.goal.trim().length).toBeGreaterThan(0)
        expect(ch.hint.trim().length).toBeGreaterThan(0)

        ch.setup?.()
        const initial = ch.check()
        expect(initial.status.trim().length).toBeGreaterThan(0)

        if (ch.solve) {
          ch.solve()
          const after = ch.check()
          expect(
            after.passed,
            `Challenge ${ch.id} in ${moduleId} did not pass after solve(): ${after.status}`,
          ).toBe(true)
        }
      }
    }
    expect(challengeCount).toBeGreaterThanOrEqual(8)
  })

  it('hit-tests the closest PlotCanvas2D drag handle within radius', () => {
    const noop = () => {}
    const handles: PlotDragHandle[] = [
      { id: 'a', x: 0, y: 0, onDrag: noop },
      { id: 'b', x: 2, y: 0, onDrag: noop },
    ]
    const toScreen = (wx: number, wy: number): [number, number] => [100 + wx * 50, 100 - wy * 50]

    expect(findHitHandle(handles, 105, 102, toScreen, 16)?.id).toBe('a')
    expect(findHitHandle(handles, 198, 100, toScreen, 16)?.id).toBe('b')
    expect(findHitHandle(handles, 150, 100, toScreen, 16)).toBeNull()
  })

  it('persists solved challenges and JSON backup round-trip in useAppStore', () => {
    const st = useAppStore.getState()
    st.markChallengeSolved('ch-lim-trap', true)
    expect(useAppStore.getState().completedChallengeIds['ch-lim-trap']).toBe(true)

    const exported = st.exportProgressJson()
    st.markChallengeSolved('ch-lim-trap', false)
    expect(useAppStore.getState().completedChallengeIds['ch-lim-trap']).toBe(false)

    const res = st.importProgressJson(exported)
    expect(res.ok).toBe(true)
    expect(useAppStore.getState().completedChallengeIds['ch-lim-trap']).toBe(true)
  })

  it('provides non-empty English UI strings and enforces MI1111E/MI1121E curriculum rules', () => {
    // Vietnamese-distinctive diacritics (excludes French loanword letters like ô in L'Hôpital)
    const viCharRe = /[ăâđêơưĂÂĐÊƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/
    for (const [k, v] of Object.entries(UI_TEXT)) {
      expect(v.trim().length, `Empty UI_TEXT.${k}`).toBeGreaterThan(0)
      expect(viCharRe.test(v), `Unexpected Vietnamese in UI_TEXT.${k}`).toBe(false)
    }
    for (const c of HUST_K71_COURSES) {
      expect(viCharRe.test(c.summary), `Unexpected Vietnamese in ${c.code}.summary`).toBe(false)
    }
    // Gradient module moved to MI1121E
    expect(getModuleById('gradient-tangent-plane')?.courseCode).toBe('MI1121E')
    expect(getModulesForCourse('MI1121E').some((m) => m.id === 'gradient-tangent-plane')).toBe(true)
    expect(getModulesForCourse('MI1111E').some((m) => m.id === 'gradient-tangent-plane')).toBe(false)

    // No sup_\theta or \nabla in MI1111E formulaAnatomy or theoryLatex
    for (const mod of getModulesForCourse('MI1111E')) {
      expect(mod.formulaAnatomy?.fullLatex ?? '').not.toContain('\\sup')
      expect(mod.formulaAnatomy?.fullLatex ?? '').not.toContain('\\nabla')
      for (const tex of mod.theoryLatex) {
        expect(tex).not.toContain('\\sup')
        expect(tex).not.toContain('\\nabla')
      }
    }
  })

  it('provides summaries for all 19 courses and accurate HeroMiniLab math helpers', () => {
    expect(HUST_K71_COURSES).toHaveLength(19)
    for (const c of HUST_K71_COURSES) {
      expect(c.summary.trim().length, `Empty summary for ${c.code}`).toBeGreaterThan(15)
    }

    const c0 = evalHeroCalc(0)
    expect(c0.y).toBeCloseTo(1.1, 10)
    expect(c0.slope).toBeCloseTo(1.35, 10)
    expect(c0.area).toBeCloseTo(0, 10)

    const cPi = evalHeroCalc(Math.PI)
    expect(cPi.y).toBeCloseTo(0.35 * Math.PI + 1.1, 8)
    expect(cPi.slope).toBeCloseTo(-1 + 0.35, 8)
    expect(cPi.area).toBeCloseTo(2 + 0.175 * Math.PI * Math.PI + 1.1 * Math.PI, 8)

    expect(evalHeroDet(1, 0, 0, 1)).toBeCloseTo(1, 10)
    expect(evalHeroDet(2, 1, 1, 3)).toBeCloseTo(5, 10)
    expect(evalHeroDet(0, 1, 1, 0)).toBeCloseTo(-1, 10)

    expect(evalHeroFourier(0, 5)).toBeCloseTo(0, 10)
    expect(evalHeroFourier(Math.PI / 2, 1)).toBeCloseTo(4 / Math.PI, 10)
    expect(evalHeroFourier(Math.PI / 2, 2)).toBeCloseTo((4 / Math.PI) * (1 - 1 / 3), 10)
  })

  it('defaults to Studio Home viewMode and collapsed courseIntroOpen', () => {
    const st = useAppStore.getState()
    expect(st.viewMode).toBe('overview')
    expect(st.courseIntroOpen).toBe(false)
    st.toggleCourseIntro()
    expect(useAppStore.getState().courseIntroOpen).toBe(true)
    st.setCourseIntroOpen(false)
    expect(useAppStore.getState().courseIntroOpen).toBe(false)
  })

  it('covers 42+ interactive packs and 20+ auto-verified challenges', () => {
    expect(Object.keys(INTERACTIVE_PACKS).length).toBeGreaterThanOrEqual(42)
    let totalChallenges = 0
    for (const pack of Object.values(INTERACTIVE_PACKS)) {
      totalChallenges += pack.challenges?.length ?? 0
    }
    expect(totalChallenges).toBeGreaterThanOrEqual(20)
  })

  it('validates Knowledge Graph edges and transitive prerequisite queries', () => {
    const validCodes = new Set(HUST_K71_COURSES.map((c) => c.code))
    for (const edge of COURSE_PREREQ_EDGES) {
      expect(validCodes.has(edge.from), `Unknown from ${edge.from}`).toBe(true)
      expect(validCodes.has(edge.to), `Unknown to ${edge.to}`).toBe(true)
      expect(edge.from).not.toBe(edge.to)
      expect(edge.label.trim().length).toBeGreaterThan(0)
    }

    const up = getUpstreamCourses('MI3552E')
    expect(up.has('MI3050E')).toBe(true)
    expect(up.has('MI1111E')).toBe(true)
    const down = getDownstreamCourses('MI1141E')
    expect(down.has('MI3050E')).toBe(true)
    expect(down.has('MI2060E')).toBe(true)
  })

  it('builds and grades deterministic HUST Exam Simulator sessions', () => {
    const session = buildExamSession({
      scope: 'MI1111E',
      count: 5,
      mistakeProblemIds: {},
      seed: 42,
    })
    expect(session.length).toBe(5)

    const answers: Record<string, string> = {}
    session.forEach((p, i) => {
      if (i < 3) answers[p.id] = p.expectedAnswer
      else answers[p.id] = 'WRONG_VAL_999'
    })
    const graded = gradeExamSession(session, answers)
    expect(graded.score).toBe(3)
    expect(graded.total).toBe(5)
    expect(graded.percent).toBe(60)
    expect(graded.missedIds.length).toBe(2)
    expect(formatExamTimer(125)).toBe('02:05')
    expect(formatExamTimer(-5)).toBe('00:00')
  })

  it('evaluates Freeform Math Sandbox expressions, derivatives, integrals, and vector fields', () => {
    const c = compileSandboxExpr1D('sin(x) + x^2', 'x')
    expect(c.ok).toBe(true)
    if (c.ok) {
      expect(c.fn(0)).toBeCloseTo(0, 10)
      expect(numericDerivative(c.fn, 0)).toBeCloseTo(1, 4)
      expect(simpsonIntegral(c.fn, 0, Math.PI, 120)).toBeCloseTo(
        2 + (Math.PI ** 3) / 3,
        4,
      )
    }
    expect(compileSandboxExpr1D('ln(x)', 'x').ok).toBe(true)
    expect(compileSandboxExpr1D('sin(', 'x').ok).toBe(false)
    expect(compileSandboxExpr2D('sin').ok).toBe(false)

    const p = compileSandboxExpr2D('-y')
    const q = compileSandboxExpr2D('x')
    expect(p.ok && q.ok).toBe(true)
    if (p.ok && q.ok) {
      const diag = evalFieldDiagnostics(p.fn, q.fn, 1, 2)
      expect(diag.p).toBeCloseTo(-2, 8)
      expect(diag.q).toBeCloseTo(1, 8)
      expect(diag.div).toBeCloseTo(0, 4)
      expect(diag.curl).toBeCloseTo(2, 4)
    }
  })

  it('round-trips shareable URL hashes and mistake/notes/mastery persistence', () => {
    expect(buildLocationHash('overview', 'MI1111E', 'limits-epsilon-delta')).toBe('#overview')
    expect(buildLocationHash('graph', 'MI1111E', 'limits-epsilon-delta')).toBe('#graph')
    expect(buildLocationHash('exam', 'MI1111E', 'limits-epsilon-delta')).toBe('#exam')
    expect(buildLocationHash('sandbox', 'MI1111E', 'limits-epsilon-delta')).toBe('#sandbox')
    expect(buildLocationHash('module', 'MI1141E', 'svd-geometry')).toBe('#MI1141E/svd-geometry')

    expect(parseLocationHash('#graph')?.viewMode).toBe('graph')
    expect(parseLocationHash('#exam')?.viewMode).toBe('exam')
    expect(parseLocationHash('#sandbox')?.viewMode).toBe('sandbox')
    const modRoute = parseLocationHash('#MI1141E/svd-geometry')
    expect(modRoute?.viewMode).toBe('module')
    expect(modRoute?.courseCode).toBe('MI1141E')
    expect(modRoute?.moduleId).toBe('svd-geometry')
    expect(parseLocationHash('')?.viewMode).toBe('overview')

    const st = useAppStore.getState()
    st.markProblemMistake('prob-test-1', true)
    st.setStudyNote('svd-geometry', 'Test note $A = U\\Sigma V^T$')
    st.markFormulaMastered('svd-geometry', true)
    const json = st.exportProgressJson()

    st.clearMistakes()
    st.setStudyNote('svd-geometry', '')
    st.markFormulaMastered('svd-geometry', false)
    expect(useAppStore.getState().mistakeProblemIds['prob-test-1']).toBeUndefined()

    const restored = st.importProgressJson(json)
    expect(restored.ok).toBe(true)
    expect(useAppStore.getState().mistakeProblemIds['prob-test-1']).toBe(true)
    expect(useAppStore.getState().studyNotes['svd-geometry']).toContain('U\\Sigma V^T')
    expect(useAppStore.getState().masteredFormulaIds['svd-geometry']).toBe(true)
  })

  it('tweens numeric values and store fields synchronously in test mode', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 6)
    expect(easeInOutCubic(1)).toBe(1)

    let latest = { a: 0, b: 0 }
    let done = false
    tweenValues({
      from: { a: 0, b: 10 },
      to: { a: 5, b: 2 },
      onUpdate: (v) => {
        latest = v
      },
      onComplete: () => {
        done = true
      },
    })
    expect(latest.a).toBe(5)
    expect(latest.b).toBe(2)
    expect(done).toBe(true)

    let state = { mode: 'a', x: 1, y: 2 }
    const miniStore = {
      getState: () => state,
      setState: (patch: Partial<typeof state>) => {
        state = { ...state, ...patch }
      },
    }
    tweenStoreFields(miniStore, { mode: 'b', x: 9 })
    expect(state).toEqual({ mode: 'b', x: 9, y: 2 })
  })

  it('tracks navigation history and steps back through views and modules', () => {
    useAppStore.setState({
      viewMode: 'overview',
      activeCourseCode: 'MI1111E',
      activeModuleId: 'limits-epsilon-delta',
      activeWorkspaceTab: 'learn',
      navHistory: [],
    })

    useAppStore.getState().setViewMode('graph')
    useAppStore.getState().selectCourse('MI1141E', 'svd-geometry')
    useAppStore.getState().setActiveWorkspaceTab('materials')

    expect(useAppStore.getState().navHistory.length).toBe(3)

    useAppStore.getState().goBack()
    expect(useAppStore.getState().activeWorkspaceTab).toBe('learn')
    expect(useAppStore.getState().activeModuleId).toBe('svd-geometry')

    useAppStore.getState().goBack()
    expect(useAppStore.getState().viewMode).toBe('graph')

    useAppStore.getState().goBack()
    expect(useAppStore.getState().viewMode).toBe('overview')

    // Empty history on non-overview falls back cleanly to Studio Home
    useAppStore.setState({ viewMode: 'sandbox', navHistory: [] })
    useAppStore.getState().goBack()
    expect(useAppStore.getState().viewMode).toBe('overview')
    expect(useAppStore.getState().lastNavDirection).toBe('backward')

    // Forward/backward direction flags track lesson arrows cleanly
    useAppStore.getState().selectCourse('MI1111E', 'derivative-geometry', 'forward')
    expect(useAppStore.getState().lastNavDirection).toBe('forward')
    useAppStore.getState().selectCourse('MI1111E', 'limits-epsilon-delta', 'backward')
    expect(useAppStore.getState().lastNavDirection).toBe('backward')
  })

  it('includes Leibniz construction story packs and auto-verified challenges', () => {
    const lbHigher = INTERACTIVE_PACKS['leibniz-higher-derivatives']
    expect(lbHigher).toBeDefined()
    expect(lbHigher.storySteps?.length ?? 0).toBeGreaterThanOrEqual(4)
    expect(lbHigher.challenges?.length).toBeGreaterThanOrEqual(1)
    const ch1 = lbHigher.challenges![0]
    ch1.setup?.()
    expect(ch1.check().passed).toBe(false)
    ch1.solve?.()
    expect(ch1.check().passed).toBe(true)

    const lbInt = INTERACTIVE_PACKS['leibniz-integral-rule']
    expect(lbInt).toBeDefined()
    expect(lbInt.storySteps?.length ?? 0).toBeGreaterThanOrEqual(4)
    expect(lbInt.challenges?.length).toBeGreaterThanOrEqual(1)
    const ch2 = lbInt.challenges![0]
    ch2.setup?.()
    expect(ch2.check().passed).toBe(false)
    ch2.solve?.()
    expect(ch2.check().passed).toBe(true)
  })

  it('includes calculus-studio Ox/Oy volume story pack and auto-verified challenges', () => {
    const cs = INTERACTIVE_PACKS['calculus-studio']
    expect(cs).toBeDefined()
    expect(cs.storySteps?.length ?? 0).toBeGreaterThanOrEqual(4)
    expect(cs.challenges?.length).toBeGreaterThanOrEqual(2)
    for (const ch of cs.challenges ?? []) {
      ch.setup?.()
      expect(ch.check().passed).toBe(false)
      ch.solve?.()
      expect(ch.check().passed).toBe(true)
    }
  })
})
