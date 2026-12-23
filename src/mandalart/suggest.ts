import { AREA_NAMES, AREA_WORDS, GOAL_WORDS, NEXT_STEPS, TOPIC_WORDS } from './keywords'
import { cellKind, getCell, ringIndex, type CellRef, type Mandalart } from './model'

/** Topic lookup. One-letter topics (일, 돈, 책…) must match the whole text, so 일기 is not 일. */
function topicWords(text: string): string[] | undefined {
  const keys = Object.keys(TOPIC_WORDS)
    .filter((k) => (k.length === 1 ? text === k : text.includes(k)))
    .sort((a, b) => b.length - a.length)
  return keys.length ? TOPIC_WORDS[keys[0]] : undefined
}

/** Words to offer for a cell, best first. Empty when there is nothing useful to add. */
export function suggest(m: Mandalart, ref: CellRef): string[] {
  const kind = cellKind(ref)
  if (kind === 'goal') return GOAL_WORDS.filter((w) => w !== m.goal.trim())
  if (kind !== 'action') return AREA_NAMES.filter((w) => !m.subGoals.includes(w))

  const row = m.actions[ringIndex(ref.block)]
  const value = getCell(m, ref).trim()
  const area = m.subGoals[ringIndex(ref.block)].trim()
  const words = value
    ? (NEXT_STEPS[value] ?? topicWords(value) ?? [])
    : (AREA_WORDS[area] ?? topicWords(area) ?? Object.values(AREA_WORDS).map((list) => list[0]))
  return words.filter((w) => !row.includes(w))
}
