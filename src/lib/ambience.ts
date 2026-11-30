/**
 * Paisajes sonoros generados en tiempo real (sin archivos ni red):
 * olas, viento entre nubes, fogata, respiración humana, latidos y mantra «Om».
 * Todo está ecualizado para oírse en altavoces pequeños (laptop y celular).
 */
import { getAudio, soundAllowed } from './sound';

export type AmbienceKind = 'ola' | 'viento' | 'fuego';

export interface AmbienceControl {
  /** 0..1: intensidad del impulso (crece, llega a la cresta y baja) */
  setLevel(level: number): void;
  stop(): void;
}

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = ctx.sampleRate * 3;
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  noiseBuf = b;
  return b;
}

function noiseSource(ctx: AudioContext) {
  const s = ctx.createBufferSource();
  s.buffer = noise(ctx);
  s.loop = true;
  s.loopStart = Math.random();
  return s;
}

function filter(ctx: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function chain(...nodes: AudioNode[]) {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
}

// ---------------- Olas ----------------
function ocean(ctx: AudioContext, out: AudioNode): AmbienceControl {
  const src = noiseSource(ctx);
  const hp = filter(ctx, 'highpass', 140);
  const lp = filter(ctx, 'lowpass', 900, 0.5);
  const swell = ctx.createGain();
  swell.gain.value = 0;
  const level = ctx.createGain();
  level.gain.value = 0;
  chain(src, hp, lp, swell, level, out);
  // Vaivén de cada ola (~8 s): sube, rompe y se retira
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.12;
  const depth = ctx.createGain();
  depth.gain.value = 0.42;
  const offset = ctx.createConstantSource();
  offset.offset.value = 0.5;
  lfo.connect(depth);
  depth.connect(swell.gain);
  offset.connect(swell.gain);
  const lfoF = ctx.createGain();
  lfoF.gain.value = 700;
  lfo.connect(lfoF);
  lfoF.connect(lp.frequency);
  const t = ctx.currentTime;
  level.gain.setValueAtTime(0, t);
  level.gain.linearRampToValueAtTime(0.5, t + 2);
  src.start();
  lfo.start();
  offset.start();
  return {
    setLevel(l) {
      const now = ctx.currentTime;
      level.gain.setTargetAtTime(0.35 + 0.45 * l, now, 1.2);
      lp.frequency.setTargetAtTime(700 + 1400 * l, now, 1.2);
    },
    stop() {
      level.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => {
        try {
          src.stop();
          lfo.stop();
          offset.stop();
          level.disconnect();
        } catch {
          /* ya detenido */
        }
      }, 2000);
    },
  };
}

// ---------------- Viento entre nubes ----------------
function wind(ctx: AudioContext, out: AudioNode): AmbienceControl {
  const src = noiseSource(ctx);
  const bp = filter(ctx, 'bandpass', 700, 1.4);
  const bp2 = filter(ctx, 'bandpass', 1500, 3);
  const g2 = ctx.createGain();
  g2.gain.value = 0.25;
  const gust = ctx.createGain();
  gust.gain.value = 0.6;
  const level = ctx.createGain();
  level.gain.value = 0;
  chain(src, bp, gust, level, out);
  chain(src, bp2, g2, gust);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoF = ctx.createGain();
  lfoF.gain.value = 380;
  lfo.connect(lfoF);
  lfoF.connect(bp.frequency);
  const lfo2 = ctx.createOscillator();
  lfo2.frequency.value = 0.21;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.35;
  lfo2.connect(lfoG);
  lfoG.connect(gust.gain);
  const t = ctx.currentTime;
  level.gain.setValueAtTime(0, t);
  level.gain.linearRampToValueAtTime(0.7, t + 2.5);
  src.start();
  lfo.start();
  lfo2.start();
  return {
    setLevel(l) {
      const now = ctx.currentTime;
      level.gain.setTargetAtTime(0.5 + 0.6 * l, now, 1.5);
      bp.frequency.setTargetAtTime(550 + 600 * l, now, 1.5);
    },
    stop() {
      level.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      setTimeout(() => {
        try {
          src.stop();
          lfo.stop();
          lfo2.stop();
          level.disconnect();
        } catch {
          /* ya detenido */
        }
      }, 2500);
    },
  };
}

