import type { AppData, DateKey, DayRecord, UrgeEvent } from '../types';
import type { Progress } from './progress';
import { HOURS_PER_TREE, type HoursInfo } from './hours';
import { buildVillage, type VillageModel } from './village';
import { logicalTodayKey } from './dates';
import {
  FAUNA,
  MILESTONES,
  milestoneForDay,
  type FaunaUnlock,
  type LandscapeKey,
  type Milestone,
  type SpeciesKey,
} from '../content/milestones';

export const SCENE_W = 1600;
export const SCENE_H = 720;
export const HORIZON = 430;

export type TreeStage = 'brote' | 'joven' | 'adulto' | 'maduro' | 'anciano';

export const STAGE_LABEL: Record<TreeStage, string> = {
  brote: 'Brote recién plantado',
  joven: 'Árbol joven',
  adulto: 'Árbol adulto',
  maduro: 'Árbol maduro',
  anciano: 'Árbol anciano',
};

export interface TreeModel {
  id: string;
  /** Día (lógico) en que nació */
  date: DateKey;
  /** Número de árbol (1, 2, 3…) */
  number: number;
  /** Momento exacto de nacimiento (ISO) */
  bornAt: string;
  /** Horas de libertad acumuladas al nacer */
  hours: number;
  /** Día de libertad al que pertenece (1 = primeras 24 h) */
  dayNumber: number;
  /** Árboles lejanos se dibujan simplificados (rendimiento) */
  simple: boolean;
  species: SpeciesKey;
  x: number;
  y: number;
  scale: number;
  stage: TreeStage;
  age: number;
  watered: boolean;
  committed: boolean;
  milestone: Milestone | null;
  record?: DayRecord;
  seed: number;
  sway: boolean;
}

export interface FlowerModel {
  id: string;
  x: number;
  y: number;
  hue: string;
  center: string;
  size: number;
  urge: UrgeEvent;
  index: number;
}

export interface ForestModel {
  village: VillageModel | null;
  trees: TreeModel[];
  seedling: { x: number; y: number; scale: number; progress: number; nextAt: number } | null;
  flowers: FlowerModel[];
  landscape: Set<LandscapeKey>;
  fauna: Set<FaunaUnlock['key']>;
  stones: { x: number; y: number; s: number }[];
  fog: boolean;
}

