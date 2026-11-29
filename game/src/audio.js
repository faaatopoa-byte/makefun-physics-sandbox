// Sound effects, synthesized in code with WebAudio. No audio files.
// One job: make every thud, crack and click. Silent until the player's
// first gesture creates the audio context (browsers require it).

/** A short filtered noise burst, the body of every impact sound. */
function noiseBurst(ctx, duration, filterFreq, gain) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const out = ctx.createGain();
  out.gain.value = gain;
  source.connect(filter);
  filter.connect(out);
  out.connect(ctx.destination);
  source.start();
}

/** A low sine thump, the weight under every impact. */
function thump(ctx, freq, duration, gain) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), ctx.currentTime + duration);
  const out = ctx.createGain();
  out.gain.setValueAtTime(gain, ctx.currentTime);
  out.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(out);
  out.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThud = 0;
  }

  /** Create the context on the player's first gesture. Safe to call often. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    } catch {
      this.ctx = null;
    }
  }

  /** A dull thud for a beam or ball landing. `hard` is 0..1. */
  thud(hard = 0.5) {
    if (!this.ctx || !this.enabled) return;
    const now = performance.now();
    if (now - this.lastThud < 70) return;
    this.lastThud = now;
    const h = Math.max(0.05, Math.min(1, hard));
    noiseBurst(this.ctx, 0.12, 320 + h * 500, 0.25 + h * 0.5);
    thump(this.ctx, 110, 0.16, 0.3 + h * 0.4);
  }

  /** A sharp crack for a beam snapping. */
  crack() {
    if (!this.ctx || !this.enabled) return;
    noiseBurst(this.ctx, 0.09, 2400, 0.5);
    thump(this.ctx, 220, 0.08, 0.25);
  }

  /** A soft click for picking a tool or placing a part. */
  click() {
    if (!this.ctx || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 660;
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.18, this.ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.07);
    osc.connect(out);
    out.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  /** A low rumble for a quake or a big collapse. */
  rumble() {
    if (!this.ctx || !this.enabled) return;
    noiseBurst(this.ctx, 0.7, 140, 0.6);
    thump(this.ctx, 55, 0.7, 0.5);
  }

  /** A bright pop for a challenge win. */
  pop() {
    if (!this.ctx || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.12);
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.3, this.ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.22);
    osc.connect(out);
    out.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.24);
  }
}
