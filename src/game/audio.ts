import type { Link } from '../physics/network'
import type { Settings } from './storage'
import type { Simulation } from '../physics/simulation'
import { Music } from './music'

// Every sound is synthesized at runtime. Short tuned impacts share a noise
// buffer with the filtered water, wheel, engine and hydraulic sounds.
export class Sound {
  context?: AudioContext
  master?: GainNode
  buffer?: AudioBuffer
  ambience?: GainNode
  drive?: GainNode
  motor?: OscillatorNode
  air?: GainNode
  rumble?: GainNode
  private music?: Music
  private lastTie = -1
  private lastCrack = -1
  private unavailable = false
  constructor(public settings: Settings) {}
  start() {
    if (this.unavailable || !window.AudioContext) return
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
      return
    }
    let audio: AudioContext | undefined
    try {
      audio = new AudioContext()
      this.initialize(audio)
    } catch {
      // Some browser profiles refuse access to the audio device. Keep
      // construction, simulation and all visual feedback available.
      this.unavailable = true
      void audio?.close().catch(() => {})
      this.context = undefined
    }
  }
  private initialize(a: AudioContext) {
    this.context = a
    this.master = a.createGain()
    this.master.gain.value = 0
    this.master.connect(a.destination)
    const len = a.sampleRate * 3
    this.buffer = a.createBuffer(1, len, a.sampleRate)
    const data = this.buffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    this.ambience = this.noise(620, 'lowpass')
    this.air = this.noise(1400, 'bandpass')
    this.rumble = this.noise(110, 'lowpass')
    this.drive = a.createGain()
    this.drive.connect(this.master)
    this.drive.gain.value = 0
    this.motor = a.createOscillator()
    this.motor.type = 'triangle'
    this.motor.connect(this.drive)
    this.motor.start()
    this.apply()
  }
  apply() {
    if (!this.context) return
    const t = this.context.currentTime
    const { background, muted, volume } = this.settings
    const audible = !muted && !document.hidden && volume > 0
    this.master!.gain.setTargetAtTime(audible ? volume : 0, t, 0.04)
    this.ambience!.gain.setTargetAtTime(background === 'river' ? 0.086 : 0, t, 0.08)
    const playMusic = audible && background === 'music'
    if (playMusic) this.music ??= new Music(this.context, this.master!)
    this.music?.play(playMusic)
  }
  private noise(hz: number, type: BiquadFilterType, volume = 0, duration = 0) {
    const a = this.context!
    const noise = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      gain = a.createGain()
    gain.gain.value = volume
    noise.buffer = this.buffer!
    noise.loop = !duration
    filter.type = type
    filter.frequency.value = hz
    noise.connect(filter)
    filter.connect(gain)
    gain.connect(this.master!)
    noise.start()
    if (duration) {
      gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + duration)
      noise.stop(a.currentTime + duration + 0.01)
    }
    return gain
  }
  private ping(
    hz: number,
    length: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
    end = hz,
  ) {
    const a = this.context!,
      osc = a.createOscillator(),
      gain = a.createGain(),
      t = a.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length)
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain)
    gain.connect(this.master!)
    osc.start(t)
    osc.stop(t + length + 0.01)
  }
  crack(link: Link) {
    if (!this.context || this.settings.muted || this.context.currentTime - this.lastCrack < 0.09) return
    this.lastCrack = this.context.currentTime
    if (link.rope) {
      this.noise(4350, 'bandpass', 0.52, 0.17)
      this.ping(link.kind === 'cable' ? 970 : 510, 0.46, 0.21, 'triangle', 0, 69)
    } else if (link.kind === 'steel' || link.kind === 'heavy') {
      this.noise(1850, 'bandpass', 0.58, 0.44)
      this.ping(102, 0.71, 0.22, 'triangle', 0, 41)
      this.ping(638, 0.62, 0.1, 'sawtooth', 0.015, 335)
    } else if (link.kind === 'hydraulic') {
      this.noise(2100, 'highpass', 0.32, 0.81)
      this.ping(235, 0.27, 0.25, 'triangle', 0, 58)
    } else this.cue('break')
  }
  cue(
    kind:
      | 'tap'
      | 'place'
      | 'undo'
      | 'select'
      | 'win'
      | 'break'
      | 'error'
      | 'lock'
      | 'start'
      | 'rope'
      | 'impact',
  ) {
    if (!this.context || this.settings.muted) return
    switch (kind) {
      case 'tap':
        this.ping(530, 0.085, 0.065, 'sine', 0, 380)
        break
      case 'select':
        this.ping(820, 0.13, 0.06)
        this.ping(1220, 0.1, 0.036)
        break
      case 'place':
        this.noise(2600, 'bandpass', 0.28, 0.075)
        this.ping(141, 0.22, 0.21, 'triangle', 0, 67)
        this.ping(1024, 0.26, 0.055)
        this.ping(1520, 0.21, 0.03)
        break
      case 'rope':
        this.ping(360, 0.37, 0.09, 'triangle', 0, 520)
        break
      case 'undo':
        this.ping(340, 0.17, 0.1, 'triangle', 0, 100)
        this.noise(1350, 'bandpass', 0.17, 0.12)
        break
      case 'error':
        this.ping(145, 0.22, 0.15, 'triangle', 0, 95)
        break
      case 'break':
        this.noise(3750, 'bandpass', 0.25, 0.25)
        this.noise(650, 'lowpass', 0.88, 0.8)
        this.ping(80, 0.72, 0.28, 'triangle', 0, 34)
        this.ping(526, 0.22, 0.085, 'sawtooth', 0.015, 114)
        break
      case 'impact':
        this.noise(730, 'lowpass', 0.63, 0.24)
        this.noise(2150, 'bandpass', 0.28, 0.33)
        this.ping(165, 0.29, 0.23, 'triangle', 0, 53)
        this.ping(731, 0.38, 0.055, 'sine', 0.012, 596)
        break
      case 'lock':
        this.noise(960, 'lowpass', 0.45, 0.31)
        this.ping(554, 0.18, 0.1)
        break
      case 'win':
        ;[523, 659, 784, 1046].forEach((v, i) => this.ping(v, 0.66, 0.095, 'sine', i * 0.085))
        break
      case 'start':
        this.ping(427, 0.21, 0.07)
        this.ping(640, 0.16, 0.07, 'sine', 0.065)
        break
    }
  }
  update(sim: Simulation | undefined, paused: boolean) {
    if (!this.context) return
    this.music?.update()
    const t = this.context.currentTime
    const body = sim?.traffic[0]?.lead
    const speed = body ? body.points[0].v.length() : 0
    const hydro = sim && (sim.current?.type === 'open' || sim.current?.type === 'close' || sim.manualDrive)
    const active = !!body && !paused
    this.drive!.gain.setTargetAtTime(active ? (body.onRail ? 0.06 : 0.038) : 0, t, 0.1)
    this.motor!.frequency.setTargetAtTime(
      (body?.type === 'ship' ? 40 : body?.onRail ? 59 : 87) + speed * 122,
      t,
      0.11,
    )
    this.air!.gain.setTargetAtTime(paused ? 0 : hydro ? 0.065 : active ? 0.024 : 0, t, 0.15)
    const value = paused ? 0 : Math.abs(sim?.quake?.value ?? 0)
    this.rumble!.gain.setTargetAtTime(Math.min(1.7, value * 170), t, 0.08)
    if (active && body.onRail && Math.floor(body.travel / 4) !== this.lastTie) {
      this.lastTie = Math.floor(body.travel / 4)
      this.ping(137, 0.1, 0.055, 'triangle', 0, 92)
      this.noise(750, 'lowpass', 0.25, 0.09)
    }
  }
}
