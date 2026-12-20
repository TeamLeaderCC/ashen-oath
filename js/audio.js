export class AudioEngine {
  constructor(settings) {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.settings = settings;
    this.musicTimer = null;
    this.musicStage = 1;
    this.reaperMood = false;
    this.musicPhaseKey = '';
    this.noiseCache = new Map();
    this.lastPlayAt = new Map();
    this.scheduledTimers = new Set();
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.14;

    this.master = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.compressor);
    this.sfxGain.connect(this.compressor);
    this.compressor.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.applySettings();
  }

  applySettings() {
    if (!this.master) return;
    this.master.gain.value = this.settings.master;
    this.musicGain.gain.value = this.settings.music;
    this.sfxGain.gain.value = this.settings.sfx;
  }

  later(fn, delayMs) {
    const id = setTimeout(() => {
      this.scheduledTimers.delete(id);
      fn();
    }, delayMs);
    this.scheduledTimers.add(id);
  }

  clearTimers() {
    for (const id of this.scheduledTimers) clearTimeout(id);
    this.scheduledTimers.clear();
  }

  getNoiseBuffer(duration) {
    const key = duration.toFixed(3);
    if (this.noiseCache.has(key)) return this.noiseCache.get(key);
    const n = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    if (this.noiseCache.size > 16) this.noiseCache.clear();
    this.noiseCache.set(key, buf);
    return buf;
  }

  tone(freq = 440, duration = 0.08, type = 'sine', volume = 0.18, slide = 0) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), now + duration);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(now);
    o.stop(now + duration + 0.02);
  }

  noise(duration = 0.12, volume = 0.12, filter = 1200) {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(duration);
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    f.type = 'lowpass';
    f.frequency.value = filter;
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  play(name) {
    if (this.settings.sfx <= 0) return;
    const nowMs = performance.now();
    const minGap = name === 'hit' ? 55 : name === 'fire' ? 45 : name === 'dagger' ? 60 : 25;
    const prev = this.lastPlayAt.get(name) || 0;
    if (nowMs - prev < minGap) return;
    this.lastPlayAt.set(name, nowMs);

    const jitter = 0.96 + Math.random() * 0.08;
    switch (name) {
      case 'fire': this.tone(170 * jitter, 0.06, 'sawtooth', 0.12, -90); break;
      case 'hit': this.noise(0.045, 0.065, 1800); break;
      case 'dagger': this.tone(650 * jitter, 0.055, 'triangle', 0.08, -350); break;
      case 'dodge': this.tone(260 * jitter, 0.18, 'sine', 0.13, 500); break;
      case 'perfect':
        this.tone(880, 0.18, 'triangle', 0.19, 620);
        this.tone(440, 0.25, 'sine', 0.13, 220);
        break;
      case 'level':
        this.tone(440, 0.16, 'sine', 0.15, 220);
        this.later(() => this.tone(660, 0.22, 'sine', 0.13, 250), 90);
        break;
      case 'curse': this.tone(95, 0.55, 'sawtooth', 0.16, -55); break;
      case 'lightning':
        this.noise(0.16, 0.14, 2600);
        this.tone(110 * jitter, 0.16, 'square', 0.11, -70);
        break;
      case 'shield':
        this.tone(220, 0.18, 'triangle', 0.15, -90);
        this.noise(0.09, 0.065, 900);
        break;
      case 'ice': this.tone(980 * jitter, 0.2, 'sine', 0.1, -400); break;
      case 'explode':
        this.noise(0.3, 0.18, 500);
        this.tone(75, 0.3, 'sawtooth', 0.16, -35);
        break;
      case 'boss': this.tone(65, 0.8, 'sawtooth', 0.16, -30); break;
      case 'coin': this.tone(900 * jitter, 0.08, 'sine', 0.11, -180); break;
      case 'error': this.tone(130, 0.16, 'square', 0.11, -35); break;
      case 'victory':
        this.tone(392, 0.22, 'sine', 0.14, 100);
        this.later(() => this.tone(523, 0.25, 'sine', 0.13, 120), 160);
        this.later(() => this.tone(659, 0.4, 'sine', 0.12, 160), 330);
        break;
    }
  }

  setPhase(stage = 1, reaper = false) {
    const key = reaper ? 'reaper' : String(stage);
    if (key === this.musicPhaseKey) return;
    this.musicPhaseKey = key;
    this.musicStage = stage;
    this.reaperMood = reaper;
    if (this.musicTimer) {
      this.stopMusic();
      this.startMusic();
    }
  }

  startMusic() {
    this.unlock();
    if (!this.ctx || this.musicTimer) return;
    const play = () => {
      if (!this.ctx || this.ctx.state === 'suspended') return;
      const t = this.ctx.currentTime;
      const progressions = {
        1: [55, 82.4, 110],
        2: [55, 73.4, 98, 123.5],
        3: [49, 65.4, 98, 130.8],
        4: [46.2, 69.3, 92.5, 138.6],
        5: [43.7, 65.4, 87.3, 130.8],
        6: [41.2, 61.7, 82.4, 123.5],
        reaper: [38.9, 58.3, 77.8, 116.5, 155.6]
      };
      const notes = progressions[this.reaperMood ? 'reaper' : this.musicStage] || progressions[1];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = this.reaperMood ? 'triangle' : 'sine';
        o.frequency.value = f;
        const peak = (this.reaperMood ? 0.028 : 0.018) / (i + 1);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.45);
        g.gain.setTargetAtTime(0.001, t + (this.reaperMood ? 2.0 : 3.2), 0.45);
        o.connect(g);
        g.connect(this.musicGain);
        o.start(t);
        o.stop(t + (this.reaperMood ? 2.8 : 3.8));
      });
      if (this.reaperMood) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = 32;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.012, t + 0.8);
        g.gain.setTargetAtTime(0.001, t + 2.0, 0.5);
        o.connect(g);
        g.connect(this.musicGain);
        o.start(t);
        o.stop(t + 2.8);
      }
    };
    play();
    this.musicTimer = setInterval(play, this.reaperMood ? 2800 : 3800);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.clearTimers();
  }
}
