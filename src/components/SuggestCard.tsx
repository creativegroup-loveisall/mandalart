import { useState, type CSSProperties } from 'react'
import { BOARD_SIZE, CELL, cellOrigin } from '../mandalart/layout'
import { getCell, type CellRef, type Mandalart } from '../mandalart/model'
import { suggest } from '../mandalart/suggest'

const PAGE = 3

interface Props {
  data: Mandalart
  target: CellRef
  onPick: (word: string) => void
}

/** Suggested words, hanging off the selected cell. */
export function SuggestCard({ data, target, onPick }: Props) {
  const [page, setPage] = useState(0)
  const words = suggest(data, target)
  if (!words.length) return null

  const shown = Array.from({ length: Math.min(PAGE, words.length) }, (_, i) => words[(page * PAGE + i) % words.length])
  const { x, y } = cellOrigin(target)
  const center = x + CELL / 2
  const above = target.block > 5 && target.cell > 2
  const fromRight = center > BOARD_SIZE / 2
  // The card keeps clear of the board edges; the pointer stays on the cell.
  const edge = fromRight ? Math.max(4, BOARD_SIZE - center - 135) : Math.max(4, center - 160)
  const style = {
    '--edge': edge,
    '--tip': (fromRight ? BOARD_SIZE - center : center) - edge,
    '--y': above ? BOARD_SIZE - y + 9 : y + CELL + 9,
  } as CSSProperties

  return (
    <div
      className={`card ${above ? 'card--above' : 'card--below'} ${fromRight ? 'card--right' : 'card--left'}`}
      style={style}
      role="group"
      aria-label="추천 단어"
      // Keep the cursor in the cell while a word is pressed.
      onMouseDown={(e) => e.preventDefault()}
    >
      <p className="card__now">{getCell(data, target) || '추천 단어를 고르거나 직접 적어 보세요'}</p>
      <div className="card__words">
        {shown.map((w) => (
          <button key={w} type="button" className="link" onClick={() => onPick(w)}>
            {w}
          </button>
        ))}
        {words.length > PAGE && (
          <button type="button" className="more" onClick={() => setPage((p) => p + 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13.2 9.2a5.4 5.4 0 1 1-1.3-5M13.6 1.4v3.4h-3.4" />
            </svg>
            다른 키워드
          </button>
        )}
      </div>
    </div>
  )
}
