// Tiny synth blips for the game, made on the fly with Web Audio.
const SOUNDS = {
  jump: ['square', 420, 700, 0.09, 0.035],
  dash: ['sawtooth', 260, 90, 0.15, 0.03],
  hit: ['square', 200, 50, 0.15, 0.05],
  pick: ['triangle', 900, 1500, 0.1, 0.05],
  hurt: ['sawtooth', 320, 110, 0.24, 0.045],
  land: ['triangle', 150, 90, 0.05, 0.03],
  save: ['triangle', 520, 1040, 0.3, 0.045],
  power: ['square', 300, 1200, 0.5, 0.035],
  brk: ['square', 120, 40, 0.14, 0.045],
  kill: ['square', 500, 80, 0.2, 0.04],
}

export function createAudio() {
  let ctx = null
  let muted = false
  const context = () => {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = ctx || (AC ? new AC() : null)
    return ctx
  }
  return {
    play(type) {
      if (muted) return
      try {
        const ac = context()
        if (!ac) return
        const [wave, from, to, len, vol] = SOUNDS[type]
        const t = ac.currentTime
        const o = ac.createOscillator()
        const gain = ac.createGain()
        o.type = wave
        o.frequency.setValueAtTime(from, t)
        o.frequency.exponentialRampToValueAtTime(to, t + len)
        gain.gain.setValueAtTime(vol, t)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
        o.connect(gain).connect(ac.destination)
        o.start(t)
        o.stop(t + len + 0.02)
      } catch {
        // no sound is fine
      }
    },
    // Browsers only allow audio after a user gesture, so start() calls this.
    resume() {
      try {
        context()?.resume()
      } catch {
        // no sound is fine
      }
    },
    setMuted(value) {
      muted = value
    },
    close() {
      ctx?.close?.()
      ctx = null
    },
  }
}
