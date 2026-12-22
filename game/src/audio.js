// Synthesized sound only: engine hum, countdown, items, drift boost, fanfare.
export class KartAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }
  tone(freq, dur = 0.15, type = "sine", vol = 0.5, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  count(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, "square", 0.35); }
  pickup() { this.tone(660, 0.1, "triangle", 0.5); setTimeout(() => this.tone(990, 0.14, "triangle", 0.5), 70); }
  boost(tier) { this.tone(300 + tier * 120, 0.35, "sawtooth", 0.22, 520); }
  hit() { this.tone(180, 0.3, "square", 0.4, -110); }
  item(id) {
    const notes = { chili: 740, coconut: 240, shield: 880, squall: 520, mango: 620, durian: 1040 };
    this.tone(notes[id] || 600, 0.22, "triangle", 0.5, 180);
  }
  fanfare(win) {
    const seq = win ? [523, 659, 784, 1046] : [392, 349, 311, 262];
    seq.forEach((f, i) => setTimeout(() => this.tone(f, 0.32, "triangle", 0.55), i * 150));
  }
  setEngine(speedRatio, drifting) {
    if (!this.ctx || this.muted) return;
    if (!this.engine) {
      this.engine = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engine.type = "sawtooth";
      this.engineGain.gain.value = 0.0;
      this.engine.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engine.start();
    }
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(70 + Math.abs(speedRatio) * 190 + (drifting ? 35 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.035 + Math.abs(speedRatio) * 0.05, t, 0.1);
  }
  stopEngine() {
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }
}
