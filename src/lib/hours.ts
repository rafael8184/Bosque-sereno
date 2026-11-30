/**
 * Tiempo de abstinencia en horas: cada 6 horas acumuladas nace un árbol.
 * El tiempo se cuenta en tramos entre caídas. Una caída solo interrumpe el árbol que
 * estaba creciendo; los árboles ya nacidos nunca se pierden.
 */
import type { AppData, RelapseEvent } from '../types';
import { dateFromKey, keyFromDate } from './dates';
import { TRIGGER_TIMES } from '../content/habits';

export const HOURS_PER_TREE = 6;
const TREE_MS = HOURS_PER_TREE * 3600_000;

export interface HoursInfo {
  /** Momento (ms) en que nació cada árbol, en orden. */
  births: number[];
  totalHours: number;
  /** Horas del tramo actual (desde la última caída o el inicio). */
  streakHours: number;
  nextTreeAt: number;
  /** 0..1 del árbol que está creciendo ahora */
  nextProgress: number;
  start: number;
}

/** Momento aproximado de una caída. */
export function relapseInstant(r: RelapseEvent): number {
  const at = new Date(r.at);
  if (keyFromDate(at) === r.date) return at.getTime();
  const tt = TRIGGER_TIMES.find((t) => r.trigger.includes(`[${t.label}]`));
  const d = dateFromKey(r.date);
  if (tt) d.setHours(tt.hour, 0, 0, 0);
  else d.setHours(23, 59, 0, 0);
  return d.getTime();
}

/** Inicio del camino: medianoche del día de inicio, o el momento de instalar si empezó ese mismo día. */
export function journeyStartInstant(data: AppData): number {
  const d = dateFromKey(data.journeyStart);
  d.setHours(0, 0, 0, 0);
  const created = new Date(data.createdAt).getTime();
  if (Number.isFinite(created) && keyFromDate(new Date(created)) === data.journeyStart) return Math.max(d.getTime(), created);
  return d.getTime();
}

export function computeHours(data: AppData, now: Date = new Date()): HoursInfo {
  const end = now.getTime();
  const start = Math.min(journeyStartInstant(data), end);
  const cuts = data.relapses
    .map(relapseInstant)
    .filter((t) => t > start && t <= end)
    .sort((a, b) => a - b);
  const births: number[] = [];
  let segStart = start;
  let total = 0;
  for (const segEnd of [...cuts, end]) {
    const len = Math.max(0, segEnd - segStart);
    total += len;
    for (let k = 1; k * TREE_MS <= len; k++) births.push(segStart + k * TREE_MS);
    if (segEnd !== end) segStart = segEnd;
  }
  const streak = Math.max(0, end - segStart);
  const grown = Math.floor(streak / TREE_MS);
  return {
    births,
    totalHours: total / 3600_000,
    streakHours: streak / 3600_000,
    nextTreeAt: segStart + (grown + 1) * TREE_MS,
    nextProgress: (streak % TREE_MS) / TREE_MS,
    start,
  };
}
