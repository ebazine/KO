class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private noiseBuffer(ctx: AudioContext, duration = 0.14): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    return buf;
  }

  swoosh() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
  }

  chargeTick(tier: 1 | 2) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = tier === 2 ? 'sawtooth' : 'triangle';
    const base = tier === 2 ? 520 : 340;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(tier === 2 ? 980 : 540, now + (tier === 2 ? 0.14 : 0.1));
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(tier === 2 ? 2600 : 1400, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(tier === 2 ? 0.15 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (tier === 2 ? 0.16 : 0.12));
    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (tier === 2 ? 0.17 : 0.13));
  }

  heavyRelease(chargeRatio: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const boost = Math.max(0.3, Math.min(1, chargeRatio));
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 0.2);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 + boost * 700, now);
    bp.frequency.exponentialRampToValueAtTime(210, now + 0.19);
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24 + boost * 0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);

    const punchAir = ctx.createOscillator();
    punchAir.type = 'triangle';
    punchAir.frequency.setValueAtTime(210 + boost * 90, now);
    punchAir.frequency.exponentialRampToValueAtTime(58, now + 0.16);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.16 + boost * 0.08, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    punchAir.connect(pg).connect(ctx.destination);
    punchAir.start(now);
    punchAir.stop(now + 0.18);
  }

  punchHit(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 180 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.18 : 0.1));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.3 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.19 : 0.11));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.2 : 0.12));

    const snap = ctx.createBufferSource();
    snap.buffer = this.noiseBuffer(ctx, heavy ? 0.12 : 0.07);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 2400 : 1800, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(heavy ? 0.26 : 0.16, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.12 : 0.07));
    snap.connect(lp).connect(sGain).connect(ctx.destination);
    snap.start(now);
  }

  blocked() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  telegraph() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  dodge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 0.09);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(900, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(hp).connect(gain).connect(ctx.destination);
    src.start(now);
  }

  starGain() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.23);
    });
  }

  comboStep(step: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 320 + Math.min(step, 7) * 68;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.07);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  comboFinisher(tier: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = tier >= 4 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.13, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.26);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.28);
    });
    this.punchHit(true);
  }

  starUppercut() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.42);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
    this.punchHit(true);
  }

  bell(rings = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < rings; i++) {
      const start = now + i * 0.22;
      const partials = [740, 1480, 2220];
      partials.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.12 / (idx + 1), start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.7);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.72);
      });
    }
  }

  knockdown() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.55);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);

    const crowd = ctx.createBufferSource();
    crowd.buffer = this.noiseBuffer(ctx, 0.5);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, now);
    bp.Q.value = 0.8;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.08, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    crowd.connect(bp).connect(cGain).connect(ctx.destination);
    crowd.start(now);
  }

  heroHurt() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  finishHimGong() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [92.5, 138.59, 185, 277.18];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 0.95);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(idx === 0 ? 320 : 1200, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.02);
    });
  }

  brutalKo() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Massive sub-bass impact drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.72);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.45, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    sub.connect(sGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.78);

    // Brutal comic crack/crunch noise burst
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer(ctx, 0.28);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1500, now);
    hp.Q.value = 0.7;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.38, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    crack.connect(hp).connect(cGain).connect(ctx.destination);
    crack.start(now);

    // Dramatic screeching downward chord
    const slam = ctx.createOscillator();
    slam.type = 'sawtooth';
    slam.frequency.setValueAtTime(420, now + 0.02);
    slam.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.65);
    const slGain = ctx.createGain();
    slGain.gain.setValueAtTime(0.24, now + 0.02);
    slGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    slam.connect(lp).connect(slGain).connect(ctx.destination);
    slam.start(now + 0.02);
    slam.stop(now + 0.7);
  }

  groundPoundDrop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);

    const mat = ctx.createBufferSource();
    mat.buffer = this.noiseBuffer(ctx, 0.25);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    const mGain = ctx.createGain();
    mGain.gain.setValueAtTime(0.28, now);
    mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    mat.connect(lp).connect(mGain).connect(ctx.destination);
    mat.start(now);
  }

  groundPoundHit(hitIndex: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const intensity = Math.min(1, 0.65 + hitIndex * 0.09);

    // Heavy bone-rattling low thud
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165 - hitIndex * 10, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.22);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680 + hitIndex * 140, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.36 * intensity, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);

    // Wet/crisp stylized manga smack + snap burst
    const snap = ctx.createBufferSource();
    snap.buffer = this.noiseBuffer(ctx, 0.16);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250 + hitIndex * 220, now);
    bp.Q.value = 1.1;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.32 * intensity, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    snap.connect(bp).connect(sGain).connect(ctx.destination);
    snap.start(now);
  }

  bodyThud(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep hollow gut thump that knocks the wind out
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 128 : 148, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.24 : 0.17));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.42 : 0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.19));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);

    // Exhaled air whoosh ("oomph!")
    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer(ctx, 0.18);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(220, now + 0.17);
    bp.Q.value = 1.6;
    const aGain = ctx.createGain();
    aGain.gain.setValueAtTime(heavy ? 0.22 : 0.15, now);
    aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    air.connect(bp).connect(aGain).connect(ctx.destination);
    air.start(now);
  }

  superFlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Iconic Street Fighter-style resonant Super Art freeze chime + power surge!
    const partials = [330, 493.88, 659.25, 987.77, 1318.5];
    partials.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.5);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3200, now);
      lp.frequency.exponentialRampToValueAtTime(900, now + 0.52);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11 / (1 + idx * 0.25), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      osc.connect(lp).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.56);
    });

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.45);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.32, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(sGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.5);
  }

  ultraKoSoul() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Comical ascending celestial harp arpeggio as the cartoon soul floats up to the rafters!
    const harpNotes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    harpNotes.forEach((freq, i) => {
      const start = now + i * 0.11;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.13, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });

    // Gentle ghostly vibrato whistle rising upward
    const ghost = ctx.createOscillator();
    ghost.type = 'triangle';
    ghost.frequency.setValueAtTime(440, now + 0.08);
    ghost.frequency.exponentialRampToValueAtTime(880, now + 1.15);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 6.5;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain).connect(ghost.frequency);
    const gGain = ctx.createGain();
    gGain.gain.setValueAtTime(0.001, now + 0.08);
    gGain.gain.linearRampToValueAtTime(0.09, now + 0.25);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    ghost.connect(gGain).connect(ctx.destination);
    lfo.start(now + 0.08);
    ghost.start(now + 0.08);
    lfo.stop(now + 1.28);
    ghost.stop(now + 1.28);
  }

  victory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n, now + i * 0.1);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.36);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.38);
    });
  }
}

export const soundEngine = new SoundEngine();
