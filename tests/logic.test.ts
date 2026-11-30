import { describe, expect, it } from 'vitest';
import { addDays, dayProgress, diffDays, eachDay, isValidKey, keyFromDate, logicalTodayKey, seasonFor } from '../src/lib/dates';
import { createInitialData, normalizeData } from '../src/lib/data';
import { computeProgress } from '../src/lib/progress';
import { buildForest, slotAt, speciesFor, speciesForTree, stageFor, stageForTrees } from '../src/lib/forest';
import { computeHours } from '../src/lib/hours';
import { computeInsights } from '../src/lib/insights';
import { defuse } from '../src/content/act';
import { MILESTONES, nextMilestone } from '../src/content/milestones';
import type { AppData } from '../src/types';

const NOW = new Date(2026, 10, 27, 15, 0, 0); // 27 nov 2026, 15:00 local
const TODAY = keyFromDate(NOW);

function dataWith(partial: Partial<AppData> = {}, startOffset = -10): AppData {
  const d = createInitialData(NOW);
  d.settings.onboarded = true;
  d.journeyStart = addDays(TODAY, startOffset);
  return { ...d, ...partial };
}

describe('fechas', () => {
  it('suma y resta días cruzando meses y años', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364);
    expect(eachDay('2026-11-25', '2026-11-27')).toEqual(['2026-11-25', '2026-11-26', '2026-11-27']);
  });
  it('valida claves de fecha', () => {
    expect(isValidKey('2026-02-29')).toBe(false);
    expect(isValidKey('2028-02-29')).toBe(true);
    expect(isValidKey('hola')).toBe(false);
  });
  it('respeta el día lógico cuando el día termina de madrugada', () => {
    const late = new Date(2026, 10, 28, 1, 30);
    expect(logicalTodayKey(0, late)).toBe('2026-11-28');
    expect(logicalTodayKey(3, late)).toBe('2026-11-27');
    const p = dayProgress(0, new Date(2026, 10, 27, 12, 0));
    expect(p.progress).toBeCloseTo(0.5, 2);
  });
  it('invierte las estaciones en el hemisferio sur', () => {
    expect(seasonFor(NOW, 'norte')).toBe('otono');
    expect(seasonFor(NOW, 'sur')).toBe('primavera');
  });
});

describe('progreso y rachas', () => {
  it('cuenta los días pasados como libres y hoy solo al cerrar el día', () => {
    const d = dataWith();
    let p = computeProgress(d, NOW);
    expect(p.totalClean).toBe(10);
    expect(p.currentStreak).toBe(10);
    expect(p.todayClosedClean).toBe(false);
    d.days[TODAY] = { date: TODAY, evening: { at: NOW.toISOString(), clean: true, wentWell: '', trigger: '', hadTrigger: false, gratitude: '' } };
    p = computeProgress(d, NOW);
    expect(p.totalClean).toBe(11);
    expect(p.currentStreak).toBe(11);
  });

  it('una caída reinicia la racha pero NO borra los días acumulados', () => {
    const d = dataWith();
    d.relapses.push({
      id: 'r', date: addDays(TODAY, -4), at: NOW.toISOString(), trigger: '', emotion: [], permissionThought: '', newBarrier: '',
      selfCompassionDone: false, protocolCompleted: false,
    });
    const p = computeProgress(d, NOW);
    expect(p.totalClean).toBe(9);
    expect(p.currentStreak).toBe(3);
    expect(p.bestStreak).toBe(6);
    expect(p.fog).toBe(true);
    d.relapses[0].protocolCompleted = true;
    expect(computeProgress(d, NOW).fog).toBe(false);
  });

  it('una caída hoy deja la racha en 0 aunque el cierre diga limpio', () => {
    const d = dataWith();
    d.days[TODAY] = { date: TODAY, evening: { at: NOW.toISOString(), clean: true, wentWell: '', trigger: '', hadTrigger: false, gratitude: '' } };
    d.relapses.push({ id: 'r', date: TODAY, at: NOW.toISOString(), trigger: '', emotion: [], permissionThought: '', newBarrier: '', selfCompassionDone: true, protocolCompleted: true });
    const p = computeProgress(d, NOW);
    expect(p.currentStreak).toBe(0);
    expect(p.totalClean).toBe(10);
  });

  it('pide confirmar con amabilidad los días sin registro', () => {
    const d = dataWith({}, -5);
    d.settings.lastConfirmedThrough = addDays(TODAY, -3);
    d.days[addDays(TODAY, -2)] = { date: addDays(TODAY, -2), morning: { at: '', committed: true, halt: [], intention: '' } };
    const p = computeProgress(d, NOW);
    expect(p.unconfirmedDays).toEqual([addDays(TODAY, -1)]);
  });

  it('calcula fortaleza por barreras y planes', () => {
    const d = dataWith();
    d.friction[0].done = true;
    d.friction[1].done = true;
    d.plans.push({ id: 'p', when: [], ifText: 'x', thenText: 'y', halt: [], active: true, createdAt: '', usedCount: 0 });
    expect(computeProgress(d, NOW).fortaleza).toBe(25);
  });

  it('informa el siguiente hito', () => {
    expect(nextMilestone(0)?.days).toBe(1);
    expect(nextMilestone(7)?.days).toBe(14);
    expect(nextMilestone(365)).toBeNull();
    expect(MILESTONES.map((m) => m.days)).toEqual([1, 3, 7, 14, 21, 30, 60, 90, 180, 365]);
  });
});

