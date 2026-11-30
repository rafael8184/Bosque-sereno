/**
 * Sonidos suaves generados en tiempo real con Web Audio (sin archivos ni red).
 * Campanas pentatónicas cálidas: nunca estridentes.
 */
export type SoundKind = 'tap' | 'commit' | 'surf' | 'water' | 'clear' | 'milestone' | 'breath-in' | 'breath-out';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = 0.6;

export function configureSound(opts: { enabled: boolean; volume: number }) {
  enabled = opts.enabled;
  volume = opts.volume;
  if (master && ctx) master.gain.setTargetAtTime(volume * 0.32, ctx.currentTime, 0.05);
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume * 0.32;
    // Eco muy sutil para dar sensación de espacio
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.23;
    const fb = ctx.createGain();
    fb.gain.value = 0.22;
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    master.connect(ctx.destination);
    master.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function bell(freq: number, start: number, dur = 1.4, gain = 0.5) {
  const c = audio();
  if (!c || !master) return;
  const t = c.currentTime + start;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(master);
  const partials: [number, number][] = [
    [1, 1],
    [2.0, 0.18],
    [3.01, 0.06],
  ];
  for (const [mult, amp] of partials) {
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq * mult;
    og.gain.value = amp;
    o.connect(og);
    og.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

function drop(start: number, from = 1500, to = 620) {
  const c = audio();
  if (!c || !master) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + 0.16);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + 0.4);
}

function swell(freqA: number, freqB: number, dur: number) {
  const c = audio();
  if (!c || !master) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freqA, t);
  o.frequency.linearRampToValueAtTime(freqB, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + dur * 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const N = { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.5 };

export function play(kind: SoundKind) {
  if (!enabled || volume <= 0) return;
  try {
    switch (kind) {
      case 'tap':
        bell(N.E5, 0, 0.45, 0.18);
        break;
      case 'commit':
        bell(N.G4, 0, 1.4, 0.4);
        bell(N.C5, 0.14, 1.8, 0.45);
        break;
      case 'surf':
        bell(N.C5, 0, 1.6, 0.4);
        bell(N.E5, 0.12, 1.6, 0.38);
        bell(N.G5, 0.24, 1.8, 0.36);
        bell(N.C6, 0.38, 2.2, 0.34);
        break;
      case 'water':
        drop(0, 1500, 640);
        drop(0.18, 1250, 560);
        bell(N.A5, 0.36, 1.4, 0.2);
        break;
      case 'clear': {
        const notes = [N.C6, N.A5, N.E6, N.G5, N.D6, N.C6];
        notes.forEach((f, i) => bell(f, i * 0.16, 1.8, 0.2));
        break;
      }
      case 'milestone':
        bell(N.C5, 0, 2.4, 0.32);
        bell(N.E5, 0.05, 2.4, 0.3);
        bell(N.G5, 0.1, 2.4, 0.28);
        bell(N.A5, 0.6, 2.6, 0.3);
        bell(N.C6, 0.9, 3, 0.3);
        break;
      case 'breath-in':
        swell(220, 330, 2.2);
        break;
      case 'breath-out':
        swell(330, 196, 4);
        break;
    }
  } catch {
    // El audio nunca debe romper la app.
  }
}

/** Tono breve y suave que marca el inicio de cada fase de la respiración. */
export function breathCue(kind: 'inhala' | 'inhala2' | 'reten' | 'exhala' | 'pausa', secs: number) {
  if (!enabled || volume <= 0) return;
  try {
    const d = Math.max(0.8, Math.min(secs, 6));
    if (kind === 'inhala') swell(220, 330, d);
    else if (kind === 'inhala2') swell(330, 392, Math.min(d, 1.2));
    else if (kind === 'exhala') swell(330, 196, d);
    else bell(kind === 'reten' ? 523.25 : 392, 0, 1.1, 0.12);
  } catch {
    /* nunca romper la app por el audio */
  }
}

export interface OceanControl {
  setLevel(level: number): void;
  stop(): void;
}

/**
 * Sonido de olas generado en tiempo real (ruido filtrado con un vaivén lento de ~8 s).
 * `setLevel` (0..1) sigue la intensidad de la ola del impulso: crece, llega a la cresta y se calma.
 */
export function startOcean(): OceanControl | null {
  if (!enabled || volume <= 0) return null;
  const c = audio();
  if (!c || !master) return null;
  try {
    const len = c.sampleRate * 4;
    const buffer = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // ruido marrón: grave y suave
        data[i] = last * 3.5;
      }
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    filter.Q.value = 0.4;
    const swellGain = c.createGain();
    swellGain.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.125;
    const lfoDepth = c.createGain();
    lfoDepth.gain.value = 0.1;
    lfo.connect(lfoDepth);
    lfoDepth.connect(swellGain.gain);
    src.connect(filter);
    filter.connect(swellGain);
    swellGain.connect(master);
    const t = c.currentTime;
    swellGain.gain.setValueAtTime(0, t);
    swellGain.gain.linearRampToValueAtTime(0.25, t + 2.5);
    src.start();
    lfo.start();
    let stopped = false;
    return {
      setLevel(level) {
        if (stopped) return;
        const l = Math.min(1, Math.max(0, level));
        const now = c.currentTime;
        swellGain.gain.setTargetAtTime(0.14 + 0.32 * l, now, 1.5);
        lfoDepth.gain.setTargetAtTime(0.06 + 0.14 * l, now, 1.5);
        filter.frequency.setTargetAtTime(380 + 900 * l, now, 1.5);
      },
      stop() {
        if (stopped) return;
        stopped = true;
        const now = c.currentTime;
        swellGain.gain.cancelScheduledValues(now);
        swellGain.gain.setTargetAtTime(0, now, 0.5);
        window.setTimeout(() => {
          try {
            src.stop();
            lfo.stop();
            swellGain.disconnect();
          } catch {
            /* ya detenido */
          }
        }, 2500);
      },
    };
  } catch {
    return null;
  }
}
