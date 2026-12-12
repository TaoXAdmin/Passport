// Keep 300 ms before speech. Send one utterance after a pause or 15 seconds.
// Output stays silent so the microphone never feeds back into the speaker.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(sampleRate * 15);
    this.port.onmessage = () => {
      this.length = this.quiet = this.voiced = 0;
      this.active = true;
    };
  }
  process(inputs) {
    const block = inputs[0]?.[0];
    if (!this.active || !block) return true;
    let energy = 0;
    for (const x of block) energy += x * x;
    if (energy > block.length * 0.0001) {
      this.voiced += block.length;
      this.quiet = 0;
    } else this.quiet += block.length;
    this.samples.set(block, this.length);
    this.length += block.length;
    if (this.voiced < sampleRate * 0.1 && this.length > sampleRate * 0.6) {
      this.samples.copyWithin(0, this.length - Math.floor(sampleRate * 0.3), this.length);
      this.length = Math.floor(sampleRate * 0.3);
      if (this.quiet > this.length) this.voiced = 0;
    } else if ((this.voiced >= sampleRate * 0.1 && this.quiet > sampleRate * 1.1) || this.length + block.length > this.samples.length) {
      this.active = false;
      const audio = this.samples.slice(0, this.length);
      this.port.postMessage(audio, [audio.buffer]);
    }
    return true;
  }
}
registerProcessor('capture', Capture);
