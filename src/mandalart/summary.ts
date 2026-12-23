import { goalName, type Mandalart } from './model'

/** Pick the particle that fits the last syllable: josa('물', '을', '를') -> '물을'. */
export function josa(word: string, withFinal: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  const hasFinal = code >= 0 && code < 11172 ? code % 28 !== 0 : /[013678LMNlmn]$/.test(word)
  return word + (hasFinal ? withFinal : without)
}

/** The slogan in pieces, so that the goal can be printed in red. */
export function slogan(m: Mandalart): [string, string, string] {
  return ['27년은 양처럼 천천히, 그리고 꾸준히', goalName(m), '에 다가가기']
}

/** The goal as a pet name: 사랑 -> 사랑이, 용기 -> 용기. */
export function petName(goal: string): string {
  return josa(goal, '이', '')
}

export interface AreaSummary {
  area: string
  /** The first routine of the area. */
  first: string
  /** How many more there are. */
  more: number
}

/** One entry for every area that has a routine. */
export function summarize(m: Mandalart): AreaSummary[] {
  return m.actions.flatMap((row, i) => {
    const routines = row.map((a) => a.trim()).filter(Boolean)
    return routines.length
      ? [{ area: m.subGoals[i].trim() || `영역 ${i + 1}`, first: routines[0], more: routines.length - 1 }]
      : []
  })
}