// ---------- utilidades deterministas ----------
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(n: number) {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

// ---------- zonas reservadas (agua, pradera frontal) ----------
export const STREAM_PATH: [number, number][] = [
  [292, 436],
  [330, 470],
  [420, 520],
  [455, 565],
  [420, 615],
  [470, 668],
  [560, 720],
];

export const POND = { cx: 700, cy: 676, rx: 150, ry: 30 };
/** Claro del bosque donde vive la aldea (módulo Mi Aldea). */
export const VILLAGE_AREA = { cx: 1310, cy: 610, rx: 300, ry: 135 };
export function inVillage(x: number, y: number, margin = 0) {
  const ex = (x - VILLAGE_AREA.cx) / (VILLAGE_AREA.rx + margin);
  const ey = (y - VILLAGE_AREA.cy) / (VILLAGE_AREA.ry + margin * 0.5);
  return ex * ex + ey * ey < 1;
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function isReserved(x: number, y: number) {
  // arroyo
  for (let i = 0; i < STREAM_PATH.length - 1; i++) {
    const [ax, ay] = STREAM_PATH[i];
    const [bx, by] = STREAM_PATH[i + 1];
    const depth = (y - HORIZON) / (SCENE_H - HORIZON);
    if (distToSegment(x, y, ax, ay, bx, by) < 22 + depth * 46) return true;
  }
  // estanque
  const ex = (x - POND.cx) / (POND.rx + 50);
  const ey = (y - POND.cy) / (POND.ry + 34);
  if (ex * ex + ey * ey < 1) return true;
  // claro de la aldea
  if (inVillage(x, y, 30)) return true;
  return false;
}

// ---------- posiciones estables de los árboles ----------
const MAIN_SLOTS = 420;
const BACK_SLOTS = 600;
let slotCache: { x: number; y: number }[] | null = null;

function generateSlots() {
  const rand = mulberry32(20241105);
  const slots: { x: number; y: number }[] = [];
  const center = { x: 820, y: 548 };
  const pick = (count: number, region: (k: number) => () => { x: number; y: number } | null, weightY: number) => {
    const startLen = slots.length;
    for (let k = 0; k < count; k++) {
      const sample = region(k);
      let best: { x: number; y: number } | null = null;
      let bestScore = -Infinity;
      for (let c = 0; c < 14; c++) {
        const p = sample();
        if (!p) continue;
        let minD = Infinity;
        for (let j = startLen; j < slots.length; j++) {
          const d = Math.hypot(slots[j].x - p.x, (slots[j].y - p.y) * weightY);
          if (d < minD) minD = d;
        }
        const score = slots.length === startLen ? -Math.hypot(p.x - center.x, p.y - center.y) : minD;
        if (score > bestScore) {
          bestScore = score;
          best = p;
        }
      }
      slots.push(best ?? { x: center.x + (rand() - 0.5) * 200, y: center.y });
    }
  };

  // Bosque principal: crece desde el centro hacia afuera.
  pick(
    MAIN_SLOTS,
    (k) => {
      const R = Math.min(1, 0.2 + k * 0.011);
      return () => {
        for (let tries = 0; tries < 8; tries++) {
          const u = rand() * 2 - 1;
          const v = rand() * 2 - 1;
          if (u * u + v * v > 1) continue;
          const x = center.x + u * R * 760;
          const y = center.y + v * Math.min(1, R * 1.6) * 100;
          if (x < 50 || x > SCENE_W - 50 || y < 446 || y > 648) continue;
          if (isReserved(x, y)) continue;
          return { x, y };
        }
        return null;
      };
    },
    2.6,
  );

  // Colinas del fondo: árboles pequeños y lejanos.
  pick(
    BACK_SLOTS,
    () => () => {
      const x = 30 + rand() * (SCENE_W - 60);
      const y = 404 + rand() * 40;
      if (isReserved(x, y)) return null;
      return { x, y };
    },
    3,
  );
  return slots;
}

export function slotAt(i: number) {
  if (!slotCache) slotCache = generateSlots();
  if (i < slotCache.length) return slotCache[i];
  const base = slotCache[MAIN_SLOTS + ((i - slotCache.length) % BACK_SLOTS)];
  const r = hash(i);
  return { x: base.x + (r - 0.5) * 18, y: base.y - 6 - r * 6 };
}

export function depthScale(y: number) {
  if (y < 446) return (0.26 + ((y - 400) / 46) * 0.16) * 1.2;
  return (0.48 + ((y - 446) / (650 - 446)) * 0.7) * 1.3;
}

// ---------- especies ----------
const SPECIES_WEIGHT: Partial<Record<SpeciesKey, number>> = {
  pino: 3,
  abedul: 3,
  roble: 3,
  cerezo: 2.2,
  arce: 2.2,
  sauce: 1.5,
  cipres: 2,
  jacaranda: 1.6,
  ceiba: 0.8,
};

export function speciesFor(dayNumber: number): SpeciesKey {
  const m = milestoneForDay(dayNumber);
  if (m) return m.species;
  const pool = MILESTONES.filter((x) => x.days <= dayNumber && x.species !== 'ancestral').map((x) => x.species);
  const weighted = pool.map((s) => ({ s, w: SPECIES_WEIGHT[s] ?? 1 }));
  const total = weighted.reduce((a, b) => a + b.w, 0);
  let r = hash(dayNumber * 7919) * total;
  for (const { s, w } of weighted) {
    r -= w;
    if (r <= 0) return s;
  }
  return 'pino';
}

/** Especie del árbol nº n (4 árboles por día de libertad). */
export function speciesForTree(n: number): SpeciesKey {
  const day = Math.max(1, Math.ceil(n / 4));
  if (n % 4 === 0) {
    const m = milestoneForDay(n / 4);
    if (m) return m.species;
  }
  const pool = MILESTONES.filter((x) => x.days <= day && x.species !== 'ancestral').map((x) => x.species);
  const weighted = pool.map((sp) => ({ sp, w: SPECIES_WEIGHT[sp] ?? 1 }));
  const total = weighted.reduce((a, b) => a + b.w, 0);
  let r = hash(n * 7919 + 13) * total;
  for (const { sp, w } of weighted) {
    r -= w;
    if (r <= 0) return sp;
  }
  return 'pino';
}

/** Etapa según cuántos árboles nacieron después (4 por día). */
export function stageForTrees(ageTrees: number): TreeStage {
  if (ageTrees <= 1) return 'brote';
  if (ageTrees <= 8) return 'joven';
  if (ageTrees <= 24) return 'adulto';
  if (ageTrees <= 116) return 'maduro';
  return 'anciano';
}

export function stageFor(age: number): TreeStage {
  if (age <= 0) return 'brote';
  if (age <= 2) return 'joven';
  if (age <= 6) return 'adulto';
  if (age <= 29) return 'maduro';
  return 'anciano';
}

const STAGE_SCALE: Record<TreeStage, number> = {
  brote: 0.38,
  joven: 0.62,
  adulto: 0.84,
  maduro: 1,
  anciano: 1.12,
};

// ---------- flores ----------
const FLOWER_COLORS: [string, string][] = [
  ['#f4a6c0', '#ffe08a'],
  ['#ffd66b', '#c9762b'],
  ['#c5b3ff', '#ffe9a8'],
  ['#ffffff', '#f2c94c'],
  ['#ff9f80', '#fff1b8'],
  ['#8ecdf5', '#fff6c9'],
  ['#f7b2ff', '#fff'],
];

function flowerPosition(i: number) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const k = i + attempt * 997;
    const x = 40 + ((k * 0.6180339887 + 0.21) % 1) * (SCENE_W - 80);
    const y = 664 + ((k * 0.7548776662 + 0.37) % 1) * 46;
    const ex = (x - POND.cx) / (POND.rx + 20);
    const ey = (y - POND.cy) / (POND.ry + 16);
    if (ex * ex + ey * ey < 1) continue;
    if (inVillage(x, y, 10)) continue;
    return { x, y };
  }
  return { x: 60 + (i % 20) * 70, y: 700 };
}

