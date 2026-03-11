class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  isEnabled() {
    return this.enabled;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, delay = 0) {
    if (!this.enabled) return;
    try {
      const c = this.getCtx();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime + delay);
      g.gain.setValueAtTime(vol, c.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + delay);
      o.stop(c.currentTime + delay + dur);
    } catch { /* ignore audio errors */ }
  }

  private noise(dur: number, vol = 0.04) {
    if (!this.enabled) return;
    try {
      const c = this.getCtx();
      const sz = c.sampleRate * dur;
      const buf = c.createBuffer(1, sz, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < sz; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sz, 4);
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.setValueAtTime(vol, c.currentTime);
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(3000, c.currentTime);
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    } catch { /* ignore */ }
  }

  dealCard() {
    this.noise(0.07, 0.06);
    this.tone(900, 0.04, 'sine', 0.03);
  }

  chipPlace() {
    this.tone(1400, 0.05, 'sine', 0.04);
    this.tone(2100, 0.03, 'sine', 0.02, 0.015);
  }

  chipClear() {
    this.tone(500, 0.1, 'sine', 0.03);
    this.tone(400, 0.1, 'sine', 0.02, 0.05);
  }

  win() {
    this.tone(523, 0.12, 'sine', 0.07, 0);
    this.tone(659, 0.12, 'sine', 0.07, 0.08);
    this.tone(784, 0.2, 'sine', 0.07, 0.16);
    this.tone(1047, 0.3, 'sine', 0.06, 0.24);
  }

  blackjack() {
    this.tone(523, 0.1, 'triangle', 0.06, 0);
    this.tone(659, 0.1, 'triangle', 0.06, 0.07);
    this.tone(784, 0.1, 'triangle', 0.06, 0.14);
    this.tone(1047, 0.1, 'triangle', 0.07, 0.21);
    this.tone(1319, 0.15, 'triangle', 0.08, 0.28);
    this.tone(1047, 0.08, 'triangle', 0.05, 0.42);
    this.tone(1319, 0.4, 'triangle', 0.07, 0.48);
  }

  lose() {
    this.tone(400, 0.2, 'sine', 0.05);
    this.tone(340, 0.25, 'sine', 0.04, 0.12);
    this.tone(280, 0.35, 'sine', 0.03, 0.24);
  }

  bust() {
    this.tone(280, 0.25, 'sawtooth', 0.03);
    this.tone(180, 0.35, 'sawtooth', 0.02, 0.08);
    this.noise(0.12, 0.05);
  }

  push() {
    this.tone(440, 0.12, 'sine', 0.04);
    this.tone(440, 0.12, 'sine', 0.04, 0.18);
  }

  flip() {
    this.noise(0.05, 0.04);
    this.tone(700, 0.06, 'sine', 0.03, 0.01);
  }

  buttonClick() {
    this.tone(1100, 0.03, 'sine', 0.02);
  }
}

export const sounds = new SoundEngine();
