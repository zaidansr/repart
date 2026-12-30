import type { ProjectInstructions } from './types'
import { batch1 } from './batch1.ts'
import { batch2 } from './batch2.ts'
import { batch3 } from './batch3.ts'
import { batch4 } from './batch4.ts'

export const projectInstructions: Record<string, ProjectInstructions> = {
  ...batch1,
  ...batch2,
  ...batch3,
  ...batch4,
}
