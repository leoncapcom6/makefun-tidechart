// Synthesized harbor audio: gull cries, water laps, a bell for the tide change,
// coin chimes for deliveries. No audio files, everything is WebAudio oscillators
// and filtered noise, started on the first user gesture.

export class HarborAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientTimer = 0;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaterLoop();
  }

  startWaterLoop() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 480;
    const gain = ctx.createGain(); gain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    source.connect(filter); filter.connect(gain); gain.connect(this.master);
    source.start(); lfo.start();
  }

  tone(freq, seconds, type = 'sine', volume = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + seconds + 0.05);
  }

  coinChime() { this.tone(1180, 0.18, 'triangle', 0.22); this.tone(1760, 0.3, 'triangle', 0.18, null, 0.08); }
  collectPop() { this.tone(620, 0.12, 'sine', 0.2, 940); }
  splash() { this.tone(300, 0.25, 'sine', 0.12, 120); }
  gondolaBell() { this.tone(1560, 0.5, 'sine', 0.14); this.tone(2340, 0.35, 'sine', 0.07); }
  tideBell() {
    this.tone(392, 1.4, 'sine', 0.24);
    this.tone(587, 1.1, 'sine', 0.1, null, 0.02);
    this.tone(784, 0.8, 'sine', 0.05, null, 0.04);
  }
  gullCry() { this.tone(1450, 0.22, 'sawtooth', 0.035, 980); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.2, null, i * 0.11));
  }

  update(dt) {
    if (!this.ctx || this.muted) return;
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 4 + Math.random() * 7;
      if (Math.random() < 0.6) this.gullCry();
    }
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
