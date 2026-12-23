import { memo, type CSSProperties, type KeyboardEvent } from 'react'
import { cellId, cellOrigin, textStyle } from '../mandalart/layout'
import { DEFAULT_AREAS, MAX_ACTION, MAX_AREA, cellKind, ringIndex, type CellRef } from '../mandalart/model'


interface Props {
  block: number
  cell: number
  value: string
  readOnly: boolean
  onChange: (ref: CellRef, value: string) => void
  onEnter: (ref: CellRef) => void
}

function CellImpl({ block, cell, value, readOnly, onChange, onEnter }: Props) {
  const ref = { block, cell }
  const kind = cellKind(ref)
  const { x, y } = cellOrigin(ref)
  const st = textStyle(ref, value)
  const style = { '--x': x, '--y': y, '--size': st.size, '--line': st.line } as CSSProperties
  const className = `cell cell--${kind} cell--${st.serif}`

  if (readOnly) {
    return (
      <div className={className} style={style}>
        <span className="cell__grow">
          <span className="cell__text">{value}</span>
        </span>
      </div>
    )
  }

  const area = kind === 'subgoal' ? ringIndex(cell) : ringIndex(block)
  const label =
    kind === 'goal' ? '가운데 목표' : kind === 'action' ? `${DEFAULT_AREAS[area]} 블록 루틴 ${ringIndex(cell) + 1}` : `영역 이름 ${area + 1}`
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter while composing Hangul only commits the syllable.
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      onEnter(ref)
    }
    if (e.key === 'Escape') e.currentTarget.blur()
  }

  return (
    <label className={className} style={style}>
      <span className="cell__grow">
        <span className="cell__text" aria-hidden="true">
          {value || ' '}
        </span>
        <textarea
          id={cellId(ref)}
          className="cell__text"
          aria-label={label}
          rows={1}
          value={value}
          maxLength={kind === 'action' ? MAX_ACTION : MAX_AREA}
          enterKeyHint="next"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onChange(ref, e.target.value.replace(/\n/g, ' '))}
          onKeyDown={onKeyDown}
        />
      </span>
    </label>
  )
}

export const Cell = memo(CellImpl)
