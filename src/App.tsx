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
    setViewMode,
    selectCourse,
  } = useAppStore()
  const didInitHashRef = useRef(false)

  useEffect(() => {
    document.documentElement.dataset.theme = 'dark'
  }, [])

  // Apply URL hash route on mount and on hashchange
  useEffect(() => {
    const applyHash = () => {
      const parsed = parseLocationHash(window.location.hash)
      if (!parsed) return
      if (parsed.viewMode === 'module' && parsed.courseCode && parsed.moduleId) {
        selectCourse(parsed.courseCode, parsed.moduleId)
      } else {
        setViewMode(parsed.viewMode)
      }
    }
    if (!didInitHashRef.current) {
      didInitHashRef.current = true
      applyHash()
    }
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [selectCourse, setViewMode])

  // Keep URL hash synchronized with current view/module
  useEffect(() => {
    const nextHash = buildLocationHash(viewMode, activeCourseCode, activeModuleId)
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash)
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
        </main>
      </div>
      <CommandPalette />
      <ShortcutsModal />
    </div>
  )
}

export default App