// ---------- modelo completo ----------
export function buildForest(data: AppData, progress: Progress, hours: HoursInfo): ForestModel {
  const total = hours.births.length;
  const trees: TreeModel[] = hours.births.map((born, i) => {
    const number = i + 1;
    const slot = slotAt(i);
    const bornDate = new Date(born);
    const date = logicalTodayKey(data.settings.dayEndsAt, bornDate);
    const record = data.days[date];
    const age = total - number;
    const stage = stageForTrees(age);
    const watered = Boolean(record?.evening?.clean);
    const milestone = number % 4 === 0 ? milestoneForDay(number / 4) : null;
    let scale = depthScale(slot.y) * STAGE_SCALE[stage] * (watered ? 1.06 : 1);
    if (milestone) scale *= 1.12;
    if (milestone?.species === 'ancestral') scale *= 1.25;
    return {
      id: `tree-${number}`,
      date,
      number,
      bornAt: bornDate.toISOString(),
      hours: number * HOURS_PER_TREE,
      dayNumber: Math.ceil(number / 4),
      simple: slot.y < 446,
      species: speciesForTree(number),
      x: slot.x,
      y: slot.y,
      scale,
      stage,
      age,
      watered,
      committed: Boolean(record?.morning?.committed),
      milestone,
      record,
      seed: hash(number),
      sway: false,
    };
  });

  // Solo los árboles más cercanos se mecen (rendimiento fluido).
  [...trees]
    .filter((t) => t.y > 446)
    .sort((a, b) => b.scale - a.scale)
    .slice(0, 48)
    .forEach((t) => (t.sway = true));

  // Orden de dibujo: del fondo hacia el frente.
  trees.sort((a, b) => a.y - b.y || a.x - b.x);

  // El árbol que está creciendo ahora mismo
  const nextSlot = slotAt(total);
  const seedling: ForestModel['seedling'] = {
    x: nextSlot.x,
    y: nextSlot.y,
    scale: depthScale(nextSlot.y) * (0.55 + 0.6 * hours.nextProgress),
    progress: hours.nextProgress,
    nextAt: hours.nextTreeAt,
  };

  const surfed = data.urges.filter((u) => u.outcome === 'surfeado').sort((a, b) => (a.at < b.at ? -1 : 1));
  const flowers: FlowerModel[] = surfed.map((urge, i) => {
    const p = flowerPosition(i);
    const [hue, center] = FLOWER_COLORS[i % FLOWER_COLORS.length];
    return {
      id: `flor-${urge.id}`,
      x: p.x,
      y: p.y,
      hue,
      center,
      size: 0.85 + hash(i + 31) * 0.4 + (p.y - 664) / 160,
      urge,
      index: i + 1,
    };
  });
  flowers.sort((a, b) => a.y - b.y);

  const landscape = new Set<LandscapeKey>(MILESTONES.filter((m) => total >= m.days).map((m) => m.element));
  const fauna = new Set<FaunaUnlock['key']>(FAUNA.filter((f) => progress.surfed >= f.surfs).map((f) => f.key));

  const STONE_SPOTS = [70, 120, 170, 220, 270, 320, 370, 880, 920, 960, 95, 145, 195, 245, 295];
  const stoneCount = Math.min(STONE_SPOTS.length, data.friction.filter((f) => f.done).length);
  const stones = STONE_SPOTS.slice(0, stoneCount).map((x, i) => ({
    x,
    y: 676 + (hash(i + 5) * 26 - 6),
    s: 0.85 + hash(i + 9) * 0.35,
  }));

  const village = data.settings.foodEnabled ? buildVillage(data) : null;
  return { trees, seedling, flowers, landscape, fauna, stones, fog: progress.fog, village };
}
