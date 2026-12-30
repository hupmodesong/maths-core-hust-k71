import type { AppViewMode } from '../store/useAppStore'
import { ALL_MODULES, getModuleById, getModulesForCourse } from '../modules/registry'

export interface ParsedHashRoute {
  viewMode: AppViewMode
  courseCode?: string
  moduleId?: string
}

export function parseLocationHash(hash: string): ParsedHashRoute | null {
  const cleaned = hash.trim().replace(/^#\/?/, '').trim()
  if (!cleaned) return { viewMode: 'overview' }

  const lower = cleaned.toLowerCase()
  if (lower === 'overview' || lower === 'home') return { viewMode: 'overview' }
  if (lower === 'graph') return { viewMode: 'graph' }
  if (lower === 'exam') return { viewMode: 'exam' }
  if (lower === 'sandbox') return { viewMode: 'sandbox' }

  const parts = cleaned.split('/').filter(Boolean)
  if (parts.length >= 2) {
    const coursePart = parts[0].toUpperCase()
    const modPart = parts[1]
    const mod = getModuleById(modPart)
    if (mod) {
      return { viewMode: 'module', courseCode: mod.courseCode, moduleId: mod.id }
    }
    const courseMods = getModulesForCourse(coursePart)
    if (courseMods.length > 0) {
      return { viewMode: 'module', courseCode: coursePart, moduleId: courseMods[0].id }
    }
    return null
  }

  // Single segment: moduleId or courseCode
  const mod = getModuleById(parts[0])
  if (mod) {
    return { viewMode: 'module', courseCode: mod.courseCode, moduleId: mod.id }
  }
  const byCourse = getModulesForCourse(parts[0].toUpperCase())
  if (byCourse.length > 0) {
    return { viewMode: 'module', courseCode: byCourse[0].courseCode, moduleId: byCourse[0].id }
  }

  // Fallback exact match scan
  const found = ALL_MODULES.find((m) => m.id.toLowerCase() === lower)
  if (found) {
    return { viewMode: 'module', courseCode: found.courseCode, moduleId: found.id }
  }
  return null
}

export function buildLocationHash(
  viewMode: AppViewMode,
  courseCode: string,
  moduleId: string,
): string {
  if (viewMode === 'overview') return '#overview'
  if (viewMode === 'graph') return '#graph'
  if (viewMode === 'exam') return '#exam'
  if (viewMode === 'sandbox') return '#sandbox'
  return `#${courseCode}/${moduleId}`
}