// ---------------- Fogata ----------------
function fire(ctx: AudioContext, out: AudioNode): AmbienceControl {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(out);
  // Rumor del fuego
  const src = noiseSource(ctx);
  const lp = filter(ctx, 'lowpass', 700, 0.4);
  const hp = filter(ctx, 'highpass', 120);
  const body = ctx.createGain();
  body.gain.value = 0.55;
  chain(src, hp, lp, body, level);
  // Chisporroteo: pequeños chasquidos aleatorios
  const crackleBus = ctx.createGain();
  crackleBus.gain.value = 0.9;
  const crackleHp = filter(ctx, 'highpass', 1800);
  chain(crackleBus, crackleHp, level);
  let intensity = 0.4;
  const timer = window.setInterval(() => {
    const now = ctx.currentTime;
    const n = Math.random() < 0.6 ? 1 + Math.floor(Math.random() * (1 + intensity * 4)) : 0;
    for (let i = 0; i < n; i++) {
      const s = ctx.createBufferSource();
      s.buffer = noise(ctx);
      const g = ctx.createGain();
      const at = now + Math.random() * 0.12;
      const dur = 0.004 + Math.random() * 0.02;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.3 + Math.random() * 0.7, at + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      s.connect(g);
      g.connect(crackleBus);
      s.start(at, Math.random() * 2, dur + 0.02);
    }
  }, 120);
  src.start();
  const t = ctx.currentTime;
  level.gain.setValueAtTime(0, t);
  level.gain.linearRampToValueAtTime(0.7, t + 1.5);
  return {
    setLevel(l) {
      intensity = l;
      const now = ctx.currentTime;
      level.gain.setTargetAtTime(0.5 + 0.5 * l, now, 1);
      lp.frequency.setTargetAtTime(500 + 700 * l, now, 1);
    },
    stop() {
      window.clearInterval(timer);
      level.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => {
        try {
          src.stop();
          level.disconnect();
        } catch {
          /* ya detenido */
        }
      }, 2000);
    },
  };
}

export function startAmbience(kind: AmbienceKind = 'ola'): AmbienceControl | null {
  if (!soundAllowed()) return null;
  const a = getAudio();
  if (!a) return null;
  try {
    if (kind === 'viento') return wind(a.ctx, a.out);
    if (kind === 'fuego') return fire(a.ctx, a.out);
    return ocean(a.ctx, a.out);
  } catch {
    return null;
  }
}

// ---------------- Respiración guiada ----------------
export type BreathPhase = 'inhala' | 'inhala2' | 'reten' | 'exhala' | 'pausa';

/** Sonido de respiración humana (aire por la nariz / boca) sincronizado con cada fase. */
export function breathSound(kind: BreathPhase, secs: number) {
  if (!soundAllowed() || (kind !== 'inhala' && kind !== 'inhala2' && kind !== 'exhala')) return;
  const a = getAudio();
  if (!a) return;
  const { ctx, out } = a;
  const src = noiseSource(ctx);
  const inhale = kind !== 'exhala';
  const bp = filter(ctx, 'bandpass', inhale ? 2200 : 1100, 0.6);
  const hp = filter(ctx, 'highpass', inhale ? 700 : 300);
  const g = ctx.createGain();
  const t = ctx.currentTime;
  const d = Math.max(0.6, secs);
  const peak = inhale ? 0.45 : 0.5;
  g.gain.setValueAtTime(0.0001, t);
  if (inhale) {
    g.gain.linearRampToValueAtTime(peak, t + d * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + d * 0.98);
  } else {
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.5, d * 0.15));
    g.gain.linearRampToValueAtTime(peak * 0.6, t + d * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + d * 0.97);
  }
  bp.frequency.setValueAtTime(inhale ? 1800 : 1300, t);
  bp.frequency.linearRampToValueAtTime(inhale ? 2600 : 800, t + d);
  chain(src, hp, bp, g, out);
  src.start(t);
  src.stop(t + d + 0.1);
}

