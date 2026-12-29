// Web Audio API synthesizer for sci-fi sound effects
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicInterval = null;
    this.musicStep = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, endFreq, duration, type = 'square', volume = 0.12) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  laser() {
    this.playTone(760, 180, 0.1, 'sawtooth', 0.08);
  }

  enemyLaser() {
    this.playTone(420, 140, 0.12, 'square', 0.06);
  }

  hit() {
    this.playTone(180, 60, 0.09, 'triangle', 0.12);
  }

  explosion() {
    this.playTone(140, 32, 0.28, 'sawtooth', 0.16);
  }

  pickup() {
    this.playTone(520, 980, 0.12, 'sine', 0.1);
  }

  emp() {
    this.playTone(900, 90, 0.35, 'sine', 0.18);
  }

  dash() {
    this.playTone(300, 650, 0.12, 'triangle', 0.1);
  }

  shield() {
    this.playTone(340, 680, 0.22, 'sine', 0.11);
  }

  hackKey() {
    this.playTone(620, 740, 0.06, 'sine', 0.09);
  }

  hackSuccess() {
    this.playTone(523, 1046, 0.25, 'triangle', 0.14);
  }

  doorUnlock() {
    this.playTone(260, 520, 0.22, 'square', 0.1);
  }

  alarm() {
    this.playTone(880, 440, 0.25, 'sawtooth', 0.08);
  }

  victory() {
    this.playTone(440, 880, 0.35, 'triangle', 0.15);
  }

  startMusic() {
    if (this.musicInterval) return;
    const bassNotes = [110, 110, 130.8, 98, 110, 110, 146.8, 130.8];
    this.musicInterval = setInterval(() => {
      if (this.muted) return;
      const freq = bassNotes[this.musicStep % bassNotes.length];
      this.playTone(freq, freq * 0.98, 0.22, 'triangle', 0.035);
      this.musicStep++;
    }, 320);
  }
}

window.sound = new SoundEngine();
