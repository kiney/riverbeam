// An original 32-bar piano piece in D. The four chord tones are bass and
// three inner voices. Melody entries are [beat, MIDI pitch] within the bar.
const D = [38, 57, 62, 66]
const G = [43, 55, 59, 62]
const Bm = [47, 54, 57, 62]
const A = [45, 52, 59, 61]
const DOverFSharp = [42, 57, 62, 64]
const Em = [40, 55, 59, 62]
const FSharpMinor = [42, 52, 57, 61]
const Asus = [45, 52, 57, 62]
const beat = 60 / 66
type Bar = [number[], ...[number, number][]]
const score: Bar[] = [
  [D, [0.06, 69], [1.55, 66], [2, 64]],
  [G, [0, 62], [2.55, 64]],
  [Bm, [0, 66], [1, 69], [3, 71]],
  [A, [0, 69]],
  [DOverFSharp, [1, 64], [1.55, 66], [2, 69]],
  [G, [0, 71], [2.55, 69], [3, 67]],
  [Em, [0, 66], [2, 64]],
  [Asus],
  [D, [0, 69], [1.55, 66], [2, 64], [3.55, 62]],
  [G, [1, 64], [2, 67]],
  [Bm, [0, 71], [1.55, 69], [2, 66]],
  [FSharpMinor, [1, 64]],
  [G, [0, 62], [2, 59]],
  [DOverFSharp, [0, 57], [2.55, 62]],
  [Em, [0, 64], [2.55, 66], [3, 67]],
  [A, [0, 64]],
  [Bm, [1.55, 69], [2, 71], [3, 74]],
  [G, [0, 76], [1.55, 74], [2, 71]],
  [D, [0, 69], [2.55, 66]],
  [A, [0, 64], [3, 69]],
  [Bm, [0, 71], [1.55, 73], [2, 74]],
  [G, [1, 71], [2, 69]],
  [Em, [0, 67], [2, 64]],
  [Asus],
  [G, [0, 71], [1.55, 69], [2, 67]],
  [DOverFSharp, [0, 66], [3, 64]],
  [Em, [0, 62], [2, 59]],
  [A, [1.55, 61], [2, 64]],
  [Bm, [0, 66], [2, 69]],
  [G, [0, 67], [1.55, 66], [2, 64]],
  [D, [0, 62]],
  [D],
]

// A short stereo room tail. The dry instruments and the room both feed
// the music fader, so switching to effects only also fades the last echoes.
function room(a: BaseAudioContext, output: GainNode) {
  const reverb = a.createConvolver()
  const impulse = a.createBuffer(2, Math.floor(1.8 * a.sampleRate), a.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    let low = 0
    for (let i = Math.floor(0.022 * a.sampleRate); i < data.length; i++) {
      low += 0.25 * (Math.random() * 2 - 1 - low)
      data[i] = low * (1 - i / data.length) ** 4
    }
  }
  reverb.buffer = impulse
  const wet = a.createGain()
  wet.gain.value = 0.22
  reverb.connect(wet).connect(output)
  return reverb
}

export class Music {
  private piano: PeriodicWave
  private pad: PeriodicWave
  private mix: GainNode
  private output: GainNode
  private next = 0
  private bar = 0
  private playing = false

  constructor(
    private audio: BaseAudioContext,
    master: GainNode,
  ) {
    const wave = (...partials: number[]) =>
      audio.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]))
    this.piano = wave(1, 0.32, 0.14, 0.055, 0.035, 0.01)
    this.pad = wave(1, 0.14, 0.04)
    this.output = audio.createGain()
    this.output.gain.value = 0
    this.output.connect(master)
    this.mix = audio.createGain()
    this.mix.connect(this.output)
    this.mix.connect(room(audio, this.output))
  }

  play(enabled: boolean) {
    if (this.playing === enabled) return
    this.playing = enabled
    this.output.gain.setTargetAtTime(enabled ? 1 : 0, this.audio.currentTime, enabled ? 0.12 : 0.045)
    this.update()
  }

  // Schedule ahead on the audio clock. Simulation speed and frame rate
  // never change the tempo. Skip elapsed time when returning from another tab.
  update() {
    const now = this.audio.currentTime
    if (!this.playing || this.next > now + 1.2) return
    const t = Math.max(this.next, now + 0.03)
    const [chord, ...melody] = score[this.bar % score.length]
    const [bass, low, middle, high] = chord
    const pass = Math.floor(this.bar / score.length) % 3
    const quiet = this.bar % 8 === 7 || (pass === 1 && this.bar % 8 < 4)
    this.note(bass, t, 0.022, 4.7, -0.08)
    this.note(low, t + 0.07, 0.009, 5.3, -0.45, true)
    this.note(high, t + 0.13, 0.008, 5.1, 0.45, true)
    if (!quiet) {
      this.note(middle, t + 0.53 * beat, 0.013, 2.8, -0.24)
      this.note(pass === 2 ? high : low, t + 2.04 * beat, 0.011, 2.6, 0.18)
      if (this.bar % 2 === 0) this.note(middle, t + 3.05 * beat, 0.008, 2, -0.2)
    }
    if (!quiet || pass !== 1) {
      for (const [offset, pitch] of melody) {
        const level = offset % 1 ? 0.019 : 0.026
        this.note(pitch, t + offset * beat, pitch > 71 ? level * 0.8 : level, 3.4, 0.12)
      }
    }
    this.bar++
    this.next = t + 4 * beat
  }

  private note(pitch: number, time: number, volume: number, length: number, pan: number, pad = false) {
    const tone = this.audio.createOscillator()
    tone.setPeriodicWave(pad ? this.pad : this.piano)
    tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
    if (pad) tone.detune.value = pan * 7
    const envelope = this.audio.createGain()
    const gain = envelope.gain
    gain.setValueAtTime(0, time)
    gain.linearRampToValueAtTime(volume, time + (pad ? 1.3 : 0.018))
    gain.exponentialRampToValueAtTime(volume * (pad ? 0.6 : 0.19), time + length * (pad ? 0.64 : 0.32))
    gain.exponentialRampToValueAtTime(0.00001, time + length)
    const position = this.audio.createStereoPanner()
    position.pan.value = pan
    tone.connect(envelope).connect(position).connect(this.mix)
    tone.start(time)
    tone.stop(time + length)
  }
}