/** Mantra «Ommm»: voz grave que pasa de «O» a «M» durante la exhalación. */
export function omSound(secs: number) {
  if (!soundAllowed()) return;
  const a = getAudio();
  if (!a) return;
  const { ctx, out } = a;
  const t = ctx.currentTime;
  const d = Math.max(1.5, secs);
  const base = 123.5; // Si2, voz masculina cómoda
  const voice = ctx.createGain();
  voice.gain.value = 1;
  const oscs = [1, 1.003, 0.997].map((m) => {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = base * m;
    o.connect(voice);
    return o;
  });
  // Formantes de la «O» (≈450 y 800 Hz) que se cierran en la «M» (zumbido nasal ≈250 Hz)
  const f1 = filter(ctx, 'bandpass', 450, 5);
  const f2 = filter(ctx, 'bandpass', 800, 6);
  const nasal = filter(ctx, 'lowpass', 320, 0.8);
  const g1 = ctx.createGain();
  const g2 = ctx.createGain();
  const gN = ctx.createGain();
  voice.connect(f1);
  voice.connect(f2);
  voice.connect(nasal);
  f1.connect(g1);
  f2.connect(g2);
  nasal.connect(gN);
  const env = ctx.createGain();
  g1.connect(env);
  g2.connect(env);
  gN.connect(env);
  env.connect(out);
  const oEnd = t + d * 0.55;
  g1.gain.setValueAtTime(0.9, t);
  g1.gain.linearRampToValueAtTime(0.05, oEnd + 0.3);
  g2.gain.setValueAtTime(0.5, t);
  g2.gain.linearRampToValueAtTime(0.0, oEnd + 0.3);
  gN.gain.setValueAtTime(0.05, t);
  gN.gain.linearRampToValueAtTime(0.55, oEnd + 0.3);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.085, t + 0.5);
  env.gain.setValueAtTime(0.085, t + d - 0.6);
  env.gain.linearRampToValueAtTime(0.0001, t + d);
  oscs.forEach((o) => {
    o.start(t);
    o.stop(t + d + 0.05);
  });
}

export interface HeartControl {
  stop(): void;
}

/** Latidos suaves y lentos (empiezan a 66 ppm y bajan a 56 ppm para invitar a la calma). */
export function startHeartbeat(): HeartControl | null {
  if (!soundAllowed()) return null;
  const a = getAudio();
  if (!a) return null;
  const { ctx, out } = a;
  const bus = ctx.createGain();
  bus.gain.value = 0.22;
  bus.connect(out);
  let next = ctx.currentTime + 0.2;
  let bpm = 66;
  const thump = (at: number, freq: number, amp: number) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 1.6, at);
    o.frequency.exponentialRampToValueAtTime(freq, at + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(amp, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    // Armónico para que se oiga en altavoces pequeños
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq * 2.5;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, at);
    g2.gain.exponentialRampToValueAtTime(amp * 0.35, at + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
    o.connect(g);
    o2.connect(g2);
    g.connect(bus);
    g2.connect(bus);
    o.start(at);
    o2.start(at);
    o.stop(at + 0.2);
    o2.stop(at + 0.12);
  };
  const timer = window.setInterval(() => {
    while (next < ctx.currentTime + 0.4) {
      thump(next, 62, 0.9);
      thump(next + 0.19, 52, 0.6);
      next += 60 / bpm;
      bpm = Math.max(56, bpm - 0.15);
    }
  }, 100);
  return {
    stop() {
      window.clearInterval(timer);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(() => bus.disconnect(), 800);
    },
  };
}
