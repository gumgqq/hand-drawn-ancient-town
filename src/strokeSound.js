// One damped string for a whole edit. Retire the previous voice before
// repeating, including when focus changes or the music is muted.
let audio, output, voice, level = 0
function release() {
  if (!voice) return
  const now = audio.currentTime
  voice.envelope.gain.setTargetAtTime(0, now, 0.008)
  for (const wave of voice.waves) wave.stop(now + 0.04)
  voice = null
}
export function soundLevel(volume) {
  level = volume
  if (!volume) release()
  if (volume && window.AudioContext) {
    if (!audio) {
      try {
        audio = new AudioContext()
        output = audio.createGain()
        output.gain.value = 0
        output.connect(audio.destination)
      } catch {
        audio = output = null
        return
      }
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {})
  }
  if (output) output.gain.setTargetAtTime(volume, audio.currentTime, 0.015)
}
export function soundStroke({ frequency, gain, seconds, overtones }) {
  if (!level || !audio || audio.state !== 'running') return
  const start = audio.currentTime
  if (voice && start - voice.start < 0.085) return
  release()
  const envelope = audio.createGain()
  envelope.connect(output)
  const current = voice = { start, envelope, waves: [] }
  for (const [i, ratio] of [1, 2.001, 3.006].entries()) {
    const wave = audio.createOscillator()
    const amp = audio.createGain()
    const end = start + seconds / (1 + i * 0.55)
    wave.frequency.value = frequency * ratio
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(gain * (i ? overtones / i : 1), start + 0.009)
    amp.gain.exponentialRampToValueAtTime(0.00001, end)
    wave.connect(amp).connect(envelope)
    if (!i) wave.onended = () => {
      envelope.disconnect()
      if (voice === current) voice = null
    }
    current.waves.push(wave)
    wave.start(start)
    wave.stop(end + 0.01)
  }
}
