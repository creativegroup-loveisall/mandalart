import { useCallback, useEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react'
import boardArt from '../assets/art/board.svg'
import selectArt from '../assets/art/select.svg'
import { cellId, cellOrigin } from '../mandalart/layout'
import { getCell, nextEmpty, setCell, type CellRef, type Mandalart } from '../mandalart/model'
import { Cell } from './Cell'
import { SuggestCard } from './SuggestCard'

const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8]

interface Props {
  data: Mandalart
  readOnly: boolean
  onChange: (update: (m: Mandalart) => Mandalart) => void
}

const focusCell = (ref: CellRef | null) => {
  if (ref) document.getElementById(cellId(ref))?.focus()
}

export function Board({ data, readOnly, onChange }: Props) {
  const [selected, setSelected] = useState<CellRef | null>(null)
  const latest = useRef(data)
  useEffect(() => {
    latest.current = data
  }, [data])

  const edit = useCallback((ref: CellRef, value: string) => onChange((m) => setCell(m, ref, value)), [onChange])
  const advance = useCallback((ref: CellRef) => focusCell(nextEmpty(latest.current, ref)), [])

  const onFocus = (e: FocusEvent) => {
    const id = /^c(\d)-(\d)$/.exec(e.target.id)
    if (id) setSelected({ block: +id[1], cell: +id[2] })
  }
  const onBlur = (e: FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setSelected(null)
  }

  /** An empty cell takes the word; a filled one passes it on to the next empty cell. */
  const pick = (word: string) => {
    if (!selected) return
    const next = nextEmpty(data, selected)
    const isName = selected.block === 4 || selected.cell === 4
    const empty = !getCell(data, selected).trim()
    if (isName || empty) {
      edit(selected, word)
      focusCell((empty && next) || selected)
    } else if (next) {
      edit(next, word)
      focusCell(next)
    }
  }

  const active = readOnly ? null : selected
  const origin = active && cellOrigin(active)

  return (
    <section className="board" aria-label="만다라트" onFocus={onFocus} onBlur={onBlur}>
      <img className="board__art" src={boardArt} alt="" />
      {NINE.map((block) =>
        NINE.map((cell) => (
          <Cell
            key={`${block}-${cell}`}
            block={block}
            cell={cell}
            value={getCell(data, { block, cell })}
            readOnly={readOnly}
            onChange={edit}
            onEnter={advance}
          />
        )),
      )}
      {active && origin && (
        <>
          <img
            className={`board__select${active.block === 4 && active.cell === 4 ? ' board__select--goal' : ''}`}
            src={selectArt}
            alt=""
            style={{ '--x': origin.x, '--y': origin.y } as CSSProperties}
          />
          <SuggestCard key={cellId(active)} data={data} target={active} onPick={pick} />
        </>
      )}
    </section>
  )
}
