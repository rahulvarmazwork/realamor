/**
 * Procedural Web Audio API synthesizer.
 * Includes digging/building/movement FX, species-pitched bird chirps,
 * melee combat sounds, boss slams/roars/fanfare, and a dynamic boss battle loop.
 */

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bossMusicInterval: number | null = null;
  private bossMusicStep = 0;
  private bossMusicActive = false;

  muted = false;
  volume = 0.55;
  reduceLoudEffects = false;
  muteWhenMinimized = true;
  categoryVolumes = {
    music: 0.55,
    sfx: 0.8,
    environment: 0.65,
    weapons: 0.8,
    enemies: 0.75,
    npcs: 0.7,
    ui: 0.65,
    bossMusic: 0.8,
  };

  setAudioSettings(audio: {
    master: number;
    music: number;
    sfx: number;
    environment: number;
    weapons: number;
    enemies: number;
    npcs: number;
    ui: number;
    bossMusic: number;
    reduceLoudEffects: boolean;
    muteWhenMinimized: boolean;
  }): void {
    this.volume = Math.max(0, Math.min(1, audio.master / 100));
    this.categoryVolumes = {
      music: audio.music / 100,
      sfx: audio.sfx / 100,
      environment: audio.environment / 100,
      weapons: audio.weapons / 100,
      enemies: audio.enemies / 100,
      npcs: audio.npcs / 100,
      ui: audio.ui / 100,
      bossMusic: audio.bossMusic / 100,
    };
    this.reduceLoudEffects = audio.reduceLoudEffects;
    this.muteWhenMinimized = audio.muteWhenMinimized;
  }

  private vol(cat: keyof AudioEngine['categoryVolumes']): number {
    const raw = this.volume * this.categoryVolumes[cat];
    return this.reduceLoudEffects ? Math.min(0.45, raw * 0.72) : raw;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.bossMusicActive && this.bossMusicInterval === null) {
      this.startBossMusicTimer();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * 0.28);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    if (this.muteWhenMinimized && typeof document !== 'undefined' && document.hidden) return null;
    return this.ctx;
  }

  playDigTick(isHard: boolean): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHard ? 'triangle' : 'square';
    const base = isHard ? 240 + Math.random() * 90 : 120 + Math.random() * 45;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.48, now + 0.045);

    gain.gain.setValueAtTime(0.08 * this.vol('sfx'), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playBlockBreak(isHard: boolean): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isHard ? 980 : 480, now);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2 * this.vol('sfx'), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.12);
    }

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(isHard ? 190 : 135, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    thudGain.gain.setValueAtTime(0.16 * this.volume, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.105);
  }

  playPlace(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210 + Math.random() * 28, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.065);
    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playJump(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
    gain.gain.setValueAtTime(0.1 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.105);
  }

  playLand(speed: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const intensity = Math.min(1, Math.max(0.2, speed / 380));
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.075);
    gain.gain.setValueAtTime(0.14 * intensity * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playPickup(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + Math.random() * 80, now);
    osc.frequency.exponentialRampToValueAtTime(860 + Math.random() * 80, now + 0.085);
    gain.gain.setValueAtTime(0.09 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.115);
  }

  playTooHard(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
    gain.gain.setValueAtTime(0.08 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playSwordSwing(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.12);
    filter.Q.setValueAtTime(0.9, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 * this.vol('weapons'), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.14);
  }

  playHit(isPlayer = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isPlayer ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isPlayer ? 190 : 280 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(isPlayer ? 70 : 95, now + 0.09);
    gain.gain.setValueAtTime((isPlayer ? 0.18 : 0.13) * this.vol(isPlayer ? 'sfx' : 'enemies'), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.105);
  }

  playCreatureDeath(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.18);
    gain.gain.setValueAtTime(0.16 * this.vol('enemies'), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playBirdChirp(pitchHz: number, squawk = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = squawk ? 'sawtooth' : 'sine';
    const base = pitchHz * (0.94 + Math.random() * 0.12);
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(squawk ? base * 0.72 : base * 1.38, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(squawk ? base * 0.58 : base * 1.05, now + 0.11);
    gain.gain.setValueAtTime(0.045 * this.vol('environment'), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playBossRoar(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    gain.gain.setValueAtTime(0.24 * this.vol('enemies'), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  playBossSlam(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.28);
    gain.gain.setValueAtTime(0.28 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playVictoryFanfare(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }

  playCraftChime(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.09 * this.vol('ui'), now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.18);
    });
  }

  private ambientInterval: number | null = null;
  ambientEnabled = true;

  setAmbientMusicEnabled(enabled: boolean): void {
    this.ambientEnabled = enabled;
    if (!enabled && this.ambientInterval !== null) {
      window.clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    } else if (enabled && this.ambientInterval === null && !this.bossMusicActive) {
      this.startAmbientTimer();
    }
  }

  private startAmbientTimer(): void {
    if (typeof window === 'undefined' || this.ambientInterval !== null) return;
    const notes = [261.6, 293.7, 329.6, 392.0, 440.0, 523.25];
    this.ambientInterval = window.setInterval(() => {
      const ctx = this.ready();
      if (!ctx || !this.ambientEnabled || this.bossMusicActive) return;
      if (Math.random() < 0.35) return; // gentle breathing rests
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032 * this.vol('music'), now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    }, 1150);
  }

  /** Toggle procedural rhythmic boss battle music loop. */
  setBossMusicActive(active: boolean): void {
    this.bossMusicActive = active;
    if (active) {
      if (this.ambientInterval !== null) {
        window.clearInterval(this.ambientInterval);
        this.ambientInterval = null;
      }
      if (this.bossMusicInterval === null) {
        this.startBossMusicTimer();
      }
    } else {
      if (this.bossMusicInterval !== null) {
        window.clearInterval(this.bossMusicInterval);
        this.bossMusicInterval = null;
      }
      if (this.ambientEnabled && this.ambientInterval === null) {
        this.startAmbientTimer();
      }
    }
  }

  private startBossMusicTimer(): void {
    if (typeof window === 'undefined') return;
    const pattern = [110, 110, 130.8, 110, 146.8, 130.8, 98, 123.5];
    this.bossMusicStep = 0;
    this.bossMusicInterval = window.setInterval(() => {
      const ctx = this.ready();
      if (!ctx || !this.bossMusicActive) return;
      const freq = pattern[this.bossMusicStep % pattern.length];
      this.bossMusicStep++;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, now);
      gain.gain.setValueAtTime(0.055 * this.vol('bossMusic'), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }, 205);
  }

  dispose(): void {
    this.setBossMusicActive(false);
    if (this.ambientInterval !== null) {
      window.clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
  }
}
