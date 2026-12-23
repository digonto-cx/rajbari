export class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private echoInput: GainNode | null = null;
  private muted = false;
  private initialized = false;
  private melodyTimer: number | null = null;
  private melodyStartTimer: number | null = null;
  private cricketTimer: number | null = null;
  private farCricketTimer: number | null = null;
  private waveTimer: number | null = null;
  private windTimer: number | null = null;
  private phraseIndex = 0;

  // Serene Bengali moonlit night scale (Khamaj / Yaman inspired, Hz)
  private readonly fluteScale = [
    261.63, // C4 (Sa)
    293.66, // D4 (Re)
    329.63, // E4 (Ga)
    349.23, // F4 (Ma)
    392.0,  // G4 (Pa)
    440.0,  // A4 (Dha)
    466.16, // Bb4 (Komal Ni)
    493.88, // B4 (Ni)
    523.25, // C5 (Sa)
    587.33, // D5 (Re)
    659.25, // E5 (Ga)
  ];

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // Subtle soft stereo-feel delay bus for dreamy bansuri flute tail
    this.echoInput = this.ctx.createGain();
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.34;
    const echoFilter = this.ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1800;
    const echoWet = this.ctx.createGain();
    echoWet.gain.value = 0.28;

    this.echoInput.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(fb);
    fb.connect(delay);
    echoFilter.connect(echoWet);
    echoWet.connect(this.masterGain);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.14;
    this.ambientGain.connect(this.masterGain);

    this.startNightSoundscape();
    this.initialized = true;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.1);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private startNightSoundscape() {
    if (!this.ctx || !this.ambientGain || !this.masterGain) return;

    // 1. Soft pond water lapping against ghat steps
    const bufLen = this.ctx.sampleRate * 3;
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.032 * white) / 1.032;
      last = data[i];
      data[i] *= 1.15;
    }

    const lap = this.ctx.createBufferSource();
    lap.buffer = noiseBuf;
    lap.loop = true;

    const lapFilter = this.ctx.createBiquadFilter();
    lapFilter.type = 'bandpass';
    lapFilter.frequency.value = 260;
    lapFilter.Q.value = 0.85;

    const lapGain = this.ctx.createGain();
    lapGain.gain.value = 0.34;

    lap.connect(lapFilter);
    lapFilter.connect(lapGain);
    lapGain.connect(this.ambientGain);
    lap.start();

    // Slow lapping swell modulated periodically like real pond water against ghat steps
    const swellWave = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const targetFreq = 210 + Math.random() * 190;
      lapFilter.frequency.setTargetAtTime(targetFreq, now, 1.4);
      lapGain.gain.setTargetAtTime(0.2 + Math.random() * 0.2, now, 1.6);
    };
    swellWave();
    this.waveTimer = window.setInterval(swellWave, 3800);

    // 2. Layered gentle stereo night wind + soft palm-leaf rustling
    const windBufLen = this.ctx.sampleRate * 4;
    const windBuf = this.ctx.createBuffer(2, windBufLen, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const chData = windBuf.getChannelData(ch);
      // Paul Kellet pink-noise approximation for warm, natural breeze texture
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < windBufLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        chData[i] = (b0 + b1 + b2 + white * 0.015) * 0.9;
      }
    }

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;

    // Warm airy night breeze body
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 390;
    windFilter.Q.value = 1.45;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.36;

    // Subtle LFO breathing so wind drifts organically across the pond
    const windLfo = this.ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.095;
    const windLfoDepth = this.ctx.createGain();
    windLfoDepth.gain.value = 135;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);
    windLfo.start();

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambientGain);

    // Delicate high-frequency palm & bamboo leaf rustle tied to wind gusts
    const leafFilter = this.ctx.createBiquadFilter();
    leafFilter.type = 'bandpass';
    leafFilter.frequency.value = 2150;
    leafFilter.Q.value = 0.9;

    const leafGain = this.ctx.createGain();
    leafGain.gain.value = 0.065;

    windSrc.connect(leafFilter);
    leafFilter.connect(leafGain);
    leafGain.connect(this.ambientGain);
    windSrc.start();

    const modulateWind = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const gust = Math.random();
      const baseFreq = 320 + gust * 290;
      const bodyVol = 0.24 + gust * 0.26;
      const leafVol = 0.035 + gust * 0.095;
      windFilter.frequency.setTargetAtTime(baseFreq, now, 2.2);
      windGain.gain.setTargetAtTime(bodyVol, now, 2.0);
      leafFilter.frequency.setTargetAtTime(1750 + gust * 900, now, 2.1);
      leafGain.gain.setTargetAtTime(leafVol, now, 1.9);
    };
    modulateWind();
    this.windTimer = window.setInterval(modulateWind, 5200);

    // 3. Soft Bengali night crickets chorus (ঝিঁঝিঁ পোকা) — stereo mid-ground + gentle distant bed
    const cricketBus = this.ctx.createBiquadFilter();
    cricketBus.type = 'bandpass';
    cricketBus.frequency.value = 4250;
    cricketBus.Q.value = 0.7;
    cricketBus.connect(this.masterGain);

    const playCricketBurst = (
      pan: number,
      baseFreq: number,
      peakGain: number,
      minPulses: number,
      maxPulses: number
    ) => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const pulses = minPulses + Math.floor(Math.random() * (maxPulses - minPulses + 1));
      const panner =
        typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.value = pan;
        panner.connect(cricketBus);
      }
      const dest: AudioNode = panner ?? cricketBus;

      const step = 0.072 + Math.random() * 0.018;
      for (let i = 0; i < pulses; i++) {
        const t = now + i * step;
        const envScale = i === 0 ? 0.72 : i === pulses - 1 ? 0.65 : 1.0;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * (0.996 + Math.random() * 0.008), t);

        // Subtle wing-stridulation FM shimmer for organic insect texture
        const vib = this.ctx.createOscillator();
        const vibGain = this.ctx.createGain();
        vib.type = 'sine';
        vib.frequency.value = 54 + Math.random() * 16;
        vibGain.gain.value = baseFreq * 0.012;
        vib.connect(vibGain);
        vibGain.connect(osc.frequency);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peakGain * envScale, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.78);

        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        vib.start(t);
        osc.stop(t + step * 0.85);
        vib.stop(t + step * 0.85);
      }
    };

    const chirpNear = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      if (Math.random() > 0.78) return;
      const pan = Math.random() < 0.5 ? -0.65 - Math.random() * 0.25 : 0.65 + Math.random() * 0.25;
      playCricketBurst(pan, 3950 + Math.random() * 620, 0.011, 3, 6);
    };
    const chirpFar = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      if (Math.random() > 0.82) return;
      const pan = (Math.random() * 2 - 1) * 0.85;
      playCricketBurst(pan, 3400 + Math.random() * 480, 0.0055, 4, 8);
    };
    chirpFar();
    this.cricketTimer = window.setInterval(chirpNear, 2100);
    this.farCricketTimer = window.setInterval(chirpFar, 1350);

    // 4. Soulful sparse bansuri (bamboo flute) night phrases
    const phrases: number[][] = [
      [4, 5, 4, 2, 0],
      [2, 4, 6, 5, 4],
      [8, 7, 5, 4, 2],
      [4, 2, 1, 0],
    ];
    const playPhrase = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      const phrase = phrases[this.phraseIndex % phrases.length];
      this.phraseIndex++;
      let tOffset = 0;
      phrase.forEach((deg, idx) => {
        const dur = idx === phrase.length - 1 ? 2.1 : 0.72 + Math.random() * 0.35;
        this.playFluteNote(this.fluteScale[deg], 0.048, dur, tOffset);
        tOffset += dur * 0.78;
      });
    };
    this.melodyStartTimer = window.setTimeout(playPhrase, 900);
    this.melodyTimer = window.setInterval(playPhrase, 9200);
  }

  private playFluteNote(freq: number, volume: number, duration: number, delay = 0) {
    if (!this.ctx || !this.masterGain || !this.echoInput) return;
    const start = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.992, start);
    osc.frequency.exponentialRampToValueAtTime(freq, start + 0.08);

    // Subtle warm harmonic body
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, start);

    // Gentle breath vibrato
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.frequency.value = 5.1;
    vibGain.gain.value = freq * 0.008;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, start);
    g1.gain.linearRampToValueAtTime(volume, start + 0.14);
    g1.gain.linearRampToValueAtTime(volume * 0.8, start + duration * 0.55);
    g1.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.11;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1650;

    osc.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(g1);
    g1.connect(this.masterGain);
    g1.connect(this.echoInput);

    osc.start(start);
    osc2.start(start);
    vib.start(start);
    osc.stop(start + duration + 0.08);
    osc2.stop(start + duration + 0.08);
    vib.stop(start + duration + 0.08);
  }

  private playBell(freq: number, volume: number, duration: number, delay = 0) {
    if (!this.ctx || !this.masterGain || !this.echoInput) return;
    const start = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.01, start);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(volume, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    const og = this.ctx.createGain();
    og.gain.value = 0.22;

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(this.masterGain);
    g.connect(this.echoInput);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + duration + 0.05);
    overtone.stop(start + duration + 0.05);
  }

  playFootstep(surface: 'marble' | 'grass' = 'marble') {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (surface === 'marble') {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 + Math.random() * 35, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.055);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } else {
      const dur = 0.08;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520 + Math.random() * 180;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.03;
      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
    }
  }

  playCue(cue: 'chime' | 'warm' | 'proposal' | 'celebrate') {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;

    if (cue === 'chime') {
      this.playBell(523.25, 0.09, 1.4, 0);
      this.playBell(659.25, 0.075, 1.8, 0.11);
    } else if (cue === 'warm') {
      this.playFluteNote(392.0, 0.075, 1.35, 0);
      this.playFluteNote(440.0, 0.07, 1.6, 0.25);
      this.playBell(523.25, 0.07, 2.2, 0.18);
    } else if (cue === 'proposal') {
      // Romantic moonlit bansuri + chime swell
      this.playBell(261.63, 0.09, 3.6, 0);
      this.playFluteNote(329.63, 0.08, 1.5, 0.15);
      this.playFluteNote(392.0, 0.085, 1.6, 0.65);
      this.playFluteNote(493.88, 0.09, 1.9, 1.15);
      this.playBell(523.25, 0.095, 3.4, 1.4);
      this.playBell(659.25, 0.085, 3.8, 1.65);
    } else if (cue === 'celebrate') {
      const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 1046.5];
      melody.forEach((n, idx) => {
        this.playBell(n, 0.085, 2.4, idx * 0.14);
      });
      this.playFluteNote(523.25, 0.07, 2.4, 0.1);
      this.playFluteNote(659.25, 0.075, 2.8, 0.75);
    }
  }

  dispose() {
    if (this.melodyStartTimer !== null) window.clearTimeout(this.melodyStartTimer);
    if (this.melodyTimer !== null) window.clearInterval(this.melodyTimer);
    if (this.cricketTimer !== null) window.clearInterval(this.cricketTimer);
    if (this.farCricketTimer !== null) window.clearInterval(this.farCricketTimer);
    if (this.waveTimer !== null) window.clearInterval(this.waveTimer);
    if (this.windTimer !== null) window.clearInterval(this.windTimer);
    this.melodyStartTimer = null;
    this.melodyTimer = null;
    this.cricketTimer = null;
    this.farCricketTimer = null;
    this.waveTimer = null;
    this.windTimer = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