describe('bosque (un árbol cada 6 horas)', () => {
  it('nace un árbol cada 6 horas acumuladas y una flor por ola surfeada', () => {
    const d = dataWith({}, -30);
    d.createdAt = new Date(2026, 0, 1).toISOString();
    d.urges.push({ id: 'u1', at: NOW.toISOString(), halt: ['soledad'], outcome: 'surfeado', waves: 1 });
    d.urges.push({ id: 'u2', at: NOW.toISOString(), halt: [], outcome: 'caida', waves: 1 });
    const p = computeProgress(d, NOW);
    const h = computeHours(d, NOW);
    // 30 días completos + 15 h de hoy = 735 h → 122 árboles
    expect(Math.round(h.totalHours)).toBe(30 * 24 + 15);
    expect(h.births).toHaveLength(122);
    expect(h.nextProgress).toBeCloseTo(0.5, 2);
    const f = buildForest(d, p, h);
    expect(f.trees).toHaveLength(122);
    expect(f.flowers).toHaveLength(1);
    expect(f.seedling?.progress).toBeCloseTo(0.5, 2);
    expect(f.landscape.has('estanque')).toBe(true);
  });

  it('el primer día cuenta desde que se instaló la app', () => {
    const d = createInitialData(new Date(2026, 10, 27, 8, 0));
    const h = computeHours(d, new Date(2026, 10, 27, 15, 0));
    expect(h.births).toHaveLength(1); // 7 h → 1 árbol
    expect(Math.round(h.streakHours)).toBe(7);
  });

  it('una caída detiene solo el árbol que crecía; los anteriores se quedan', () => {
    const d = dataWith({}, -1); // desde ayer 00:00
    d.createdAt = new Date(2026, 0, 1).toISOString();
    const before = computeHours(d, NOW).births.length; // 39 h → 6 árboles
    expect(before).toBe(6);
    // caída hoy a las 9:30 (33,5 h desde el inicio)
    d.relapses.push({ id: 'r', date: TODAY, at: new Date(2026, 10, 27, 9, 30).toISOString(), trigger: '', emotion: [], permissionThought: '', newBarrier: '', selfCompassionDone: true, protocolCompleted: true });
    const h = computeHours(d, NOW);
    // tramo 1: 33,5 h → 5 árboles; tramo 2: 5,5 h → 0
    expect(h.births).toHaveLength(5);
    expect(h.streakHours).toBeCloseTo(5.5, 5);
    expect(new Date(h.nextTreeAt).getHours()).toBe(15);
  });

  it('los árboles hito usan la especie desbloqueada y las posiciones son estables', () => {
    expect(speciesForTree(4)).toBe('pino');
    expect(speciesForTree(28)).toBe('roble');
    expect(speciesForTree(365 * 4)).toBe('ancestral');
    for (let n = 1; n < 1460; n++) if (n !== 1460) expect(speciesForTree(n)).not.toBe('ancestral');
    for (let n = 1; n <= 8; n++) expect(speciesForTree(n)).toBe('pino'); // antes del día 3 solo pinos
    expect(speciesFor(7)).toBe('roble');
    const a = slotAt(5);
    expect(slotAt(5)).toEqual(a);
    expect(stageForTrees(0)).toBe('brote');
    expect(stageForTrees(200)).toBe('anciano');
    expect(stageFor(40)).toBe('anciano');
  });

  it('la neblina aparece con una caída pendiente y el bosque sigue completo', () => {
    const d = dataWith({}, -20);
    d.createdAt = new Date(2026, 0, 1).toISOString();
    const treesBefore = computeHours(d, NOW).births.length;
    d.relapses.push({ id: 'r', date: addDays(TODAY, -1), at: NOW.toISOString(), trigger: '', emotion: [], permissionThought: '', newBarrier: '', selfCompassionDone: false, protocolCompleted: false });
    const h = computeHours(d, NOW);
    const f = buildForest(d, computeProgress(d, NOW), h);
    expect(f.fog).toBe(true);
    expect(f.trees.length).toBeGreaterThanOrEqual(treesBefore - 1);
  });

  it('las posiciones de 4000 árboles son válidas', () => {
    for (let i = 0; i < 4000; i += 37) {
      const s = slotAt(i);
      expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(1600);
    }
  });
});

