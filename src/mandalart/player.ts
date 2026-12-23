/**
 * Plays one track in a gapless loop. The first time round starts at the very beginning;
 * after that only the part between the loop points repeats. Both belong to music.mp3,
 * so a new track needs new numbers here (in seconds).
 */
const LOOP_START = 2.5
const LOOP_END = 32.5
const VOLUME = 0.42
const FADE_IN = 1.2
const FADE_OUT = 0.4

export class Player {
  private readonly url: string
  private context?: AudioContext
  private gain?: GainNode
  private loading?: Promise<void>
  private playing = false
  private stopTimer = 0

  constructor(url: string) {
    this.url = url
  }

  /**
   * Resolves once sound is running, with whether it is still wanted by then. Where the
   * browser blocks autoplay, that is only after a call made straight from a tap or a key.
   */
  async play(): Promise<boolean> {
    this.playing = true
    clearTimeout(this.stopTimer)
    this.context ??= new AudioContext()
    const resumed = this.context.resume()
    this.loading ??= this.load(this.context).catch((error) => {
      this.loading = undefined
      throw error
    })
    await Promise.all([resumed, this.loading])
    if (this.playing) this.fade(VOLUME, FADE_IN)
    return this.playing
  }

  /** Fades out and holds the place, so the next play() goes on from there. */
  pause() {
    this.playing = false
    this.fade(0, FADE_OUT)
    clearTimeout(this.stopTimer)
    this.stopTimer = window.setTimeout(() => this.context?.suspend(), FADE_OUT * 1000 + 50)
  }

  private async load(context: AudioContext) {
    const response = await fetch(this.url)
    if (!response.ok) throw new Error(`music: ${response.status}`)
    const buffer = await context.decodeAudioData(await response.arrayBuffer())
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.gain.connect(context.destination)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopStart = LOOP_START
    source.loopEnd = LOOP_END
    source.connect(this.gain)
    source.start()
  }

  private fade(to: number, seconds: number) {
    if (!this.context || !this.gain) return
    const now = this.context.currentTime
    const { gain } = this.gain
    const from = gain.value
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(from, now)
    gain.linearRampToValueAtTime(to, now + seconds)
  }
}
