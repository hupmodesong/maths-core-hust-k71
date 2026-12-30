import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

const safeStorage = createJSONStorage(() => ({
  getItem: (name: string) => {
    try {
      return window.localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string) => {
    try {
      window.localStorage.setItem(name, value)
    } catch {
      // Ignore storage errors under strict file:// policies
    }
  },
  removeItem: (name: string) => {
    try {
      window.localStorage.removeItem(name)
    } catch {
      // Ignore
    }
  },
}))

export type ThemeMode = 'dark'
export type SidebarGrouping = 'semester' | 'category'
export type InspectorTab = 'learn' | 'explore'
export type WorkspaceTab = 'learn' | 'materials'
export type AppViewMode = 'module' | 'overview' | 'graph' | 'exam' | 'sandbox'

export interface NavSnapshot {
  viewMode: AppViewMode
  courseCode: string
  moduleId: string
  workspaceTab: WorkspaceTab
}

const MAX_NAV_HISTORY = 40

function snapshotFromState(s: {
  viewMode: AppViewMode
  activeCourseCode: string
  activeModuleId: string
  graphSelectedCourseCode: string
  activeWorkspaceTab: WorkspaceTab
}): NavSnapshot {
  return {
    viewMode: s.viewMode,
    courseCode: s.activeCourseCode,
    moduleId: s.activeModuleId,
    workspaceTab: s.activeWorkspaceTab,
  }
}

function sameSnapshot(a: NavSnapshot, b: NavSnapshot): boolean {
  return (
    a.viewMode === b.viewMode &&
    a.courseCode === b.courseCode &&
    a.moduleId === b.moduleId &&
    a.workspaceTab === b.workspaceTab
  )
}

function pushNavSnapshot(history: NavSnapshot[], prev: NavSnapshot, next: NavSnapshot): NavSnapshot[] {
  if (sameSnapshot(prev, next)) return history
  const trimmed = history.length >= MAX_NAV_HISTORY ? history.slice(history.length - MAX_NAV_HISTORY + 1) : history
  return [...trimmed, prev]
}

export interface SavedBookmark {
  id: string
  courseCode: string
  moduleId: string
  label: string
  createdAt: number
  payload: unknown
}

export interface ProgressBackup {
  version: 1
  exportedAt: string
  completedStepIds: Record<string, boolean>
  completedChallengeIds?: Record<string, boolean>
  solvedProblemIds: Record<string, boolean>
  mistakeProblemIds?: Record<string, boolean>
  masteredFormulaIds: Record<string, boolean>
  studyNotes: Record<string, string>
  bookmarks: SavedBookmark[]
  activeCourseCode?: string
  activeModuleId?: string
}

interface AppState {
  /** Pure-black 3B1B studio is permanently dark. */
  theme: ThemeMode
  storyBarOpen: boolean
  practiceDrawerOpen: boolean
  courseIntroOpen: boolean
  beginnerMode: boolean
  sidebarGrouping: SidebarGrouping
  sidebarOpen: boolean
  inspectorTab: InspectorTab
  inspectorCollapsed: boolean
  controlsDrawerOpen: boolean
  mobileControlsOpen: boolean
  commandPaletteOpen: boolean
  shortcutsModalOpen: boolean
  activeWorkspaceTab: WorkspaceTab
  viewMode: AppViewMode
  activeCourseCode: string
  activeModuleId: string
  graphSelectedCourseCode: string
  navHistory: NavSnapshot[]
  lastNavDirection: 'forward' | 'backward'
  hoveredTermId: string | null
  completedStepIds: Record<string, boolean>
  completedChallengeIds: Record<string, boolean>
  solvedProblemIds: Record<string, boolean>
  mistakeProblemIds: Record<string, boolean>
  masteredFormulaIds: Record<string, boolean>
  studyNotes: Record<string, string>
  bookmarks: SavedBookmark[]

  toggleTheme: () => void
  setTheme: (theme: ThemeMode) => void
  toggleStoryBar: () => void
  setStoryBarOpen: (open: boolean) => void
  setPracticeDrawerOpen: (open: boolean) => void
  togglePracticeDrawer: () => void
  toggleCourseIntro: () => void
  setCourseIntroOpen: (open: boolean) => void
  toggleBeginnerMode: () => void
  setSidebarGrouping: (grouping: SidebarGrouping) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setInspectorTab: (tab: InspectorTab) => void
  toggleInspectorCollapsed: () => void
  setInspectorCollapsed: (collapsed: boolean) => void
  toggleControlsDrawer: () => void
  setControlsDrawerOpen: (open: boolean) => void
  setMobileControlsOpen: (open: boolean) => void
  setCommandPaletteOpen: (open: boolean) => void
  setShortcutsModalOpen: (open: boolean) => void
  setActiveWorkspaceTab: (tab: WorkspaceTab) => void
  setViewMode: (mode: AppViewMode) => void
  setGraphSelectedCourseCode: (code: string) => void
  applyRouteSnapshot: (snap: Partial<NavSnapshot>, recordHistory?: boolean) => void
  goBack: () => void
  setHoveredTermId: (termId: string | null) => void
  selectCourse: (
    courseCode: string,
    defaultModuleId: string,
    direction?: 'forward' | 'backward',
    workspaceTab?: WorkspaceTab,
  ) => void
  selectModule: (moduleId: string, direction?: 'forward' | 'backward') => void
  openModulePractice: () => void
  toggleGuidedStep: (stepId: string) => void
  markChallengeSolved: (challengeId: string, solved?: boolean) => void
  markProblemSolved: (problemId: string, solved?: boolean) => void
  markProblemMistake: (problemId: string, isMistake?: boolean) => void
  clearMistakes: () => void
  markFormulaMastered: (moduleId: string, mastered?: boolean) => void
  setStudyNote: (moduleId: string, note: string) => void
  addBookmark: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void
  removeBookmark: (id: string) => void
  exportProgressJson: () => string
  importProgressJson: (json: string) => { ok: boolean; error?: string }
}

function normalizeWorkspaceTab(raw?: string): WorkspaceTab {
  if (raw === 'materials') return 'materials'
  return 'learn'
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      storyBarOpen: true,
      practiceDrawerOpen: false,
      courseIntroOpen: false,
      beginnerMode: true,
      sidebarGrouping: 'semester',
      sidebarOpen:
        typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
      inspectorTab: 'learn',
      inspectorCollapsed: false,
      controlsDrawerOpen: true,
      mobileControlsOpen: false,
      commandPaletteOpen: false,
      shortcutsModalOpen: false,
      activeWorkspaceTab: 'learn',
      viewMode: 'overview',
      activeCourseCode: 'MI1111E',
      activeModuleId: 'limits-epsilon-delta',
      graphSelectedCourseCode: 'MI1111E',
      navHistory: [],
      lastNavDirection: 'forward',
      hoveredTermId: null,
      completedStepIds: {},
      completedChallengeIds: {},
      solvedProblemIds: {},
      mistakeProblemIds: {},
      masteredFormulaIds: {},
      studyNotes: {},
      bookmarks: [],

      toggleTheme: () => set({ theme: 'dark' }),
      setTheme: () => set({ theme: 'dark' }),
      toggleStoryBar: () =>
        set((s) => ({ storyBarOpen: !s.storyBarOpen })),
      setStoryBarOpen: (storyBarOpen) => set({ storyBarOpen }),
      setPracticeDrawerOpen: (practiceDrawerOpen) => set({ practiceDrawerOpen }),
      togglePracticeDrawer: () =>
        set((s) => ({ practiceDrawerOpen: !s.practiceDrawerOpen })),
      toggleCourseIntro: () =>
        set((s) => ({ courseIntroOpen: !s.courseIntroOpen })),
      setCourseIntroOpen: (courseIntroOpen) => set({ courseIntroOpen }),
      toggleBeginnerMode: () =>
        set((s) => ({ beginnerMode: !s.beginnerMode })),
      setSidebarGrouping: (sidebarGrouping) => set({ sidebarGrouping }),
      toggleSidebar: () =>
        set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setInspectorTab: (inspectorTab) => set({ inspectorTab }),
      toggleInspectorCollapsed: () =>
        set((s) => ({
          inspectorCollapsed: !s.inspectorCollapsed,
          sidebarOpen: !s.sidebarOpen,
        })),
      setInspectorCollapsed: (inspectorCollapsed) => set({ inspectorCollapsed }),
      toggleControlsDrawer: () =>
        set((s) => ({ controlsDrawerOpen: !s.controlsDrawerOpen })),
      setControlsDrawerOpen: (controlsDrawerOpen) => set({ controlsDrawerOpen }),
      setMobileControlsOpen: (mobileControlsOpen) => set({ mobileControlsOpen }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
      setActiveWorkspaceTab: (activeWorkspaceTab) =>
        set((s) => {
          const prev = snapshotFromState(s)
          const next = { ...prev, workspaceTab: activeWorkspaceTab }
          return {
            activeWorkspaceTab,
            navHistory: pushNavSnapshot(s.navHistory, prev, next),
          }
        }),
      setViewMode: (viewMode) =>
        set((s) => {
          const prev = snapshotFromState(s)
          const next = { ...prev, viewMode }
          return {
            viewMode,
            practiceDrawerOpen: false,
            navHistory: pushNavSnapshot(s.navHistory, prev, next),
          }
        }),
      setGraphSelectedCourseCode: (graphSelectedCourseCode) =>
        set({ graphSelectedCourseCode }),
      applyRouteSnapshot: (snap, recordHistory = false) =>
        set((s) => {
          const prev = snapshotFromState(s)
          const next: NavSnapshot = {
            viewMode: snap.viewMode ?? s.viewMode,
            courseCode: snap.courseCode ?? s.activeCourseCode,
            moduleId: snap.moduleId ?? s.activeModuleId,
            workspaceTab: snap.workspaceTab ?? s.activeWorkspaceTab,
          }
          return {
            viewMode: next.viewMode,
            activeCourseCode: next.courseCode,
            activeModuleId: next.moduleId,
            activeWorkspaceTab: next.workspaceTab,
            hoveredTermId: null,
            navHistory: recordHistory ? pushNavSnapshot(s.navHistory, prev, next) : s.navHistory,
          }
        }),
      goBack: () =>
        set((s) => {
          if (s.navHistory.length > 0) {
            const nextHistory = s.navHistory.slice(0, -1)
            const target = s.navHistory[s.navHistory.length - 1]
            return {
              viewMode: target.viewMode,
              activeCourseCode: target.courseCode,
              activeModuleId: target.moduleId,
              activeWorkspaceTab: target.workspaceTab,
              hoveredTermId: null,
              lastNavDirection: 'backward',
              navHistory: nextHistory,
            }
          }
          if (s.viewMode !== 'overview') {
            return {
              viewMode: 'overview',
              lastNavDirection: 'backward',
              hoveredTermId: null,
            }
          }
          return s
        }),
      setHoveredTermId: (hoveredTermId) => set({ hoveredTermId }),
      selectCourse: (activeCourseCode, activeModuleId, direction = 'forward', workspaceTab = 'learn') =>
        set((s) => {
          const prev = snapshotFromState(s)
          const next: NavSnapshot = {
            viewMode: 'module',
            courseCode: activeCourseCode,
            moduleId: activeModuleId,
            workspaceTab,
          }
          return {
            activeCourseCode,
            activeModuleId,
            hoveredTermId: null,
            viewMode: 'module',
            activeWorkspaceTab: workspaceTab,
            practiceDrawerOpen: false,
            lastNavDirection: direction,
            navHistory: pushNavSnapshot(s.navHistory, prev, next),
          }
        }),
      openModulePractice: () =>
        set((s) => {
          const prev = snapshotFromState(s)
          const next: NavSnapshot = {
            viewMode: 'module',
            courseCode: s.activeCourseCode,
            moduleId: s.activeModuleId,
            workspaceTab: 'learn',
          }
          return {
            viewMode: 'module',
            activeWorkspaceTab: 'learn',
            practiceDrawerOpen: true,
            navHistory: pushNavSnapshot(s.navHistory, prev, next),
          }
        }),
      selectModule: (activeModuleId, direction = 'forward') =>
        set((s) => {
          const prev = snapshotFromState(s)
          const next: NavSnapshot = {
            viewMode: 'module',
            courseCode: s.activeCourseCode,
            moduleId: activeModuleId,
            workspaceTab: 'learn',
          }
          return {
            activeModuleId,
            hoveredTermId: null,
            viewMode: 'module',
            activeWorkspaceTab: 'learn',
            practiceDrawerOpen: false,
            lastNavDirection: direction,
            navHistory: pushNavSnapshot(s.navHistory, prev, next),
          }
        }),
      toggleGuidedStep: (stepId) =>
        set((s) => ({
          completedStepIds: {
            ...s.completedStepIds,
            [stepId]: !s.completedStepIds[stepId],
          },
        })),
      markChallengeSolved: (challengeId, solved = true) =>
        set((s) => ({
          completedChallengeIds: {
            ...s.completedChallengeIds,
            [challengeId]: solved,
          },
        })),
      markProblemSolved: (problemId, solved = true) =>
        set((s) => ({
          solvedProblemIds: {
            ...s.solvedProblemIds,
            [problemId]: solved,
          },
          mistakeProblemIds: solved
            ? { ...s.mistakeProblemIds, [problemId]: false }
            : s.mistakeProblemIds,
        })),
      markProblemMistake: (problemId, isMistake = true) =>
        set((s) => ({
          mistakeProblemIds: {
            ...s.mistakeProblemIds,
            [problemId]: isMistake,
          },
        })),
      clearMistakes: () => set({ mistakeProblemIds: {} }),
      markFormulaMastered: (moduleId, mastered = true) =>
        set((s) => ({
          masteredFormulaIds: {
            ...s.masteredFormulaIds,
            [moduleId]: mastered,
          },
        })),
      setStudyNote: (moduleId, note) =>
        set((s) => ({
          studyNotes: {
            ...s.studyNotes,
            [moduleId]: note,
          },
        })),
      addBookmark: (b) =>
        set((s) => ({
          bookmarks: [
            {
              ...b,
              id: `${b.moduleId}-${Date.now()}`,
              createdAt: Date.now(),
            },
            ...s.bookmarks.filter((item) => item.moduleId !== b.moduleId),
          ].slice(0, 40),
        })),
      removeBookmark: (id) =>
        set((s) => ({
          bookmarks: s.bookmarks.filter((b) => b.id !== id),
        })),
      exportProgressJson: () => {
        const s = get()
        const payload: ProgressBackup = {
          version: 1,
          exportedAt: new Date().toISOString(),
          completedStepIds: s.completedStepIds,
          completedChallengeIds: s.completedChallengeIds,
          solvedProblemIds: s.solvedProblemIds,
          mistakeProblemIds: s.mistakeProblemIds,
          masteredFormulaIds: s.masteredFormulaIds,
          studyNotes: s.studyNotes,
          bookmarks: s.bookmarks,
          activeCourseCode: s.activeCourseCode,
          activeModuleId: s.activeModuleId,
        }
        return JSON.stringify(payload, null, 2)
      },
      importProgressJson: (json) => {
        try {
          const parsed = JSON.parse(json) as Partial<ProgressBackup>
          if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: 'Invalid backup format.' }
          }
          set((s) => ({
            completedStepIds:
              parsed.completedStepIds && typeof parsed.completedStepIds === 'object'
                ? { ...s.completedStepIds, ...parsed.completedStepIds }
                : s.completedStepIds,
            completedChallengeIds:
              parsed.completedChallengeIds &&
              typeof parsed.completedChallengeIds === 'object'
                ? { ...s.completedChallengeIds, ...parsed.completedChallengeIds }
                : s.completedChallengeIds,
            solvedProblemIds:
              parsed.solvedProblemIds && typeof parsed.solvedProblemIds === 'object'
                ? { ...s.solvedProblemIds, ...parsed.solvedProblemIds }
                : s.solvedProblemIds,
            mistakeProblemIds:
              parsed.mistakeProblemIds && typeof parsed.mistakeProblemIds === 'object'
                ? { ...s.mistakeProblemIds, ...parsed.mistakeProblemIds }
                : s.mistakeProblemIds,
            masteredFormulaIds:
              parsed.masteredFormulaIds && typeof parsed.masteredFormulaIds === 'object'
                ? { ...s.masteredFormulaIds, ...parsed.masteredFormulaIds }
                : s.masteredFormulaIds,
            studyNotes:
              parsed.studyNotes && typeof parsed.studyNotes === 'object'
                ? { ...s.studyNotes, ...parsed.studyNotes }
                : s.studyNotes,
            bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : s.bookmarks,
          }))
          return { ok: true }
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Failed to parse JSON.',
          }
        }
      },
    }),
    {
      name: 'maths_core_hust_k71_v3',
      storage: safeStorage,
      partialize: (s) => ({
        storyBarOpen: s.storyBarOpen,
        courseIntroOpen: s.courseIntroOpen,
        viewMode: s.viewMode,
        beginnerMode: s.beginnerMode,
        sidebarGrouping: s.sidebarGrouping,
        sidebarOpen: s.sidebarOpen,
        controlsDrawerOpen: s.controlsDrawerOpen,
        activeWorkspaceTab: s.activeWorkspaceTab,
        activeCourseCode: s.activeCourseCode,
        activeModuleId: s.activeModuleId,
        graphSelectedCourseCode: s.graphSelectedCourseCode,
        completedStepIds: s.completedStepIds,
        completedChallengeIds: s.completedChallengeIds,
        solvedProblemIds: s.solvedProblemIds,
        mistakeProblemIds: s.mistakeProblemIds,
        masteredFormulaIds: s.masteredFormulaIds,
        studyNotes: s.studyNotes,
        bookmarks: s.bookmarks,
      }),
      merge: (persistedState, currentState) => {
    const persisted = (persistedState ?? {}) as Partial<AppState> & {
      activeWorkspaceTab?: string
      language?: unknown
    }
    const { language: _legacyLang, ...safePersisted } = persisted
    void _legacyLang
    const isNarrow =
      typeof window !== 'undefined' && window.innerWidth < 1024
    return {
      ...currentState,
      ...safePersisted,
      theme: 'dark',
      graphSelectedCourseCode:
        typeof persisted.graphSelectedCourseCode === 'string' &&
        persisted.graphSelectedCourseCode
          ? persisted.graphSelectedCourseCode
          : 'MI1111E',
      storyBarOpen: persisted.storyBarOpen ?? true,
      courseIntroOpen: persisted.courseIntroOpen ?? false,
      practiceDrawerOpen: false,
      shortcutsModalOpen: false,
      completedChallengeIds:
        persisted.completedChallengeIds &&
        typeof persisted.completedChallengeIds === 'object'
          ? persisted.completedChallengeIds
          : {},
      mistakeProblemIds:
        persisted.mistakeProblemIds &&
        typeof persisted.mistakeProblemIds === 'object'
          ? persisted.mistakeProblemIds
          : {},
      sidebarOpen: isNarrow ? false : (persisted.sidebarOpen ?? currentState.sidebarOpen),
      activeWorkspaceTab: normalizeWorkspaceTab(persisted.activeWorkspaceTab),
      hoveredTermId: null,
      viewMode:
        persisted.viewMode === 'module' ||
        persisted.viewMode === 'overview' ||
        persisted.viewMode === 'graph' ||
        persisted.viewMode === 'exam' ||
        persisted.viewMode === 'sandbox'
          ? persisted.viewMode
          : 'overview',
    }
      },
    },
  ),
)