describe('estadísticas', () => {
  it('detecta la franja de riesgo y la tasa de éxito', () => {
    const d = dataWith();
    const mk = (h: number, outcome: 'surfeado' | 'caida', before: number, after: number) => {
      const t = new Date(NOW);
      t.setHours(h, 10);
      return { id: Math.random().toString(), at: t.toISOString(), halt: ['cansancio' as const], intensityBefore: before, intensityAfter: after, outcome, waves: 1 };
    };
    d.urges.push(mk(22, 'surfeado', 8, 3), mk(23, 'surfeado', 9, 2), mk(22, 'caida', 9, 9), mk(10, 'surfeado', 6, 2));
    const ins = computeInsights(d, computeProgress(d, NOW), NOW);
    expect(ins.riskWindow?.from).toBe(22);
    expect(ins.sos.rate).toBeCloseTo(0.75);
    expect(ins.halt[0].key).toBe('cansancio');
    expect(ins.sos.avgBefore).toBeCloseTo(23 / 3);
    expect(ins.months.length).toBeGreaterThan(0);
    expect(ins.messages.length).toBeGreaterThan(0);
  });
});

describe('datos', () => {
  it('normaliza datos dañados sin lanzar errores', () => {
    const n = normalizeData({ settings: { theme: 'neon', volume: 9 }, days: { 'mal': {}, '2026-11-01': { evening: { clean: true } } }, urges: [null, { outcome: 'raro' }] });
    expect(n.settings.theme).toBe('dark');
    expect(n.settings.volume).toBe(1);
    expect(Object.keys(n.days)).toEqual(['2026-11-01']);
    expect(n.urges).toHaveLength(1);
    expect(n.urges[0].outcome).toBe('surfeado');
    expect(n.friction.length).toBeGreaterThan(5);
    expect(normalizeData('basura').version).toBe(1);
  });
  it('ida y vuelta JSON conserva todo', () => {
    const d = dataWith();
    d.compass.whys.push('Por mi familia');
    d.steps['1'] = { status: 'integrado', entries: [{ id: 'e', at: NOW.toISOString(), text: 'hola' }], draft: '' };
    const back = normalizeData(JSON.parse(JSON.stringify(d)));
    expect(back.compass.whys).toEqual(['Por mi familia']);
    expect(back.steps['1'].entries[0].text).toBe('hola');
    expect(back.journeyStart).toBe(d.journeyStart);
    expect(back.friction.map((f) => f.label)).toEqual(d.friction.map((f) => f.label));
    // normalizar es idempotente
    expect(JSON.stringify(normalizeData(JSON.parse(JSON.stringify(back))))).toBe(JSON.stringify(back));
  });
  it('la defusión toma distancia del pensamiento', () => {
    expect(defuse('«Me lo merezco».').noticing).toBe('Estoy teniendo el pensamiento de que «Me lo merezco».');
  });
});
