import type { ModuleInteractivePack } from '../../types/curriculum'
import { CALC1_PACKS } from './calc1Packs'
import { LINEAR_ALGEBRA_PACKS } from './linearAlgebraPacks'
import { CALC23_PACKS } from './calc23Packs'

export const INTERACTIVE_PACKS: Record<string, ModuleInteractivePack> = {
  ...CALC1_PACKS,
  ...LINEAR_ALGEBRA_PACKS,
  ...CALC23_PACKS,
}

export function getInteractivePack(moduleId: string): ModuleInteractivePack | undefined {
  return INTERACTIVE_PACKS[moduleId]
}
