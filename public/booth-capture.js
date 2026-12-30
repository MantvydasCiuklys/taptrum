// Capture the microphone inside the audio clock. The output remains silent,
// and the node stops accepting input after exactly three seconds.
class BoothCapture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.data = new Float32Array(Math.round(sampleRate * 3))
    this.used = 0
    this.next = 0
    this.port.onmessage = event => {
      if (event.data === 'stop') this.finish()
    }
  }

  finish() {
    if (!this.data) return
    const frames = this.data.subarray(0, this.used)
    this.port.postMessage({frames}, [frames.buffer])
    this.data = null
  }

  process(inputs) {
    if (!this.data) return false
    const input = inputs[0]?.[0]
    if (input) {
      const n = Math.min(input.length, this.data.length - this.used)
      this.data.set(input.subarray(0, n), this.used)
      this.used += n
      if (this.used >= this.data.length) {
        this.finish()
        return false
      }
      if (this.used >= (this.nextReport ?? 0)) {
        let peak = 0
        for (let i = this.next; i < this.used; i++) peak = Math.max(peak, Math.abs(this.data[i]))
        this.port.postMessage({seconds: this.used / sampleRate, peak})
        this.next = this.used
        this.nextReport = this.used + sampleRate / 20
      }
    }
    return true
  }
}
registerProcessor('booth-capture', BoothCapture)
