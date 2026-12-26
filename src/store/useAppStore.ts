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
export type WorkspaceTab = 'learn' | 'practice' | 'materials'
export type AppViewMode = 'module' | 'overview'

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
  solvedProblemIds: Record<string, boolean>
  masteredFormulaIds: Record<string, boolean>
  studyNotes: Record<string, string>
  bookmarks: SavedBookmark[]
  activeCourseCode?: string
  activeModuleId?: string
}

interface AppState {
  /** Pure-black 3B1B studio is permanently dark. */
  theme: ThemeMode
  beginnerMode: boolean
  sidebarGrouping: SidebarGrouping
  sidebarOpen: boolean
  inspectorTab: InspectorTab
  inspectorCollapsed: boolean
  controlsDrawerOpen: boolean
  commandPaletteOpen: boolean
  activeWorkspaceTab: WorkspaceTab
  viewMode: AppViewMode
  activeCourseCode: string
  activeModuleId: string
  hoveredTermId: string | null
  completedStepIds: Record<string, boolean>
  solvedProblemIds: Record<string, boolean>
  masteredFormulaIds: Record<string, boolean>
  studyNotes: Record<string, string>
  bookmarks: SavedBookmark[]

  toggleTheme: () => void
  setTheme: (theme: ThemeMode) => void
  toggleBeginnerMode: () => void
  setSidebarGrouping: (grouping: SidebarGrouping) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setInspectorTab: (tab: InspectorTab) => void
  toggleInspectorCollapsed: () => void
  setInspectorCollapsed: (collapsed: boolean) => void
  toggleControlsDrawer: () => void
  setControlsDrawerOpen: (open: boolean) => void
  setCommandPaletteOpen: (open: boolean) => void
  setActiveWorkspaceTab: (tab: WorkspaceTab) => void
  setViewMode: (mode: AppViewMode) => void
  setHoveredTermId: (termId: string | null) => void
  selectCourse: (courseCode: string, defaultModuleId: string) => void
  selectModule: (moduleId: string) => void
  toggleGuidedStep: (stepId: string) => void
  markProblemSolved: (problemId: string, solved?: boolean) => void
  markFormulaMastered: (moduleId: string, mastered?: boolean) => void
  setStudyNote: (moduleId: string, note: string) => void
  addBookmark: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void
  removeBookmark: (id: string) => void
  exportProgressJson: () => string
  importProgressJson: (json: string) => { ok: boolean; error?: string }
}

function normalizeWorkspaceTab(raw?: string): WorkspaceTab {
  if (raw === 'practice' || raw === 'materials') return raw
  return 'learn'
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      beginnerMode: true,
      sidebarGrouping: 'semester',
      sidebarOpen: true,
      inspectorTab: 'learn',
      inspectorCollapsed: false,
      controlsDrawerOpen: true,
      commandPaletteOpen: false,
      activeWorkspaceTab: 'learn',
      viewMode: 'module',
      activeCourseCode: 'MI1111E',
      activeModuleId: 'limits-epsilon-delta',
      hoveredTermId: null,
      completedStepIds: {},
      solvedProblemIds: {},
      masteredFormulaIds: {},
      studyNotes: {},
      bookmarks: [],

      toggleTheme: () => set({ theme: 'dark' }),
      setTheme: () => set({ theme: 'dark' }),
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
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setActiveWorkspaceTab: (activeWorkspaceTab) => set({ activeWorkspaceTab }),
      setViewMode: (viewMode) => set({ viewMode }),
      setHoveredTermId: (hoveredTermId) => set({ hoveredTermId }),
      selectCourse: (activeCourseCode, activeModuleId) =>
        set({
          activeCourseCode,
          activeModuleId,
          hoveredTermId: null,
          viewMode: 'module',
          activeWorkspaceTab: 'learn',
        }),
      selectModule: (activeModuleId) =>
        set({
          activeModuleId,
          hoveredTermId: null,
          viewMode: 'module',
          activeWorkspaceTab: 'learn',
        }),
      toggleGuidedStep: (stepId) =>
        set((s) => ({
          completedStepIds: {
            ...s.completedStepIds,
            [stepId]: !s.completedStepIds[stepId],
          },
        })),
      markProblemSolved: (problemId, solved = true) =>
        set((s) => ({
          solvedProblemIds: {
            ...s.solvedProblemIds,
            [problemId]: solved,
          },
        })),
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
          solvedProblemIds: s.solvedProblemIds,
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
            solvedProblemIds:
              parsed.solvedProblemIds && typeof parsed.solvedProblemIds === 'object'
                ? { ...s.solvedProblemIds, ...parsed.solvedProblemIds }
                : s.solvedProblemIds,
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
        beginnerMode: s.beginnerMode,
        sidebarGrouping: s.sidebarGrouping,
        sidebarOpen: s.sidebarOpen,
        controlsDrawerOpen: s.controlsDrawerOpen,
        activeWorkspaceTab: s.activeWorkspaceTab,
        activeCourseCode: s.activeCourseCode,
        activeModuleId: s.activeModuleId,
        completedStepIds: s.completedStepIds,
        solvedProblemIds: s.solvedProblemIds,
        masteredFormulaIds: s.masteredFormulaIds,
        studyNotes: s.studyNotes,
        bookmarks: s.bookmarks,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<AppState> & {
          activeWorkspaceTab?: string
        }
        return {
          ...currentState,
          ...persisted,
          theme: 'dark',
          activeWorkspaceTab: normalizeWorkspaceTab(persisted.activeWorkspaceTab),
          hoveredTermId: null,
          viewMode: 'module',
        }
      },
    },
  ),
)
