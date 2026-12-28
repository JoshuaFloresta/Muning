import type { PetConfig } from '../types/pet'

/**
 * Lightweight zero-asset Web Audio API synthesizer.
 * Includes cozy species-specific vocalizations, rhythmic looping sleep purr/snore,
 * wake-up chirp, roll whoosh, yarn bat swish, and treat crunch — all strictly honoring mute.
 */
class PetSoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private volume = 0.8
  private muted = false
  private sleepTimerId: number | null = null
  private sleeping = false

  setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015)
    }
  }

  getVolume(): number {
    return this.volume
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.015)
    }
    if (muted) {
      this.stopSleepLoop()
    }
  }

  private getOutput(ctx: AudioContext): AudioNode {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : this.volume
      this.masterGain.connect(ctx.destination)
    }
    return this.masterGain
  }

  get isMuted(): boolean {
    return this.muted
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /** Starts a gentle, cozy looping purr / sleepy snore while the pet is in `rest`. */
  startSleepLoop(soundType: PetConfig['soundType']) {
    if (this.sleeping) return
    this.sleeping = true

    const pulse = () => {
      if (!this.sleeping) return
      if (!this.muted) {
        this.playSleepBreath(soundType)
      }
      this.sleepTimerId = window.setTimeout(pulse, soundType === 'cat' ? 2900 : 3400)
    }

    // Gentle immediate inhale/purr after settling down
    this.sleepTimerId = window.setTimeout(pulse, 450)
  }

  /** Immediately silences the sleep purr loop when waking up or muting. */
  stopSleepLoop() {
    this.sleeping = false
    if (this.sleepTimerId !== null) {
      window.clearTimeout(this.sleepTimerId)
      this.sleepTimerId = null
    }
  }

  /** One soft inhale/exhale purr cycle (cats rumble cozily; dogs/hamsters/rabbits soft sigh). */
  playSleepBreath(soundType: PetConfig['soundType']) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    if (soundType === 'cat') {
      // Two-part cozy purr: soft warm inhale rumble + slightly deeper exhale rumble
      for (const [offset, freq, dur, peak] of [
        [0, 26, 1.15, 0.045],
        [1.25, 22, 1.3, 0.036],
      ] as const) {
        const t = now + offset
        const carrier = ctx.createOscillator()
        const mod = ctx.createOscillator()
        const modGain = ctx.createGain()
        const filter = ctx.createBiquadFilter()
        const gain = ctx.createGain()

        carrier.type = 'sawtooth'
        carrier.frequency.setValueAtTime(106, t)
        carrier.frequency.linearRampToValueAtTime(92, t + dur)

        mod.type = 'sine'
        mod.frequency.setValueAtTime(freq, t)
        modGain.gain.setValueAtTime(0.03, t)

        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(240, t)
        filter.Q.setValueAtTime(1.1, t)

        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(peak, t + dur * 0.35)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)

        mod.connect(modGain).connect(gain.gain)
        carrier.connect(filter).connect(gain).connect(this.getOutput(ctx))
        carrier.start(t)
        mod.start(t)
        carrier.stop(t + dur + 0.05)
        mod.stop(t + dur + 0.05)
      }
      return
    }

    if (soundType === 'hamster') {
      // Tiny cozy sleepy squeak-sigh
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(980, now)
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.24)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.018, now + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
      osc.connect(gain).connect(this.getOutput(ctx))
      osc.start(now)
      osc.stop(now + 0.3)
      return
    }

    // Soft filtered sleepy sigh / light puppy snore
    const bufferSize = Math.floor(ctx.sampleRate * 0.85)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(soundType === 'pug' ? 320 : 420, now)
    filter.Q.setValueAtTime(2.6, now)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.032, now + 0.25)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82)

    noise.connect(filter).connect(gain).connect(this.getOutput(ctx))
    noise.start(now)
    noise.stop(now + 0.85)
  }

  /** Soft happy wake-up chirp/mrrp when stirring out of rest */
  playWakeChirp(soundType: PetConfig['soundType']) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    const base = soundType === 'hamster' ? 1150 : soundType === 'cat' ? 420 : 280
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.14)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19)
    osc.connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    osc.stop(now + 0.21)
  }

  /** Cheeky lightweight OIIA-inspired melodic chirp burst on scroll spin */
  playRollWhoosh() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    // Tiny bouncy formant-like notes ("oo-ee-a-ee-a") — soft, cute, zero external assets
    const notes: readonly [number, number, number][] = [
      [0.0, 440, 0.06],
      [0.065, 622, 0.055],
      [0.125, 523, 0.06],
      [0.19, 698, 0.055],
      [0.25, 494, 0.08],
    ]
    for (const [offset, freq, dur] of notes) {
      const t = now + offset
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      osc.frequency.exponentialRampToValueAtTime(freq * 1.07, t + dur)
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(freq * 1.6, t)
      filter.Q.setValueAtTime(1.4, t)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.05, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(filter).connect(gain).connect(this.getOutput(ctx))
      osc.start(t)
      osc.stop(t + dur + 0.02)
    }
  }

  /** Happy tiny chime when eating a tossed treat */
  playTreatChime() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    for (const [offset, freq] of [
      [0, 660],
      [0.08, 880],
    ] as const) {
      const t = now + offset
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
      osc.connect(gain).connect(this.getOutput(ctx))
      osc.start(t)
      osc.stop(t + 0.18)
    }
  }

  playVoice(soundType: PetConfig['soundType'], pitchShift = 1) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    switch (soundType) {
      case 'cat':
        this.synthMeow(ctx, now, pitchShift)
        break
      case 'dog':
        this.synthBark(ctx, now, pitchShift)
        break
      case 'pug':
        this.synthPugArf(ctx, now, pitchShift)
        break
      case 'hamster':
        this.synthSqueak(ctx, now, pitchShift)
        break
      case 'rabbit':
        this.synthRabbitThump(ctx, now)
        break
    }
  }

  playTap(kind: 'soft' | 'bright' | 'pop' = 'soft') {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = kind === 'pop' ? 'triangle' : 'sine'
    const base = kind === 'bright' ? 540 : kind === 'pop' ? 420 : 320
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.055)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(kind === 'bright' ? 0.058 : 0.032, now + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)

    osc.connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    osc.stop(now + 0.085)
  }

  playPurr() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(112, now)
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(24, now)
    lfoGain.gain.setValueAtTime(0.028, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.05, now + 0.1)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56)

    lfo.connect(lfoGain).connect(gain.gain)
    osc.connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    lfo.start(now)
    osc.stop(now + 0.58)
    lfo.stop(now + 0.58)
  }

  playDizzy() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(540, now)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.46)

    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(15, now)
    lfoGain.gain.setValueAtTime(98, now)
    lfo.connect(lfoGain).connect(osc.frequency)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48)

    osc.connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    lfo.start(now)
    osc.stop(now + 0.5)
    lfo.stop(now + 0.5)
  }

  private synthMeow(ctx: AudioContext, now: number, pitch: number) {
    const osc = ctx.createOscillator()
    const harmonic = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    const hGain = ctx.createGain()

    osc.type = 'triangle'
    harmonic.type = 'sine'
    osc.frequency.setValueAtTime(520 * pitch, now)
    osc.frequency.exponentialRampToValueAtTime(920 * pitch, now + 0.12)
    osc.frequency.exponentialRampToValueAtTime(490 * pitch, now + 0.42)

    harmonic.frequency.setValueAtTime(1040 * pitch, now)
    harmonic.frequency.exponentialRampToValueAtTime(1650 * pitch, now + 0.12)
    harmonic.frequency.exponentialRampToValueAtTime(760 * pitch, now + 0.42)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1180, now)
    filter.Q.setValueAtTime(1.4, now)

    hGain.gain.setValueAtTime(0.28, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.065)
    gain.gain.setValueAtTime(0.115, now + 0.17)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46)

    osc.connect(filter)
    harmonic.connect(hGain).connect(filter)
    filter.connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    harmonic.start(now)
    osc.stop(now + 0.48)
    harmonic.stop(now + 0.48)
  }

  private synthBark(ctx: AudioContext, now: number, pitch: number) {
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.155
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(980, start)
      filter.frequency.exponentialRampToValueAtTime(310, start + 0.11)
      osc.frequency.setValueAtTime((i === 0 ? 315 : 355) * pitch, start)
      osc.frequency.exponentialRampToValueAtTime(165 * pitch, start + 0.1)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.016)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12)
      osc.connect(filter).connect(gain).connect(this.getOutput(ctx))
      osc.start(start)
      osc.stop(start + 0.13)
    }
  }

  private synthPugArf(ctx: AudioContext, now: number, pitch: number) {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(240 * pitch, now)
    osc.frequency.exponentialRampToValueAtTime(425 * pitch, now + 0.04)
    osc.frequency.exponentialRampToValueAtTime(170 * pitch, now + 0.14)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(680, now)
    filter.Q.setValueAtTime(2.2, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.125, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    osc.connect(filter).connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    osc.stop(now + 0.18)
  }

  private synthSqueak(ctx: AudioContext, now: number, pitch: number) {
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.105
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(1480 * pitch, start)
      osc.frequency.exponentialRampToValueAtTime(2380 * pitch, start + 0.045)
      osc.frequency.exponentialRampToValueAtTime(1740 * pitch, start + 0.085)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.072, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.095)
      osc.connect(gain).connect(this.getOutput(ctx))
      osc.start(start)
      osc.stop(start + 0.1)
    }
  }

  private synthRabbitThump(ctx: AudioContext, now: number) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(155, now)
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    osc.connect(gain).connect(this.getOutput(ctx))
    osc.start(now)
    osc.stop(now + 0.18)

    const chirp = ctx.createOscillator()
    const cGain = ctx.createGain()
    chirp.type = 'triangle'
    chirp.frequency.setValueAtTime(780, now + 0.1)
    chirp.frequency.exponentialRampToValueAtTime(1140, now + 0.19)
    cGain.gain.setValueAtTime(0.0001, now + 0.1)
    cGain.gain.exponentialRampToValueAtTime(0.045, now + 0.12)
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21)
    chirp.connect(cGain).connect(this.getOutput(ctx))
    chirp.start(now + 0.1)
    chirp.stop(now + 0.22)
  }
}

export const petSound = new PetSoundEngine()
