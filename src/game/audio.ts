// Multi-layered procedural Web Audio API sound synthesizer — zero external audio dependencies.
// Synthesizes realistic laser fire, multi-stage explosions, forcefield shields, and mechanical relay audio.

import type { BulletEffectId } from './customization';

interface LoopNodes {
  stop: () => void;
  gain: GainNode;
  update?: (intensity: number) => void;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private softClipCurve: Float32Array<ArrayBuffer> | null = null;
  private muted = false;

  // Continuous ambient loops (energy shield barrier hum + carried relay electromagnetic hum)
  private shieldLoop: LoopNodes | null = null;
  private shieldLoopActive = false;
  private relayLoop: LoopNodes | null = null;
  private relayLoopActive = false;

  // Dynamic procedural synth-pulse combat music engine
  private musicMuted = false;
  private musicIntensity: 'off' | 'calm' | 'combat' | 'boss' = 'off';
  private musicTimer: number | null = null;
  private musicStep = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusicTimer();
    } else if (this.musicIntensity !== 'off' && !this.muted) {
      this.ensureMusicTimer();
    }
  }

  public setMusicIntensity(intensity: 'off' | 'calm' | 'combat' | 'boss'): void {
    if (this.musicIntensity === intensity) return;
    this.musicIntensity = intensity;
    if (intensity === 'off' || this.muted || this.musicMuted) {
      this.stopMusicTimer();
      return;
    }
    this.ensureMusicTimer();
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private ensureMusicTimer(): void {
    this.stopMusicTimer();
    if (this.muted || this.musicMuted || this.musicIntensity === 'off') return;
    const stepMs = this.musicIntensity === 'boss' ? 145 : this.musicIntensity === 'combat' ? 185 : 270;
    this.musicTimer = window.setInterval(() => {
      this.triggerMusicStep();
    }, stepMs);
  }

  private triggerMusicStep(): void {
    if (this.muted || this.musicMuted || this.musicIntensity === 'off') return;
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const step = this.musicStep % 16;
    this.musicStep += 1;

    // Sci-fi minor bassline progression (D minor tactical pulse)
    const bassScale =
      this.musicIntensity === 'boss'
        ? [73.42, 73.42, 87.31, 73.42, 110.0, 98.0, 82.41, 73.42]
        : [73.42, 73.42, 87.31, 98.0, 65.41, 65.41, 82.41, 73.42];
    const bassFreq = bassScale[Math.floor(step / 2) % bassScale.length];

    // Pulsing analog synth bass
    if (this.musicIntensity === 'boss' || step % 2 === 0) {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = this.musicIntensity === 'calm' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(bassFreq, now);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(
        this.musicIntensity === 'boss' ? 520 : this.musicIntensity === 'combat' ? 360 : 210,
        now,
      );
      filt.Q.value = 3.0;
      const vol = this.musicIntensity === 'boss' ? 0.055 : this.musicIntensity === 'combat' ? 0.042 : 0.025;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(filt);
      filt.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.155);
    }

    // Tactical kick drum on beats 0, 4, 8, 12 during combat/boss
    if (this.musicIntensity !== 'calm' && step % 4 === 0) {
      const kick = ctx.createOscillator();
      const kg = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(112, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      kg.gain.setValueAtTime(this.musicIntensity === 'boss' ? 0.095 : 0.065, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      kick.connect(kg);
      kg.connect(out);
      kick.start(now);
      kick.stop(now + 0.11);
    }

    // High arpeggio tension lead during boss phase
    if (this.musicIntensity === 'boss' && step % 2 === 1) {
      const arp = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66];
      const lead = ctx.createOscillator();
      const lg = ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(arp[Math.floor(step / 2) % arp.length], now);
      lg.gain.setValueAtTime(0.024, now);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      lead.connect(lg);
      lg.connect(out);
      lead.start(now);
      lead.stop(now + 0.12);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, now, 0.025);
    }
    if (muted) {
      this.stopAllLoops();
      this.stopMusicTimer();
    } else if (!this.musicMuted && this.musicIntensity !== 'off') {
      this.ensureMusicTimer();
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.initAudioGraph(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private initAudioGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.85;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.16;

    this.masterGain.connect(this.compressor);
    this.compressor.connect(ctx.destination);

    // Pre-generate 2s stereo white noise buffer
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const white = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = white.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    this.whiteNoiseBuffer = white;

    // Pre-generate 2s warm pink/brownish noise buffer (Paul Kellet's filter) for realistic explosions
    const pink = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = pink.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    }
    this.pinkNoiseBuffer = pink;

    // Soft analog saturation curve for punchy plasma & blast transients
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    this.softClipCurve = curve;
  }

  private ready(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.masterGain };
  }

  private createNoiseSource(ctx: AudioContext, kind: 'white' | 'pink'): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = kind === 'pink' ? this.pinkNoiseBuffer : this.whiteNoiseBuffer;
    src.loop = true;
    return src;
  }

  private createSaturator(ctx: AudioContext): WaveShaperNode {
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;
    shaper.oversample = '2x';
    return shaper;
  }

  // ---- Continuous Loops: Energy Shield Dome & Relay Carry Core ----

  public setShieldHum(active: boolean): void {
    if (this.muted || !active) {
      if (this.shieldLoopActive && this.shieldLoop && this.ctx) {
        this.shieldLoopActive = false;
        const loop = this.shieldLoop;
        this.shieldLoop = null;
        const now = this.ctx.currentTime;
        loop.gain.gain.cancelScheduledValues(now);
        loop.gain.gain.setTargetAtTime(0.0001, now, 0.045);
        window.setTimeout(() => loop.stop(), 200);
      }
      return;
    }

    if (this.shieldLoopActive) return;
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.setTargetAtTime(0.052, now, 0.08);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 4.2;

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = 116;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 174.6; // Fifth harmonic shimmer

    // Subtle shimmer LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 4.8;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 135;

    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    this.shieldLoopActive = true;
    this.shieldLoop = {
      gain,
      stop: () => {
        try {
          osc1.stop();
          osc2.stop();
          lfo.stop();
          osc1.disconnect();
          osc2.disconnect();
          lfo.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // already stopped
        }
      },
    };
  }

  public setRelayCarryHum(carrying: boolean, moveRatio = 0): void {
    if (this.muted || !carrying) {
      if (this.relayLoopActive && this.relayLoop && this.ctx) {
        this.relayLoopActive = false;
        const loop = this.relayLoop;
        this.relayLoop = null;
        const now = this.ctx.currentTime;
        loop.gain.gain.cancelScheduledValues(now);
        loop.gain.gain.setTargetAtTime(0.0001, now, 0.06);
        window.setTimeout(() => loop.stop(), 240);
      }
      return;
    }

    if (this.relayLoopActive && this.relayLoop) {
      this.relayLoop.update?.(moveRatio);
      return;
    }

    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.setTargetAtTime(0.06, now, 0.12);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 185;
    filter.Q.value = 2.6;

    const coreOsc = ctx.createOscillator();
    coreOsc.type = 'sawtooth';
    coreOsc.frequency.value = 66;

    const harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = 'sine';
    harmonicOsc.frequency.value = 132.7;

    // Gentle electromagnetic throb LFO (speeds up slightly while player carries & walks)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 2.4;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;

    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    coreOsc.connect(filter);
    harmonicOsc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    coreOsc.start(now);
    harmonicOsc.start(now);
    lfo.start(now);

    this.relayLoopActive = true;
    this.relayLoop = {
      gain,
      update: (speed) => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const clamped = Math.max(0, Math.min(1, speed));
        lfo.frequency.setTargetAtTime(2.3 + clamped * 3.1, t, 0.12);
        filter.frequency.setTargetAtTime(175 + clamped * 75, t, 0.12);
      },
      stop: () => {
        try {
          coreOsc.stop();
          harmonicOsc.stop();
          lfo.stop();
          coreOsc.disconnect();
          harmonicOsc.disconnect();
          lfo.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // already stopped
        }
      },
    };
  }

  public stopAllLoops(): void {
    this.setShieldHum(false);
    this.setRelayCarryHum(false, 0);
  }

  // ---- 1. Realistic Multi-Layered Laser Rifle Fire ----

  public playPlayerShot(pitchMult = 1, effectId?: BulletEffectId): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const jitter = 0.965 + Math.random() * 0.07;
    const pm = pitchMult * jitter;

    const isRail = effectId === 'crimson_rail';
    const isArc = effectId === 'emerald_arc';
    const isSolar = effectId === 'solar_lance';
    const isSupernova = effectId === 'supernova_burst';
    const isQuantum = effectId === 'void_helix';

    const shaper = this.createSaturator(ctx);
    const shotBus = ctx.createGain();
    shotBus.gain.value = 0.85;
    shaper.connect(shotBus);
    shotBus.connect(out);

    // Layer A: High-energy FM Laser Sweep Core
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const coreFilter = ctx.createBiquadFilter();
    const coreGain = ctx.createGain();

    carrier.type = isRail ? 'sawtooth' : isArc ? 'square' : isQuantum ? 'triangle' : 'sawtooth';
    mod.type = 'sine';

    const startFreq = (isRail ? 980 : isArc ? 2150 : isSupernova ? 2350 : 1680) * pm;
    const endFreq = (isRail ? 95 : isArc ? 290 : isSolar ? 160 : 195) * pm;
    const dur = isRail ? 0.165 : isSupernova ? 0.145 : 0.115;

    carrier.frequency.setValueAtTime(startFreq, now);
    carrier.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    mod.frequency.setValueAtTime((isArc ? 420 : isQuantum ? 260 : 185) * pm, now);
    mod.frequency.exponentialRampToValueAtTime(55, now + dur);
    modGain.gain.setValueAtTime(isArc ? 520 : isSupernova ? 440 : 210, now);
    modGain.gain.exponentialRampToValueAtTime(10, now + dur);

    coreFilter.type = 'bandpass';
    coreFilter.frequency.setValueAtTime(isRail ? 1400 : 2800, now);
    coreFilter.frequency.exponentialRampToValueAtTime(isRail ? 320 : 620, now + dur);
    coreFilter.Q.value = isQuantum ? 3.8 : 1.9;

    coreGain.gain.setValueAtTime(0.001, now);
    coreGain.gain.linearRampToValueAtTime(isRail ? 0.19 : 0.16, now + 0.004);
    coreGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(coreFilter);
    coreFilter.connect(coreGain);
    coreGain.connect(shaper);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + dur + 0.015);
    mod.stop(now + dur + 0.015);

    // Layer B: Mechanical Trigger & Ionized Air Snap (filtered white noise transient)
    const snap = this.createNoiseSource(ctx, 'white');
    const snapFilter = ctx.createBiquadFilter();
    const snapGain = ctx.createGain();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(isSolar || isSupernova ? 3800 : 3100, now);
    snapFilter.frequency.exponentialRampToValueAtTime(1100, now + 0.045);
    snapFilter.Q.value = 1.4;

    snapGain.gain.setValueAtTime(0.14, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

    snap.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(out);
    snap.start(now, Math.random() * 1.2);
    snap.stop(now + 0.055);

    // Layer C: Punchy Low-End Shoulder Kick (gives the rifle physical weight)
    const kick = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(isRail ? 185 : 152, now);
    kick.frequency.exponentialRampToValueAtTime(46, now + (isRail ? 0.11 : 0.075));

    kickGain.gain.setValueAtTime(isRail ? 0.24 : 0.16, now);
    kickGain.gain.exponentialRampToValueAtTime(0.001, now + (isRail ? 0.115 : 0.08));

    kick.connect(kickGain);
    kickGain.connect(shaper);
    kick.start(now);
    kick.stop(now + (isRail ? 0.125 : 0.09));

    // Optional high harmonic starfire tail for Supernova / Quantum
    if (isSupernova || isQuantum) {
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(isSupernova ? 3100 * pm : 1960 * pm, now);
      shimmer.frequency.exponentialRampToValueAtTime(isSupernova ? 980 : 720, now + 0.12);
      shimmerGain.gain.setValueAtTime(0.055, now);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(out);
      shimmer.start(now);
      shimmer.stop(now + 0.14);
    }
  }

  public playEnemyShot(isScout = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = isScout ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime((isScout ? 760 : 390) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime((isScout ? 220 : 105) * jitter, now + 0.115);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isScout ? 1450 : 780, now);
    filter.Q.value = 2.2;

    gain.gain.setValueAtTime(isScout ? 0.075 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.135);

    // Subtle mechanical chirp burst
    const puff = this.createNoiseSource(ctx, 'white');
    const puffFilter = ctx.createBiquadFilter();
    const puffGain = ctx.createGain();
    puffFilter.type = 'highpass';
    puffFilter.frequency.value = isScout ? 2400 : 1500;
    puffGain.gain.setValueAtTime(0.035, now);
    puffGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    puff.connect(puffFilter);
    puffFilter.connect(puffGain);
    puffGain.connect(out);
    puff.start(now, Math.random());
    puff.stop(now + 0.04);
  }

  public playHit(crit = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Metallic armor impact transient
    const noise = this.createNoiseSource(ctx, 'white');
    const bp = ctx.createBiquadFilter();
    const ng = ctx.createGain();
    bp.type = 'bandpass';
    bp.frequency.value = crit ? 3200 : 2100;
    bp.Q.value = 2.8;
    ng.gain.setValueAtTime(crit ? 0.12 : 0.08, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(now, Math.random());
    noise.stop(now + 0.045);

    // Crisp confirmation ping (harmonic bell on Boss core critical hit)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = crit ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(crit ? 1180 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(crit ? 1760 : 390, now + 0.055);
    gain.gain.setValueAtTime(crit ? 0.13 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (crit ? 0.095 : 0.055));
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // ---- 2. Realistic Multi-Layered Explosions (Enemy & Boss) ----

  public playEnemyDestroyed(isBoss = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (isBoss) {
      // Multi-stage colossal reactor explosion with 3 staggered blasts + deep seismic rumble
      this.triggerExplosionLayer(ctx, out, now, 1.0, 0.72);
      this.triggerExplosionLayer(ctx, out, now + 0.22, 0.9, 0.85);
      this.triggerExplosionLayer(ctx, out, now + 0.48, 1.35, 1.15);

      // Reactor core power-down screech
      const core = ctx.createOscillator();
      const coreGain = ctx.createGain();
      core.type = 'sawtooth';
      const coreFilt = ctx.createBiquadFilter();
      coreFilt.type = 'lowpass';
      coreFilt.frequency.setValueAtTime(1600, now);
      coreFilt.frequency.exponentialRampToValueAtTime(110, now + 1.15);
      core.frequency.setValueAtTime(460, now);
      core.frequency.exponentialRampToValueAtTime(42, now + 1.15);
      coreGain.gain.setValueAtTime(0.14, now);
      coreGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      core.connect(coreFilt);
      coreFilt.connect(coreGain);
      coreGain.connect(out);
      core.start(now);
      core.stop(now + 1.25);
      return;
    }

    this.triggerExplosionLayer(ctx, out, now, 0.82, 0.48);
  }

  private triggerExplosionLayer(
    ctx: AudioContext,
    out: AudioNode,
    t0: number,
    intensity: number,
    duration: number,
  ): void {
    const shaper = this.createSaturator(ctx);
    shaper.connect(out);

    // 1. Sub-Bass Concussive Boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, t0);
    sub.frequency.exponentialRampToValueAtTime(26, t0 + duration * 0.85);
    subGain.gain.setValueAtTime(0.32 * intensity, t0);
    subGain.gain.exponentialRampToValueAtTime(0.001, t0 + duration * 0.92);
    sub.connect(subGain);
    subGain.connect(shaper);
    sub.start(t0);
    sub.stop(t0 + duration);

    // 2. Fiery Blast Wave (sweeping resonant lowpass pink noise)
    const blast = this.createNoiseSource(ctx, 'pink');
    const blastFilter = ctx.createBiquadFilter();
    const blastGain = ctx.createGain();
    blastFilter.type = 'lowpass';
    blastFilter.frequency.setValueAtTime(2900, t0);
    blastFilter.frequency.exponentialRampToValueAtTime(135, t0 + duration);
    blastFilter.Q.value = 1.6;

    blastGain.gain.setValueAtTime(0.001, t0);
    blastGain.gain.linearRampToValueAtTime(0.34 * intensity, t0 + 0.012);
    blastGain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    blast.connect(blastFilter);
    blastFilter.connect(blastGain);
    blastGain.connect(shaper);
    blast.start(t0, Math.random() * 0.8);
    blast.stop(t0 + duration + 0.04);

    // 3. Metallic Shrapnel & Electrical Arc Crackle
    const debris = this.createNoiseSource(ctx, 'white');
    const debrisFilter = ctx.createBiquadFilter();
    const debrisGain = ctx.createGain();
    debrisFilter.type = 'bandpass';
    debrisFilter.frequency.setValueAtTime(3600, t0);
    debrisFilter.frequency.exponentialRampToValueAtTime(950, t0 + duration * 0.65);
    debrisFilter.Q.value = 2.4;

    debrisGain.gain.setValueAtTime(0.14 * intensity, t0 + 0.01);
    debrisGain.gain.exponentialRampToValueAtTime(0.001, t0 + duration * 0.72);

    debris.connect(debrisFilter);
    debrisFilter.connect(debrisGain);
    debrisGain.connect(out);
    debris.start(t0, Math.random());
    debris.stop(t0 + duration * 0.75);

    // 4. Robotic Chassis Short-Circuit Pitch Drop
    const metal = ctx.createOscillator();
    const metalGain = ctx.createGain();
    metal.type = 'sawtooth';
    metal.frequency.setValueAtTime(420 + Math.random() * 140, t0);
    metal.frequency.exponentialRampToValueAtTime(64, t0 + duration * 0.55);
    metalGain.gain.setValueAtTime(0.08 * intensity, t0);
    metalGain.gain.exponentialRampToValueAtTime(0.001, t0 + duration * 0.58);
    metal.connect(metalGain);
    metalGain.connect(out);
    metal.start(t0);
    metal.stop(t0 + duration * 0.6);
  }

  // ---- 3. Energy Shield Activation, Impact Deflection & Shatter ----

  public playShieldToggle(active: boolean): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Harmonic forcefield swell / power-down
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    filt.type = 'bandpass';
    filt.Q.value = 3.2;

    if (active) {
      osc1.frequency.setValueAtTime(175, now);
      osc1.frequency.exponentialRampToValueAtTime(440, now + 0.22);
      osc2.frequency.setValueAtTime(262, now);
      osc2.frequency.exponentialRampToValueAtTime(660, now + 0.22);
      filt.frequency.setValueAtTime(340, now);
      filt.frequency.exponentialRampToValueAtTime(1600, now + 0.22);
    } else {
      osc1.frequency.setValueAtTime(420, now);
      osc1.frequency.exponentialRampToValueAtTime(135, now + 0.19);
      osc2.frequency.setValueAtTime(630, now);
      osc2.frequency.exponentialRampToValueAtTime(200, now + 0.19);
      filt.frequency.setValueAtTime(1400, now);
      filt.frequency.exponentialRampToValueAtTime(260, now + 0.19);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc1.connect(filt);
    osc2.connect(filt);
    filt.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);

    // Ionized air whoosh sweep
    const air = this.createNoiseSource(ctx, 'white');
    const airFilt = ctx.createBiquadFilter();
    const airGain = ctx.createGain();
    airFilt.type = 'bandpass';
    airFilt.Q.value = 4.5;
    airFilt.frequency.setValueAtTime(active ? 500 : 1900, now);
    airFilt.frequency.exponentialRampToValueAtTime(active ? 2200 : 420, now + 0.2);
    airGain.gain.setValueAtTime(0.07, now);
    airGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    air.connect(airFilt);
    airFilt.connect(airGain);
    airGain.connect(out);
    air.start(now, Math.random());
    air.stop(now + 0.22);
  }

  public playShieldHit(absorbedHeavy = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Resonant FM plasma ripple deflection
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();

    carrier.type = 'sine';
    mod.type = 'triangle';
    const base = absorbedHeavy ? 440 : 860 + Math.random() * 140;
    carrier.frequency.setValueAtTime(base, now);
    carrier.frequency.exponentialRampToValueAtTime(base * 0.45, now + (absorbedHeavy ? 0.22 : 0.14));

    mod.frequency.setValueAtTime(absorbedHeavy ? 95 : 175, now);
    modGain.gain.setValueAtTime(absorbedHeavy ? 340 : 240, now);
    modGain.gain.exponentialRampToValueAtTime(15, now + 0.15);

    gain.gain.setValueAtTime(absorbedHeavy ? 0.22 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (absorbedHeavy ? 0.24 : 0.15));

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(gain);
    gain.connect(out);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + 0.26);
    mod.stop(now + 0.26);

    // Electric spark crackle on barrier surface
    const spark = this.createNoiseSource(ctx, 'white');
    const sf = ctx.createBiquadFilter();
    const sg = ctx.createGain();
    sf.type = 'highpass';
    sf.frequency.value = 2600;
    sg.gain.setValueAtTime(absorbedHeavy ? 0.15 : 0.085, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    spark.connect(sf);
    sf.connect(sg);
    sg.connect(out);
    spark.start(now, Math.random());
    spark.stop(now + 0.09);

    if (absorbedHeavy) {
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(135, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      tg.gain.setValueAtTime(0.24, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      thud.connect(tg);
      tg.connect(out);
      thud.start(now);
      thud.stop(now + 0.21);
    }
  }

  public playShieldBreak(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Crystalline energy shards shattering
    const shards = [2450, 1820, 1340, 880];
    shards.forEach((freq, idx) => {
      const t0 = now + idx * 0.032;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t0 + 0.11);
      gain.gain.setValueAtTime(0.09, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    });

    // Shatter noise burst
    const shatter = this.createNoiseSource(ctx, 'white');
    const sf = ctx.createBiquadFilter();
    const sg = ctx.createGain();
    sf.type = 'bandpass';
    sf.frequency.setValueAtTime(3200, now);
    sf.frequency.exponentialRampToValueAtTime(650, now + 0.28);
    sf.Q.value = 1.8;
    sg.gain.setValueAtTime(0.18, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    shatter.connect(sf);
    sf.connect(sg);
    sg.connect(out);
    shatter.start(now, Math.random());
    shatter.stop(now + 0.32);

    // Capacitor collapse power-down sweep
    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = 'sawtooth';
    const df = ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.setValueAtTime(900, now);
    df.frequency.exponentialRampToValueAtTime(110, now + 0.36);
    drop.frequency.setValueAtTime(340, now);
    drop.frequency.exponentialRampToValueAtTime(48, now + 0.36);
    dg.gain.setValueAtTime(0.16, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    drop.connect(df);
    df.connect(dg);
    dg.connect(out);
    drop.start(now);
    drop.stop(now + 0.4);
  }

  // ---- 4. Mechanical & Electromagnetic Relay Carry / Install Audio ----

  public playRelayAction(kind: 'pickup' | 'drop' | 'install' | 'charged'): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (kind === 'pickup') {
      // Metallic servo clamp click + magnetic lift whine
      this.triggerMechanicalClick(ctx, out, now, 1850, 0.12);
      this.triggerMechanicalClick(ctx, out, now + 0.055, 2400, 0.09);

      const lift = ctx.createOscillator();
      const liftHarm = ctx.createOscillator();
      const lg = ctx.createGain();
      lift.type = 'triangle';
      liftHarm.type = 'sine';
      lift.frequency.setValueAtTime(180, now + 0.03);
      lift.frequency.exponentialRampToValueAtTime(430, now + 0.26);
      liftHarm.frequency.setValueAtTime(360, now + 0.03);
      liftHarm.frequency.exponentialRampToValueAtTime(645, now + 0.26);
      lg.gain.setValueAtTime(0.001, now + 0.03);
      lg.gain.linearRampToValueAtTime(0.13, now + 0.08);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      lift.connect(lg);
      liftHarm.connect(lg);
      lg.connect(out);
      lift.start(now + 0.03);
      liftHarm.start(now + 0.03);
      lift.stop(now + 0.32);
      liftHarm.stop(now + 0.32);
      return;
    }

    if (kind === 'drop') {
      // Heavy tripod thud on ground + leg latch click
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(125, now);
      thud.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      tg.gain.setValueAtTime(0.24, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      thud.connect(tg);
      tg.connect(out);
      thud.start(now);
      thud.stop(now + 0.17);

      const grit = this.createNoiseSource(ctx, 'pink');
      const gf = ctx.createBiquadFilter();
      const gg = ctx.createGain();
      gf.type = 'lowpass';
      gf.frequency.value = 900;
      gg.gain.setValueAtTime(0.16, now);
      gg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      grit.connect(gf);
      gf.connect(gg);
      gg.connect(out);
      grit.start(now, Math.random());
      grit.stop(now + 0.12);

      this.triggerMechanicalClick(ctx, out, now + 0.07, 1300, 0.11);
      return;
    }

    if (kind === 'install') {
      // Heavy socket lock-in thud + pressurized air seal + harmonic power-on triad
      const clunk = ctx.createOscillator();
      const cg = ctx.createGain();
      clunk.type = 'sine';
      clunk.frequency.setValueAtTime(140, now);
      clunk.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      cg.gain.setValueAtTime(0.26, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      clunk.connect(cg);
      cg.connect(out);
      clunk.start(now);
      clunk.stop(now + 0.19);

      // Pneumatic air lock hiss
      const hiss = this.createNoiseSource(ctx, 'white');
      const hf = ctx.createBiquadFilter();
      const hg = ctx.createGain();
      hf.type = 'bandpass';
      hf.frequency.setValueAtTime(2800, now + 0.05);
      hf.frequency.exponentialRampToValueAtTime(1200, now + 0.25);
      hf.Q.value = 2.5;
      hg.gain.setValueAtTime(0.11, now + 0.05);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      hiss.connect(hf);
      hf.connect(hg);
      hg.connect(out);
      hiss.start(now + 0.05, Math.random());
      hiss.stop(now + 0.29);

      // Rising synchronization lock chord
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t0 = now + 0.1 + idx * 0.065;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.11, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      });
      return;
    }

    // 'charged': Luminous energy surge + crisp confirmation arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      const t0 = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.11, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  }

  private triggerMechanicalClick(
    ctx: AudioContext,
    out: AudioNode,
    t0: number,
    freq: number,
    vol: number,
  ): void {
    const src = this.createNoiseSource(ctx, 'white');
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = 5.5;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.028);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(t0, Math.random());
    src.stop(t0 + 0.032);
  }

  // ---- 5. Tactical Movement, Boss Attacks, Pickups & Fanfare ----

  public playDash(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Pressurized thruster air-burst whoosh
    const air = this.createNoiseSource(ctx, 'white');
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filt.type = 'bandpass';
    filt.Q.value = 2.0;
    filt.frequency.setValueAtTime(420, now);
    filt.frequency.exponentialRampToValueAtTime(2400, now + 0.065);
    filt.frequency.exponentialRampToValueAtTime(520, now + 0.19);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    air.connect(filt);
    filt.connect(gain);
    gain.connect(out);
    air.start(now, Math.random());
    air.stop(now + 0.22);

    // Subtle turbine jet lift tone
    const jet = ctx.createOscillator();
    const jg = ctx.createGain();
    jet.type = 'sine';
    jet.frequency.setValueAtTime(190, now);
    jet.frequency.exponentialRampToValueAtTime(540, now + 0.14);
    jg.gain.setValueAtTime(0.08, now);
    jg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    jet.connect(jg);
    jg.connect(out);
    jet.start(now);
    jet.stop(now + 0.17);
  }

  public playBossTelegraph(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(78, now);
    osc1.frequency.exponentialRampToValueAtTime(240, now + 0.75);
    osc2.frequency.setValueAtTime(81.5, now);
    osc2.frequency.exponentialRampToValueAtTime(247, now + 0.75);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(220, now);
    filt.frequency.exponentialRampToValueAtTime(1450, now + 0.75);
    filt.Q.value = 5.0;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    osc1.connect(filt);
    osc2.connect(filt);
    filt.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.82);
    osc2.stop(now + 0.82);
  }

  public playBossShockwave(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Massive seismic ground shockwave
    this.triggerExplosionLayer(ctx, out, now, 1.15, 0.72);
  }

  public playPickup(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playAchievementUnlock(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playOutcome(victory: boolean): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const freqs = victory ? [440, 554.37, 659.25, 880] : [329.63, 293.66, 246.94, 185];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      filt.type = 'lowpass';
      filt.frequency.value = victory ? 2400 : 950;
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  // ---- 6. PUBG Tactical Equipment, Reload, Loot & Consumable SFX ----

  public playReload(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Magazine eject mechanical click
    this.triggerMechanicalClick(ctx, out, now, 1650, 0.14);
    this.triggerMechanicalClick(ctx, out, now + 0.08, 1150, 0.1);

    // Capacitor slide-in chime & lock bolt snap
    this.triggerMechanicalClick(ctx, out, now + 0.36, 2200, 0.16);
    const charge = ctx.createOscillator();
    const cg = ctx.createGain();
    charge.type = 'triangle';
    charge.frequency.setValueAtTime(240, now + 0.38);
    charge.frequency.exponentialRampToValueAtTime(720, now + 0.56);
    cg.gain.setValueAtTime(0.001, now + 0.38);
    cg.gain.linearRampToValueAtTime(0.09, now + 0.42);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    charge.connect(cg);
    cg.connect(out);
    charge.start(now + 0.38);
    charge.stop(now + 0.6);
  }

  public playWeaponSwitch(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.triggerMechanicalClick(ctx, out, now, 1950, 0.12);
    this.triggerMechanicalClick(ctx, out, now + 0.065, 2750, 0.1);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.06, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now + 0.05);
    osc.stop(now + 0.16);
  }

  public playLootPickup(highTier = false): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.triggerMechanicalClick(ctx, out, now, 2100, 0.1);
    const notes = highTier ? [587.33, 880, 1174.66, 1567.98] : [523.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.03 + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(highTier ? 0.1 : 0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playConsumableUse(isDrink: boolean): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (isDrink) {
      // Carbonated pressurized energy canister hiss + rising vitality chime
      const hiss = this.createNoiseSource(ctx, 'white');
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(3600, now);
      filt.frequency.exponentialRampToValueAtTime(1600, now + 0.24);
      filt.Q.value = 2.0;
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      hiss.connect(filt);
      filt.connect(gain);
      gain.connect(out);
      hiss.start(now, Math.random());
      hiss.stop(now + 0.28);

      [440, 659.25, 880].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + 0.12 + i * 0.06;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.085, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return;
    }

    // Medical / Shield kit injector seal + warm restorative triad
    this.triggerMechanicalClick(ctx, out, now, 2500, 0.11);
    [392, 523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.05 + i * 0.065;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.095, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playEnergyNova(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Deep sub-bass plasma detonation drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.62);

    // High-voltage electric shockwave sweep
    const zap = ctx.createOscillator();
    const zapFilter = ctx.createBiquadFilter();
    const zapGain = ctx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(920, now);
    zap.frequency.exponentialRampToValueAtTime(140, now + 0.42);
    zapFilter.type = 'bandpass';
    zapFilter.frequency.setValueAtTime(2200, now);
    zapFilter.frequency.exponentialRampToValueAtTime(360, now + 0.42);
    zapFilter.Q.value = 3.2;
    zapGain.gain.setValueAtTime(0.18, now);
    zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    zap.connect(zapFilter);
    zapFilter.connect(zapGain);
    zapGain.connect(out);
    zap.start(now);
    zap.stop(now + 0.47);

    // Filtered noise pressure wave
    const noise = this.createNoiseSource(ctx, 'pink');
    const nFilt = ctx.createBiquadFilter();
    const nGain = ctx.createGain();
    nFilt.type = 'lowpass';
    nFilt.frequency.setValueAtTime(3400, now);
    nFilt.frequency.exponentialRampToValueAtTime(220, now + 0.5);
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    noise.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(out);
    noise.start(now, Math.random());
    noise.stop(now + 0.55);
  }

  public playDroneDeploy(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Coaxial turbine spin-up
    const rotor = ctx.createOscillator();
    const rGain = ctx.createGain();
    rotor.type = 'triangle';
    rotor.frequency.setValueAtTime(140, now);
    rotor.frequency.exponentialRampToValueAtTime(520, now + 0.34);
    rGain.gain.setValueAtTime(0.08, now);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    rotor.connect(rGain);
    rGain.connect(out);
    rotor.start(now);
    rotor.stop(now + 0.4);

    // Autonomous telemetry lock triad
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.06 + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playOverdriveActivate(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Rising reactor power surge
    const surge = ctx.createOscillator();
    const sGain = ctx.createGain();
    surge.type = 'sawtooth';
    surge.frequency.setValueAtTime(196, now);
    surge.frequency.exponentialRampToValueAtTime(784, now + 0.36);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(600, now);
    filt.frequency.exponentialRampToValueAtTime(3800, now + 0.36);
    sGain.gain.setValueAtTime(0.14, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    surge.connect(filt);
    filt.connect(sGain);
    sGain.connect(out);
    surge.start(now);
    surge.stop(now + 0.44);

    this.triggerMechanicalClick(ctx, out, now + 0.32, 2600, 0.12);
  }

  // ---- 7. Slide, Melee Plasma Slash, Auto-Turret, Tactical Ping & Supply Purchase SFX ----

  public playSlide(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const grit = this.createNoiseSource(ctx, 'pink');
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1400, now);
    filt.frequency.exponentialRampToValueAtTime(380, now + 0.32);
    filt.Q.value = 1.6;
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    grit.connect(filt);
    filt.connect(gain);
    gain.connect(out);
    grit.start(now, Math.random());
    grit.stop(now + 0.36);
  }

  public playMeleeSlash(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Plasma blade sweep
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.19);
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(2400, now);
    filt.frequency.exponentialRampToValueAtTime(480, now + 0.19);
    filt.Q.value = 2.4;
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.22);

    const whoosh = this.createNoiseSource(ctx, 'white');
    const wf = ctx.createBiquadFilter();
    const wg = ctx.createGain();
    wf.type = 'highpass';
    wf.frequency.value = 1600;
    wg.gain.setValueAtTime(0.14, now);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    whoosh.connect(wf);
    wf.connect(wg);
    wg.connect(out);
    whoosh.start(now, Math.random());
    whoosh.stop(now + 0.18);
  }

  public playTurretShot(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1240 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.065);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.072);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPing(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [880, 1318.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playSupplyBuy(): void {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.triggerMechanicalClick(ctx, out, now, 2200, 0.12);
    [523.25, 659.25, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.04 + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public dispose(): void {
    this.stopAllLoops();
    this.stopMusicTimer();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
    }
  }
}
