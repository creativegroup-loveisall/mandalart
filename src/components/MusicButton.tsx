import { useEffect, useState } from 'react'
import music from '../assets/music.mp3'
import { Player } from '../mandalart/player'

const player = new Player(music)

/** Turns the background track on and off. It starts off: browsers block sound until a tap. */
export function MusicButton() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!on) return
    // No sound from a tab nobody is looking at.
    const onVisibility = () => {
      if (document.hidden) player.pause()
      else player.play().catch(() => setOn(false))
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [on])

  const toggle = () => {
    setOn(!on)
    if (on) player.pause()
    else player.play().catch(() => setOn(false))
  }

  return (
    <button type="button" className="music" aria-label="배경 음악" aria-pressed={on} onClick={toggle}>
      <span className="music__bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="music__label">{on ? '음악 끄기' : '음악 켜기'}</span>
    </button>
  )
}
