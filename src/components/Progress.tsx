import tickOff from '../assets/art/tick-off.svg'
import tickOn from '../assets/art/tick-on.svg'
import { TOTAL } from '../mandalart/model'

export function Progress({ filled }: { filled: number }) {
  return (
    <div className="ticks" role="progressbar" aria-label="채운 루틴" aria-valuenow={filled} aria-valuemin={0} aria-valuemax={TOTAL}>
      {Array.from({ length: TOTAL }, (_, i) => (
        <img key={i} src={i < filled ? tickOn : tickOff} alt="" />
      ))}
    </div>
  )
}
