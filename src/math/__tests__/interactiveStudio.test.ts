import { describe, expect, it } from 'vitest'
import { ALL_MODULES, getModuleById } from '../../modules/registry'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { INTERACTIVE_PACKS } from '../../data/interactive'
import { UI_TEXT, pickText } from '../../data/i18n'
import { getModuleIntuition } from '../../data/viTranslations'
import { findHitHandle, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { evalHeroCalc, evalHeroDet, evalHeroFourier } from '../../components/layout/HeroMiniLab'
import { useAppStore } from '../../store/useAppStore'

describe('Interactive Studio overhaul', () => {
  it('maps every interactive pack to a real registered module with valid EN/VI text', () => {
    const keys = Object.keys(INTERACTIVE_PACKS)
    expect(keys.length).toBeGreaterThanOrEqual(24)

    for (const moduleId of keys) {
      expect(getModuleById(moduleId), `Unknown moduleId in INTERACTIVE_PACKS: ${moduleId}`).toBeDefined()
      const pack = INTERACTIVE_PACKS[moduleId]

      for (const step of pack.storySteps ?? []) {
        expect(step.title.en.trim().length, `Empty EN title in ${step.id}`).toBeGreaterThan(0)
        expect(step.title.vi.trim().length, `Empty VI title in ${step.id}`).toBeGreaterThan(0)
        expect(step.body.en.trim().length, `Empty EN body in ${step.id}`).toBeGreaterThan(0)
        expect(step.body.vi.trim().length, `Empty VI body in ${step.id}`).toBeGreaterThan(0)
        step.applyState?.()
      }

      if (pack.liveNarration) {
        const narr = pack.liveNarration()
        if (narr) {
          expect(narr.en.trim().length).toBeGreaterThan(0)
          expect(narr.vi.trim().length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('guarantees every visual challenge passes deterministically after solve()', () => {
    let challengeCount = 0
    for (const [moduleId, pack] of Object.entries(INTERACTIVE_PACKS)) {
      for (const ch of pack.challenges ?? []) {
        challengeCount++
        expect(ch.title.en.trim().length).toBeGreaterThan(0)
        expect(ch.title.vi.trim().length).toBeGreaterThan(0)
        expect(ch.goal.en.trim().length).toBeGreaterThan(0)
        expect(ch.goal.vi.trim().length).toBeGreaterThan(0)
        expect(ch.hint.en.trim().length).toBeGreaterThan(0)
        expect(ch.hint.vi.trim().length).toBeGreaterThan(0)

        ch.setup?.()
        const initial = ch.check()
        expect(initial.status.en.trim().length).toBeGreaterThan(0)
        expect(initial.status.vi.trim().length).toBeGreaterThan(0)

        if (ch.solve) {
          ch.solve()
          const after = ch.check()
          expect(
            after.passed,
            `Challenge ${ch.id} in ${moduleId} did not pass after solve(): ${after.status.en}`,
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

  it('persists language toggle, solved challenges, and JSON backup round-trip in useAppStore', () => {
    const st = useAppStore.getState()
    st.setLanguage('vi')
    expect(useAppStore.getState().language).toBe('vi')
    st.toggleLanguage()
    expect(useAppStore.getState().language).toBe('en')

    st.markChallengeSolved('ch-lim-trap', true)
    expect(useAppStore.getState().completedChallengeIds['ch-lim-trap']).toBe(true)

    const exported = st.exportProgressJson()
    st.markChallengeSolved('ch-lim-trap', false)
    expect(useAppStore.getState().completedChallengeIds['ch-lim-trap']).toBe(false)

    const res = st.importProgressJson(exported)
    expect(res.ok).toBe(true)
    expect(useAppStore.getState().completedChallengeIds['ch-lim-trap']).toBe(true)
  })

  it('provides non-empty EN and VI translations for UI chrome and all modules', () => {
    for (const [k, v] of Object.entries(UI_TEXT)) {
      expect(pickText(v, 'en').trim().length, `Empty EN UI_TEXT.${k}`).toBeGreaterThan(0)
      expect(pickText(v, 'vi').trim().length, `Empty VI UI_TEXT.${k}`).toBeGreaterThan(0)
    }
    for (const mod of ALL_MODULES) {
      expect(getModuleIntuition(mod, 'en').trim().length).toBeGreaterThan(10)
      expect(getModuleIntuition(mod, 'vi').trim().length).toBeGreaterThan(10)
    }
  })

  it('provides EN/VI summaries for all 19 courses and accurate HeroMiniLab math helpers', () => {
    expect(HUST_K71_COURSES).toHaveLength(19)
    for (const c of HUST_K71_COURSES) {
      expect(c.summary.trim().length, `Empty summary for ${c.code}`).toBeGreaterThan(15)
      expect((c.summaryVi ?? '').trim().length, `Empty summaryVi for ${c.code}`).toBeGreaterThan(15)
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

  it('defaults to Studio Home viewMode and toggles courseIntroOpen cleanly', () => {
    const st = useAppStore.getState()
    expect(st.viewMode).toBe('overview')
    expect(st.courseIntroOpen).toBe(true)
    st.toggleCourseIntro()
    expect(useAppStore.getState().courseIntroOpen).toBe(false)
    st.setCourseIntroOpen(true)
    expect(useAppStore.getState().courseIntroOpen).toBe(true)
  })
})
