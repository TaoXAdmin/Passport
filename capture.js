// The worklet stays armed across utterances. No UI action is required to flush audio.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(sampleRate * 8);
    this.port.onmessage = () => {
      this.reset();
      this.active = true;
    };
  }
  reset() {
    this.length = this.quiet = this.voiced = this.peak = 0;
  }
  process(inputs) {
    const block = inputs[0]?.[0];
    if (!this.active || !block) return true;
    let energy = 0;
    for (const x of block) energy += x * x;
    const rms = Math.sqrt(energy / block.length);
    // Let a pause count even over a steady background below the speaker.
    // Decay in seconds so detection is consistent at 44.1 and 48 kHz.
    this.peak = Math.max(rms, this.peak * Math.exp(-block.length / (sampleRate * 2)));
    if (rms > Math.max(0.006, Math.min(0.035, this.peak * 0.21))) {
      this.voiced += block.length;
      this.quiet = 0;
    } else this.quiet += block.length;
    this.samples.set(block, this.length);
    this.length += block.length;
    if (this.voiced < sampleRate * 0.1 && this.length > sampleRate * 0.6) {
      const keep = Math.floor(sampleRate * 0.3);
      this.samples.copyWithin(0, this.length - keep, this.length);
      this.length = keep;
      if (this.quiet > keep) this.voiced = 0;
    } else if ((this.voiced >= sampleRate * 0.1 && this.quiet >= sampleRate * 0.75) ||
               this.length + block.length > this.samples.length) {
      const audio = this.samples.slice(0, this.length);
      this.reset();
      this.port.postMessage(audio, [audio.buffer]);
    }
    return true;
  }
}
registerProcessor('capture', Capture);
