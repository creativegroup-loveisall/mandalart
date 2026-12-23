import { emptyMandalart, normalize, type Mandalart } from './model'

const KEY = 'yongdu-mandalart-2027'

export function load(): Mandalart {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? normalize(JSON.parse(raw)) : emptyMandalart()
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
