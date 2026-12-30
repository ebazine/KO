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
    this.tellCue('glint');
  }

  tellCue(kind: 'glint' | 'stomp' | 'inhale' | 'snap' | 'ding' | 'bass' | 'zip') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === 'glint') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(1260, now + 0.12);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (kind === 'stomp') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(138, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
      const dirt = ctx.createBufferSource();
      dirt.buffer = this.noiseBuffer(ctx, 0.08);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 520;
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(0.11, now);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      dirt.connect(lp).connect(dg).connect(ctx.destination);
      dirt.start(now);
    } else if (kind === 'inhale') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx, 0.18);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.16);
      bp.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(now);
    } else if (kind === 'snap') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx, 0.055);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, now);
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(now);
      const pop = ctx.createOscillator();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(460, now);
      pop.frequency.exponentialRampToValueAtTime(190, now + 0.05);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.1, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      pop.connect(pg).connect(ctx.destination);
      pop.start(now);
      pop.stop(now + 0.06);
    } else if (kind === 'ding') {
      const freqs = [1568, 2349];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.035);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.085, now + idx * 0.035);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.16);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.17);
      });
    } else if (kind === 'bass') {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(98, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.14);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      // zip
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }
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

  whistle(double = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const blasts = double ? [0, 0.22] : [0];
    blasts.forEach((offset) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2680, start);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 34;
      const lfoG = ctx.createGain();
      lfoG.gain.value = 185;
      lfo.connect(lfoG).connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.19);
      osc.connect(g).connect(ctx.destination);
      lfo.start(start);
      osc.start(start);
      lfo.stop(start + 0.2);
      osc.stop(start + 0.2);
    });
  }

  lowBlow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy dull thud
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(tg).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.2);

    // Goofy high-pitched falsetto squeak!
    const squeak = ctx.createOscillator();
    squeak.type = 'triangle';
    squeak.frequency.setValueAtTime(520, now + 0.04);
    squeak.frequency.exponentialRampToValueAtTime(1180, now + 0.16);
    squeak.frequency.exponentialRampToValueAtTime(640, now + 0.34);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now + 0.04);
    sg.gain.linearRampToValueAtTime(0.14, now + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    squeak.connect(sg).connect(ctx.destination);
    squeak.start(now + 0.04);
    squeak.stop(now + 0.38);
  }

  metalClang() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials = [820, 1290, 2140, 3080];
    partials.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.36);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(bp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  slipSqueak() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(2150, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  foulBuzz() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [150, 142].forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  cashRegister() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1046.5, 1318.5, 1568].forEach((f, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  waterGlug() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 290 : 340, start);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 520 : 610, start + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.11, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  cardReveal(index: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp paper flip snap
    const flip = ctx.createBufferSource();
    flip.buffer = this.noiseBuffer(ctx, 0.06);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + index * 320, now);
    bp.Q.value = 1.6;
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.14, now);
    fg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    flip.connect(bp).connect(fg).connect(ctx.destination);
    flip.start(now);

    // Rising dramatic chime for Judge 1 -> Judge 2 -> Judge 3
    const baseFreqs = [392.0, 493.88, 587.33];
    const base = baseFreqs[Math.max(0, Math.min(2, index))];
    [base, base * 1.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14 / (i + 1), now + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.38);
    });
  }

  /** Crowd swell. `size` runs from a basement (0.2) to a stadium (1). */
  crowdRoar(size = 0.6, seconds = 2.4) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < length; i++) {
      low = low * 0.94 + (Math.random() * 2 - 1) * 0.06;
      data[i] = low * 6 * (0.8 + 0.2 * Math.sin(i / 1700) * Math.sin(i / 5300));
    }
    [620, 1250].forEach((freq, i) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq * 0.8, now);
      bp.frequency.linearRampToValueAtTime(freq * 1.15, now + seconds * 0.4);
      bp.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((i ? 0.1 : 0.2) * size, now + seconds * 0.22);
      g.gain.linearRampToValueAtTime(0.0001, now + seconds);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(now);
    });
  }

  /** Lights slam on for a ring walk. */
  lightsUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    sub.connect(g).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.85);
    this.pyro();
  }

  /** Spark fountain hiss. */
  pyro() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 0.95);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    src.connect(hp).connect(g).connect(ctx.destination);
    src.start(now);
  }

  /** One beat of the walkout drum. */
  walkDrum(strong = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(strong ? 128 : 96, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(strong ? 0.36 : 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  verdictFanfare(victory: boolean, isChampionship = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (victory) {
      const chord = isChampionship
        ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
        : [261.63, 329.63, 392.0, 523.25, 659.25];
      chord.forEach((f, idx) => {
        const start = now + idx * 0.055;
        const osc = ctx.createOscillator();
        osc.type = idx < 3 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, start);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isChampionship ? 3400 : 2400, start);
        lp.frequency.exponentialRampToValueAtTime(900, start + 1.05);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.1 / (1 + idx * 0.14), start);
        g.gain.exponentialRampToValueAtTime(0.001, start + 1.15);
        osc.connect(lp).connect(g).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.2);
      });
      // Crowd roar wash
      const crowd = ctx.createBufferSource();
      crowd.buffer = this.noiseBuffer(ctx, 1.1);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(760, now);
      bp.Q.value = 0.65;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.09, now + 0.16);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      crowd.connect(bp).connect(cg).connect(ctx.destination);
      crowd.start(now);
    } else {
      // Dramatic low minor chord on defeat / DQ verdict
      [130.81, 155.56, 196.0, 261.63].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.04);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.85);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 950;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11 / (1 + idx * 0.2), now + idx * 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
        osc.connect(lp).connect(g).connect(ctx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + 0.95);
      });
    }
  }
}

export const soundEngine = new SoundEngine();
