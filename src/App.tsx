import React, { useEffect } from 'react'
import { useAppStore } from './store/useAppStore'
import { TopCourseBar } from './components/layout/TopCourseBar'
import { CommandPalette } from './components/layout/CommandPalette'
import { ConceptLayout } from './components/layout/ConceptLayout'
import { ALL_MODULES, getModuleById, getModulesForCourse } from './modules/registry'

export const App: React.FC = () => {
  const { theme, activeCourseCode, activeModuleId } = useAppStore()

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') {
      root.classList.add('light')
    } else {
      root.classList.remove('light')
    }
  }, [theme])

  const activeModule =
    getModuleById(activeModuleId) ??
    getModulesForCourse(activeCourseCode)[0] ??
    ALL_MODULES[0]

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--fg-primary)',
      }}
    >
      <TopCourseBar />
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <ConceptLayout module={activeModule} />
      </main>
      <CommandPalette />
    </div>
  )
}

export default App
