// Lightweight Web Audio API sound synthesizer & ambient music — zero external assets.
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;       // SFX mute
    this.musicEnabled = true; // Background music toggle
    this.musicVolume = 0.7;   // 0..1
    this.sfxVolume = 0.8;     // 0..1
    this.musicTimer = null;
    this.musicStep = 0;
    this.currentTheme = 0;    // 0..4 level theme
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
  }

  setTheme(levelIdx) {
    this.currentTheme = Math.max(0, Math.min(4, levelIdx || 0));
    this.musicStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.musicTimer) {
      this.startMusic();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.unlock();
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  startMusic() {
    if (this.musicTimer || !this.ctx || !this.musicEnabled) return;
    // 5 royalty-free Renaissance-inspired modal themes (Dorian, Lydian, Aeolian, Phrygian, Major)
    const themes = [
      { tempo: 420, melody: [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66], bass: [130.81, 130.81, 110.0, 110.0, 146.83, 146.83, 130.81, 98.0], wave: "triangle" },
      { tempo: 390, melody: [293.66, 349.23, 440.0, 493.88, 440.0, 349.23, 329.63, 261.63], bass: [146.83, 146.83, 110.0, 110.0, 130.81, 130.81, 110.0, 146.83], wave: "triangle" },
      { tempo: 370, melody: [329.63, 392.0, 493.88, 587.33, 493.88, 440.0, 392.0, 329.63], bass: [164.81, 164.81, 146.83, 146.83, 123.47, 123.47, 130.81, 164.81], wave: "sine" },
      { tempo: 310, melody: [220.0, 233.08, 293.66, 329.63, 293.66, 233.08, 220.0, 196.0], bass: [110.0, 110.0, 98.0, 98.0, 87.31, 87.31, 110.0, 110.0], wave: "triangle" },
      { tempo: 340, melody: [261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63], bass: [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.0, 130.81], wave: "triangle" }
    ];
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== "running" || this.musicVolume <= 0.01) return;
      const th = themes[this.currentTheme] || themes[0];
      const i = this.musicStep % th.melody.length;
      const now = this.ctx.currentTime;
      this._musicNote(th.melody[i], now, 0.36, th.wave, 0.045 * this.musicVolume);
      if (i % 2 === 0) {
        this._musicNote(th.bass[i], now, 0.72, "sine", 0.052 * this.musicVolume);
      }
      this.musicStep += 1;
    }, 370);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  defeat() {
    const notes = [293.66, 261.63, 233.08, 220.0];
    notes.forEach((n, i) => this.tone(n, 0.32, "triangle", 0.11, n * 0.94, i * 0.18));
  }

  _musicNote(freq, startTime, duration, type, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  tone(freq, duration, type = "sine", volume = 0.12, endFreq = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  jump() {
    this.tone(240, 0.14, "triangle", 0.13, 520);
  }

  coin() {
    this.tone(740, 0.08, "sine", 0.1, 980);
    this.tone(988, 0.14, "sine", 0.1, 1320, 0.06);
  }

  gem() {
    this.tone(587, 0.1, "triangle", 0.12);
    this.tone(880, 0.12, "triangle", 0.12, null, 0.06);
    this.tone(1174, 0.2, "sine", 0.12, null, 0.12);
  }

  key() {
    this.tone(523, 0.1, "triangle", 0.14);
    this.tone(659, 0.1, "triangle", 0.14, null, 0.08);
    this.tone(784, 0.12, "triangle", 0.14, null, 0.16);
    this.tone(1046, 0.28, "sine", 0.14, null, 0.24);
  }

  stomp() {
    this.tone(190, 0.12, "square", 0.09, 75);
    this.tone(420, 0.12, "triangle", 0.09, 640, 0.04);
  }

  hurt() {
    this.tone(210, 0.24, "sawtooth", 0.11, 70);
  }

  portal() {
    const notes = [440, 554, 659, 880, 1108];
    notes.forEach((n, i) => this.tone(n, 0.2, "sine", 0.1, null, i * 0.06));
  }

  victory() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    notes.forEach((n, i) => this.tone(n, 0.22, "triangle", 0.12 * this.sfxVolume, null, i * 0.09));
  }

  step() {
    this.tone(115 + Math.random() * 25, 0.045, "triangle", 0.045 * this.sfxVolume, 75);
  }

  rotate() {
    this.tone(420, 0.035, "sine", 0.04 * this.sfxVolume, 510);
  }

  detect() {
    this.tone(660, 0.08, "sine", 0.09 * this.sfxVolume, 990);
  }

  bridgeActivate() {
    this.tone(440, 0.12, "triangle", 0.11 * this.sfxVolume);
    this.tone(659, 0.16, "sine", 0.11 * this.sfxVolume, null, 0.06);
    this.tone(880, 0.24, "sine", 0.1 * this.sfxVolume, null, 0.12);
  }

  crack() {
    this.tone(160, 0.09, "sawtooth", 0.08 * this.sfxVolume, 90);
  }

  collapse() {
    this.tone(120, 0.26, "sawtooth", 0.12 * this.sfxVolume, 45);
    this.tone(85, 0.3, "square", 0.07 * this.sfxVolume, 35, 0.04);
  }

  plaster() {
    this.tone(520, 0.1, "triangle", 0.1 * this.sfxVolume, 740);
    this.tone(780, 0.14, "sine", 0.09 * this.sfxVolume, 1020, 0.06);
  }
}

window.soundFX = new SoundFX();
