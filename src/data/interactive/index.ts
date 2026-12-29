import type { ModuleInteractivePack } from '../../types/curriculum'
import { CALC1_PACKS } from './calc1Packs'
import { LINEAR_ALGEBRA_PACKS } from './linearAlgebraPacks'
import { CALC23_PACKS } from './calc23Packs'
import {
  SEM34_AND_EXTENDED_PACKS,
  SUPPLEMENTAL_CHALLENGES,
} from './sem34AndExtendedPacks'

const BASE_PACKS: Record<string, ModuleInteractivePack> = {
  ...CALC1_PACKS,
  ...LINEAR_ALGEBRA_PACKS,
  ...CALC23_PACKS,
  ...SEM34_AND_EXTENDED_PACKS,
}

for (const [modId, extraChallenge] of Object.entries(SUPPLEMENTAL_CHALLENGES)) {
  const existing = BASE_PACKS[modId]
  if (existing) {
    BASE_PACKS[modId] = {
      ...existing,
      challenges: [...(existing.challenges ?? []), extraChallenge],
    }
  }
}

export const INTERACTIVE_PACKS: Record<string, ModuleInteractivePack> = BASE_PACKS

export function getInteractivePack(moduleId: string): ModuleInteractivePack | undefined {
  return INTERACTIVE_PACKS[moduleId]
}
