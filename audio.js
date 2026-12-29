// Lightweight Web Audio API sound synthesizer — zero external assets.
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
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
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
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
    notes.forEach((n, i) => this.tone(n, 0.22, "triangle", 0.12, null, i * 0.09));
  }
}

window.soundFX = new SoundFX();
