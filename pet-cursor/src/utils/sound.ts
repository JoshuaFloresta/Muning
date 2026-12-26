import type { PetConfig } from '../types/pet'

/**
 * Lightweight zero-asset Web Audio API synthesizer.
 * Synthesizes expressive species-specific vocalizations and tactile foley
 * while strictly honoring the global mute toggle.
 */
class PetSoundEngine {
  private ctx: AudioContext | null = null
  private muted = false

  setMuted(muted: boolean) {
    this.muted = muted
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
    gain.gain.exponentialRampToValueAtTime(kind === 'bright' ? 0.06 : 0.032, now + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)

    osc.connect(gain).connect(ctx.destination)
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
    gain.gain.linearRampToValueAtTime(0.048, now + 0.1)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48)

    lfo.connect(lfoGain).connect(gain.gain)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    lfo.start(now)
    osc.stop(now + 0.5)
    lfo.stop(now + 0.5)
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

    osc.connect(gain).connect(ctx.destination)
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
    filter.connect(gain).connect(ctx.destination)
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

      osc.connect(filter).connect(gain).connect(ctx.destination)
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

    osc.connect(filter).connect(gain).connect(ctx.destination)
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

      osc.connect(gain).connect(ctx.destination)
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

    osc.connect(gain).connect(ctx.destination)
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
    chirp.connect(cGain).connect(ctx.destination)
    chirp.start(now + 0.1)
    chirp.stop(now + 0.22)
  }
}

export const petSound = new PetSoundEngine()
