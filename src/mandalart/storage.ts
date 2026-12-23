import { emptyMandalart, filledCount, normalize, type Mandalart } from './model'

const KEY = 'yongdu-mandalart-2027'

/** The first version began with these names. A board nobody wrote on starts empty now. */
const OLD_AREAS = '일,건강,사람,식탁,배움,나 자신,돈,나눔'

export function clearOldAreas(m: Mandalart): Mandalart {
  const untouched = m.subGoals.join() === OLD_AREAS && filledCount(m) === 0
  return untouched ? { ...m, subGoals: emptyMandalart().subGoals } : m
}

export function load(): Mandalart {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? clearOldAreas(normalize(JSON.parse(raw))) : emptyMandalart()
  } catch {
    return emptyMandalart()
  }
}

export function save(m: Mandalart): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch {
    /* storage full or disabled: ignore */
  }
}
