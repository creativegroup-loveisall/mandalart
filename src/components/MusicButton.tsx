import { useEffect, useRef, useState } from 'react'
import music from '../assets/music.mp3'
import { Player } from '../mandalart/player'

const player = new Player(music)

const OFF_KEY = 'yongdu-mandalart-music-off'
const GESTURES = ['pointerdown', 'pointerup', 'keydown'] as const

function wasTurnedOff(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) !== null
  } catch {
    return false
  }
}

function remember(off: boolean) {
  try {
    if (off) localStorage.setItem(OFF_KEY, '1')
    else localStorage.removeItem(OFF_KEY)
  } catch {
    // Private windows may refuse storage; the music still works.
  }
}

/**
 * Background music. It starts by itself when the page opens, or, where the browser
 * blocks that, at the first tap or key. Someone who turned it off is left in peace.
 */
export function MusicButton() {
  const [on, setOn] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const waiting = useRef(!wasTurnedOff())

  useEffect(() => {
    if (!waiting.current) return
    const start = (event?: Event) => {
      // The button decides for itself, or its own tap would turn the music on and off again.
      if (!waiting.current || document.hidden || button.current?.contains(event?.target as Node)) return
      player.play().then(
        (playing) => {
          if (!waiting.current) return
          waiting.current = false
          setOn(playing)
        },
        () => {},
      )
    }
    start()
    GESTURES.forEach((g) => window.addEventListener(g, start, true))
    document.addEventListener('visibilitychange', start)
    return () => {
      GESTURES.forEach((g) => window.removeEventListener(g, start, true))
      document.removeEventListener('visibilitychange', start)
    }
  }, [])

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
    waiting.current = false
    remember(on)
    setOn(!on)
    if (on) player.pause()
    else player.play().catch(() => setOn(false))
  }

  return (
    <button
      ref={button}
      type="button"
      className="music"
      aria-label="배경 음악"
      aria-pressed={on}
      onClick={toggle}
    >
      <span className="music__bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="music__label">{on ? '음악 끄기' : '음악 켜기'}</span>
    </button>
  )
}
