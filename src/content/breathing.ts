import type { BreathCustom, BreathPatternKey } from '../types';

export type BreathKind = 'inhala' | 'inhala2' | 'reten' | 'exhala' | 'pausa';

export interface BreathStep {
  kind: BreathKind;
  secs: number;
}

export interface BreathPattern {
  key: BreathPatternKey;
  name: string;
  rhythm: string;
  desc: string;
  steps: BreathStep[];
}

export const PHASE_TEXT: Record<BreathKind, { title: string; sub: string; color: string }> = {
  inhala: { title: 'Inhala', sub: 'por la nariz, llenando el vientre', color: '#7ec897' },
  inhala2: { title: 'Un poco más', sub: 'segunda inhalación corta', color: '#a7e3bb' },
  reten: { title: 'Sostén', sub: 'sin tensión, suave', color: '#8ecdf5' },
  exhala: { title: 'Exhala', sub: 'lento, por la boca', color: '#dea86e' },
  pausa: { title: 'Descansa', sub: 'pulmones vacíos, en calma', color: '#a9b8aa' },
};

export const BREATH_PATTERNS: BreathPattern[] = [
  {
    key: 'suspiro',
    name: 'Suspiro fisiológico',
    rhythm: '2 + 1 · 6',
    desc: 'Doble inhalación y exhalación larga. La forma más rápida de bajar la activación.',
    steps: [
      { kind: 'inhala', secs: 2 },
      { kind: 'inhala2', secs: 1 },
      { kind: 'exhala', secs: 6 },
      { kind: 'pausa', secs: 1 },
    ],
  },
  {
    key: 'calma',
    name: 'Calma 4-6',
    rhythm: '4 · 6',
    desc: 'Exhalar más largo que inhalar activa el freno natural del cuerpo.',
    steps: [
      { kind: 'inhala', secs: 4 },
      { kind: 'exhala', secs: 6 },
    ],
  },
  {
    key: 'coherente',
    name: 'Coherencia 5-5',
    rhythm: '5 · 5',
    desc: 'Seis respiraciones por minuto: ritmo parejo que equilibra corazón y mente.',
    steps: [
      { kind: 'inhala', secs: 5 },
      { kind: 'exhala', secs: 5 },
    ],
  },
  {
    key: 'cuadrada',
    name: 'Cuadrada',
    rhythm: '4 · 4 · 4 · 4',
    desc: 'Cuatro tiempos iguales. Da estructura y foco cuando la mente está acelerada.',
    steps: [
      { kind: 'inhala', secs: 4 },
      { kind: 'reten', secs: 4 },
      { kind: 'exhala', secs: 4 },
      { kind: 'pausa', secs: 4 },
    ],
  },
  {
    key: 'relajante',
    name: 'Relajante 4-7-8',
    rhythm: '4 · 7 · 8',
    desc: 'Retención y exhalación muy larga. Ideal de noche o antes de dormir.',
    steps: [
      { kind: 'inhala', secs: 4 },
      { kind: 'reten', secs: 7 },
      { kind: 'exhala', secs: 8 },
    ],
  },
  {
    key: 'personalizado',
    name: 'Mi ritmo',
    rhythm: 'a tu medida',
    desc: 'Ajusta cada tiempo como te funcione mejor.',
    steps: [],
  },
];

export function customSteps(c: BreathCustom): BreathStep[] {
  const out: BreathStep[] = [{ kind: 'inhala', secs: c.inhala }];
  if (c.inhala2 > 0) out.push({ kind: 'inhala2', secs: c.inhala2 });
  if (c.reten > 0) out.push({ kind: 'reten', secs: c.reten });
  out.push({ kind: 'exhala', secs: c.exhala });
  if (c.pausa > 0) out.push({ kind: 'pausa', secs: c.pausa });
  return out;
}

export function stepsFor(key: BreathPatternKey, custom: BreathCustom): BreathStep[] {
  if (key === 'personalizado') return customSteps(custom);
  return BREATH_PATTERNS.find((p) => p.key === key)!.steps;
}

export function rhythmLabel(steps: BreathStep[]) {
  return steps.map((s) => `${PHASE_TEXT[s.kind].title.toLowerCase()} ${s.secs}`).join(' · ');
}

/** Fase actual dado el tiempo transcurrido. */
export function phaseAt(steps: BreathStep[], elapsed: number) {
  const cycle = steps.reduce((a, s) => a + s.secs, 0);
  const inCycle = elapsed % cycle;
  let acc = 0;
  for (let i = 0; i < steps.length; i++) {
    if (inCycle < acc + steps[i].secs) {
      return { index: i, step: steps[i], remaining: acc + steps[i].secs - inCycle, cycle, inCycle, cycleNo: Math.floor(elapsed / cycle) };
    }
    acc += steps[i].secs;
  }
  return { index: 0, step: steps[0], remaining: steps[0].secs, cycle, inCycle: 0, cycleNo: 0 };
}

/** Tamaño del círculo (0..1) al terminar cada fase. */
export function targetScale(steps: BreathStep[], i: number): number {
  const k = steps[i].kind;
  const hasTop = steps.some((s) => s.kind === 'inhala2');
  if (k === 'inhala') return hasTop ? 0.86 : 1;
  if (k === 'inhala2') return 1;
  if (k === 'reten') return 1;
  return 0.46; // exhala y pausa
}
