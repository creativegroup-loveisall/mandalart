import { cellKind, type CellRef } from './model'

/** All sizes are design units: 1 unit = 1 px on the 1440 x 900 artboard. */
export const BLOCK_PITCH = 257
export const CELL = 81
/** Room for a routine inside a cell; keep in step with .cell__grow in index.css. */
export const TEXT_WIDTH = 68
/** Offset of the first cell inside board.svg (766 x 766). */
export const BOARD_INSET = 4.5
export const BOARD_SIZE = 766

export function cellOrigin({ block, cell }: CellRef): { x: number; y: number } {
  return {
    x: BOARD_INSET + (block % 3) * BLOCK_PITCH + (cell % 3) * CELL,
    y: BOARD_INSET + Math.floor(block / 3) * BLOCK_PITCH + Math.floor(cell / 3) * CELL,
  }
}

export interface TextStyle {
  size: number
  line: number
  serif: 'label' | 'body'
}

/** Text size for a cell: labels as in the design, long routines step down so they fit. */
export function textStyle(ref: CellRef, text: string): TextStyle {
  const n = text.trim().length
  const kind = cellKind(ref)
  if (kind === 'action') {
    if (n <= 13) return { size: 14, line: 19, serif: 'body' }
    if (n <= 17) return { size: 12.5, line: 17, serif: 'body' }
    return { size: 11.5, line: 15.5, serif: 'body' }
  }
  if (kind === 'goal') {
    const size = n <= 2 ? 30 : n === 3 ? 23 : n === 4 ? 17.5 : 14.5
    return { size, line: size * 1.2, serif: 'label' }
  }
  const base = kind === 'subgoal' ? 22 : 24
  const size = n <= 2 ? base : n === 3 ? 20 : n === 4 ? 17 : 14.5
  return { size, line: size * 1.2, serif: 'label' }
}

/** Break at spaces, and inside a word only when the word alone is too wide. */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.trim().split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word
    if (measure(joined) <= maxWidth) {
      line = joined
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const ch of word) {
      if (line && measure(line + ch) > maxWidth) {
        lines.push(line)
        line = ''
      }
      line += ch
    }
  }
  if (line) lines.push(line)
  return lines
}

/** DOM id of a cell's text field. */
export const cellId = ({ block, cell }: CellRef) => `c${block}-${cell}`
