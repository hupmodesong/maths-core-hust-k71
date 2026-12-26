import React, { useEffect } from 'react'
import { useAppStore } from './store/useAppStore'
import { TopCourseBar } from './components/layout/TopCourseBar'
import { CurriculumSidebar } from './components/layout/CurriculumSidebar'
import { CommandPalette } from './components/layout/CommandPalette'
import { ConceptLayout } from './components/layout/ConceptLayout'
import { CourseOverviewDashboard } from './components/layout/CourseOverviewDashboard'
import { ALL_MODULES, getModuleById, getModulesForCourse } from './modules/registry'

export const App: React.FC = () => {
  const { theme, activeCourseCode, activeModuleId, viewMode } = useAppStore()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const activeModule =
    getModuleById(activeModuleId) ??
    getModulesForCourse(activeCourseCode)[0] ??
    ALL_MODULES[0]

  return (
    <div
      className="h-screen w-screen flex overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--fg-primary)',
      }}
    >
      <CurriculumSidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopCourseBar />
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {viewMode === 'overview' ? (
            <CourseOverviewDashboard />
          ) : (
            <ConceptLayout module={activeModule} />
          )}
        </main>
      </div>
      <CommandPalette />
    </div>
  )
}

export default App
