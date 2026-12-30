import React, { useEffect, useRef } from 'react'
import { useAppStore } from './store/useAppStore'
import { TopCourseBar } from './components/layout/TopCourseBar'
import { CurriculumSidebar } from './components/layout/CurriculumSidebar'
import { CommandPalette } from './components/layout/CommandPalette'
import { ShortcutsModal } from './components/layout/ShortcutsModal'
import { ConceptLayout } from './components/layout/ConceptLayout'
import { CourseOverviewDashboard } from './components/layout/CourseOverviewDashboard'
import { KnowledgeGraphView } from './components/workspace/KnowledgeGraphView'
import { ExamSimulatorView } from './components/workspace/ExamSimulatorView'
import { MathSandboxView } from './components/workspace/MathSandboxView'
import { ALL_MODULES, getModuleById, getModulesForCourse } from './modules/registry'
import { buildLocationHash, parseLocationHash } from './utils/urlSync'

export const App: React.FC = () => {
  const {
    activeCourseCode,
    activeModuleId,
    viewMode,
    applyRouteSnapshot,
  } = useAppStore()
  const didInitHashRef = useRef(false)
  const lastBrowserHashRef = useRef<string | null>(null)
  const pendingInitialHashRef = useRef<string | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = 'dark'
  }, [])

  // Apply URL hash route on mount and on browser Back/Forward
  useEffect(() => {
    const applyHash = (fromBrowser: boolean) => {
      const parsed = parseLocationHash(window.location.hash)
      if (!parsed) return
      const targetHash = buildLocationHash(
        parsed.viewMode,
        parsed.courseCode ?? useAppStore.getState().activeCourseCode,
        parsed.moduleId ?? useAppStore.getState().activeModuleId,
      )
      const st = useAppStore.getState()
      const currentHash = buildLocationHash(st.viewMode, st.activeCourseCode, st.activeModuleId)
      if (fromBrowser) {
        if (targetHash === currentHash) {
          // Already on this route (e.g., duplicate hashchange after popstate)
          lastBrowserHashRef.current = targetHash
          return
        }
        lastBrowserHashRef.current = targetHash
      } else {
        pendingInitialHashRef.current = targetHash
      }

      if (parsed.viewMode === 'module' && parsed.courseCode && parsed.moduleId) {
        applyRouteSnapshot(
          {
            viewMode: 'module',
            courseCode: parsed.courseCode,
            moduleId: parsed.moduleId,
            workspaceTab: 'learn',
          },
          false,
        )
      } else {
        applyRouteSnapshot({ viewMode: parsed.viewMode }, false)
      }
    }

    if (!didInitHashRef.current) {
      didInitHashRef.current = true
      applyHash(false)
    }

    const onBrowserNav = () => applyHash(true)
    window.addEventListener('popstate', onBrowserNav)
    window.addEventListener('hashchange', onBrowserNav)
    return () => {
      window.removeEventListener('popstate', onBrowserNav)
      window.removeEventListener('hashchange', onBrowserNav)
    }
  }, [applyRouteSnapshot])

  // Keep URL hash synchronized with pushState without phantom #overview entries
  useEffect(() => {
    const nextHash = buildLocationHash(viewMode, activeCourseCode, activeModuleId)

    // Wait for initial deep-link hash snapshot to flush before writing history
    if (pendingInitialHashRef.current !== null) {
      if (nextHash !== pendingInitialHashRef.current) return
      pendingInitialHashRef.current = null
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash)
      }
      return
    }

    if (lastBrowserHashRef.current === nextHash) {
      lastBrowserHashRef.current = null
      return
    }
    lastBrowserHashRef.current = null

    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
  }, [viewMode, activeCourseCode, activeModuleId])

  const activeModule =
    getModuleById(activeModuleId) ??
    getModulesForCourse(activeCourseCode)[0] ??
    ALL_MODULES[0]

  return (
    <div
      className="h-dvh w-full flex overflow-hidden"
      style={{
        backgroundColor: '#000000',
        color: '#ffffff',
      }}
    >
      <CurriculumSidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopCourseBar />
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div
            key={viewMode}
            className="flex-1 min-h-0 flex flex-col overflow-hidden anim-view-enter"
          >
            {viewMode === 'overview' ? (
              <CourseOverviewDashboard />
            ) : viewMode === 'graph' ? (
              <KnowledgeGraphView />
            ) : viewMode === 'exam' ? (
              <ExamSimulatorView />
            ) : viewMode === 'sandbox' ? (
              <MathSandboxView />
            ) : (
              <ConceptLayout module={activeModule} />
            )}
          </div>
        </main>
      </div>
      <CommandPalette />
      <ShortcutsModal />
    </div>
  )
}

export default App
