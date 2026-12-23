/**
 * Mandalart data model.
 *
 * The board is a 9x9 grid made of 9 blocks of 3x3 cells.
 * - Block 4 (the middle block) holds the goal in its center (사랑 to begin with)
 *   and the 8 areas around it, empty to begin with.
 * - Each outer block mirrors one area in its center and holds
 *   8 routines around it.
 */
export const CENTER = 4
export const LOVE = '사랑'
/** Goal and area names. */
export const MAX_AREA = 6
export const MAX_ACTION = 20

export interface Mandalart {
  goal: string
  subGoals: string[] // length 8
  actions: string[][] // 8 x 8
}

/** Map a block/cell position (0..8, skipping CENTER) to a ring index (0..7). */
export function ringIndex(pos: number): number {
  return pos < CENTER ? pos : pos - 1
}

/** Inverse of ringIndex. */
export function ringPosition(index: number): number {
  return index < CENTER ? index : index + 1
}

export function emptyMandalart(): Mandalart {
  return {
    goal: LOVE,
    subGoals: Array<string>(8).fill(''),
    actions: Array.from({ length: 8 }, () => Array<string>(8).fill('')),
  }
}

export type CellKind = 'goal' | 'subgoal' | 'subgoal-mirror' | 'action'

export interface CellRef {
  block: number
  cell: number
}

export function cellKind({ block, cell }: CellRef): CellKind {
  if (block === CENTER) return cell === CENTER ? 'goal' : 'subgoal'
  return cell === CENTER ? 'subgoal-mirror' : 'action'
}

export function getCell(m: Mandalart, ref: CellRef): string {
  switch (cellKind(ref)) {
    case 'goal':
      return m.goal
    case 'subgoal':
      return m.subGoals[ringIndex(ref.cell)]
    case 'subgoal-mirror':
      return m.subGoals[ringIndex(ref.block)]
    case 'action':
      return m.actions[ringIndex(ref.block)][ringIndex(ref.cell)]
  }
}

/** Returns a new Mandalart with the cell updated (area mirrors stay in sync). */
export function setCell(m: Mandalart, ref: CellRef, value: string): Mandalart {
  const kind = cellKind(ref)
  const next = structuredClone(m)
  if (kind === 'goal') next.goal = value
  else if (kind === 'subgoal') next.subGoals[ringIndex(ref.cell)] = value
  else if (kind === 'subgoal-mirror') next.subGoals[ringIndex(ref.block)] = value
  else next.actions[ringIndex(ref.block)][ringIndex(ref.cell)] = value
  return next
}

/** The goal for use in sentences; a blank one reads as 사랑. */
export function goalName(m: Mandalart): string {
  return m.goal.trim() || LOVE
}

/** The next empty routine (or area name, in the middle block) after `ref`, wrapping around. */
export function nextEmpty(m: Mandalart, ref: CellRef): CellRef | null {
  const kind = cellKind(ref)
  if (kind !== 'action' && kind !== 'subgoal') return null
  const row = kind === 'subgoal' ? m.subGoals : m.actions[ringIndex(ref.block)]
  const from = ringIndex(ref.cell)
  for (let step = 1; step < 8; step++) {
    const i = (from + step) % 8
    if (!row[i].trim()) return { block: ref.block, cell: ringPosition(i) }
  }
  return null
}

export const TOTAL = 64

export function filledCount(m: Mandalart): number {
  return m.actions.flat().filter((a) => a.trim()).length
}

/** Defensive normalisation for data coming from storage or a shared link. */
export function normalize(raw: unknown): Mandalart {
  const base = emptyMandalart()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<Mandalart>
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').slice(0, max) : '')
  if (typeof r.goal === 'string') base.goal = str(r.goal, MAX_AREA)
  for (let i = 0; i < 8; i++) {
    if (typeof r.subGoals?.[i] === 'string') base.subGoals[i] = str(r.subGoals[i], MAX_AREA)
    for (let j = 0; j < 8; j++) base.actions[i][j] = str(r.actions?.[i]?.[j], MAX_ACTION)
  }
  return base
}
