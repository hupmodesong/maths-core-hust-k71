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

export type ThemeMode = 'dark' | 'light'
export type SidebarGrouping = 'semester' | 'category'
export type InspectorTab = 'learn' | 'explore'

export interface SavedBookmark {
  id: string
  courseCode: string
  moduleId: string
  label: string
  createdAt: number
  payload: unknown
}

interface AppState {
  theme: ThemeMode
  beginnerMode: boolean
  sidebarGrouping: SidebarGrouping
  inspectorTab: InspectorTab
  inspectorCollapsed: boolean
  commandPaletteOpen: boolean
  activeCourseCode: string
  activeModuleId: string
  completedStepIds: Record<string, boolean>
  masteredFormulaIds: Record<string, boolean>
  bookmarks: SavedBookmark[]

  toggleTheme: () => void
  toggleBeginnerMode: () => void
  setSidebarGrouping: (grouping: SidebarGrouping) => void
  setInspectorTab: (tab: InspectorTab) => void
  toggleInspectorCollapsed: () => void
  setInspectorCollapsed: (collapsed: boolean) => void
  setCommandPaletteOpen: (open: boolean) => void
  selectCourse: (courseCode: string, defaultModuleId: string) => void
  selectModule: (moduleId: string) => void
  toggleGuidedStep: (stepId: string) => void
  markFormulaMastered: (moduleId: string, mastered?: boolean) => void
  addBookmark: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void
  removeBookmark: (id: string) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'dark',
      beginnerMode: true,
      sidebarGrouping: 'semester',
      inspectorTab: 'learn',
      inspectorCollapsed: false,
      commandPaletteOpen: false,
      activeCourseCode: 'MI1111E',
      activeModuleId: 'calculus-studio',
      completedStepIds: {},
      masteredFormulaIds: {},
      bookmarks: [],

      toggleTheme: () =>
        set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleBeginnerMode: () =>
        set((s) => ({ beginnerMode: !s.beginnerMode })),
      setSidebarGrouping: (sidebarGrouping) => set({ sidebarGrouping }),
      setInspectorTab: (inspectorTab) => set({ inspectorTab }),
      toggleInspectorCollapsed: () =>
        set((s) => ({ inspectorCollapsed: !s.inspectorCollapsed })),
      setInspectorCollapsed: (inspectorCollapsed) => set({ inspectorCollapsed }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      selectCourse: (activeCourseCode, activeModuleId) =>
        set({ activeCourseCode, activeModuleId }),
      selectModule: (activeModuleId) => set({ activeModuleId }),
      toggleGuidedStep: (stepId) =>
        set((s) => ({
          completedStepIds: {
            ...s.completedStepIds,
            [stepId]: !s.completedStepIds[stepId],
          },
        })),
      markFormulaMastered: (moduleId, mastered = true) =>
        set((s) => ({
          masteredFormulaIds: {
            ...s.masteredFormulaIds,
            [moduleId]: mastered,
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
            ...s.bookmarks,
          ].slice(0, 30),
        })),
      removeBookmark: (id) =>
        set((s) => ({
          bookmarks: s.bookmarks.filter((b) => b.id !== id),
        })),
    }),
    {
      name: 'maths_core_hust_k71_v2',
      storage: safeStorage,
      partialize: (s) => ({
        theme: s.theme,
        beginnerMode: s.beginnerMode,
        sidebarGrouping: s.sidebarGrouping,
        inspectorTab: s.inspectorTab,
        activeCourseCode: s.activeCourseCode,
        activeModuleId: s.activeModuleId,
        completedStepIds: s.completedStepIds,
        masteredFormulaIds: s.masteredFormulaIds,
        bookmarks: s.bookmarks,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<AppState>
        const rawTab = (persistedState as { inspectorTab?: string } | undefined)
          ?.inspectorTab
        const normalizedTab: InspectorTab =
          rawTab === 'explore' || rawTab === 'controls' ? 'explore' : 'learn'
        return {
          ...currentState,
          ...persisted,
          inspectorTab: normalizedTab,
        }
      },
    },
  ),
)
