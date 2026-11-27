import type { AppData, DateKey, RelapseEvent } from '../types';
import { addDays, eachDay, logicalTodayKey } from './dates';
import { nextMilestone, type Milestone } from '../content/milestones';

export interface Progress {
  today: DateKey;
  /** Días contados como libres, en orden cronológico. */
  cleanDays: DateKey[];
  totalClean: number;
  currentStreak: number;
  bestStreak: number;
  relapseDays: Set<DateKey>;
  todayClosedClean: boolean;
  todayHasRelapse: boolean;
  surfed: number;
  /** Hay una caída cuyo protocolo no se completó: neblina sobre el bosque. */
  fog: boolean;
  pendingRelapse: RelapseEvent | null;
  /** Días pasados sin ningún registro (se cuentan como libres, pero se pide confirmación amable). */
  unconfirmedDays: DateKey[];
  fortaleza: number;
  next: Milestone | null;
  /** Días que faltan para el siguiente hito. */
  toNext: number;
}

export function computeProgress(data: AppData, now: Date = new Date()): Progress {
  const today = logicalTodayKey(data.settings.dayEndsAt, now);
  const relapseDays = new Set(data.relapses.map((r) => r.date));
  const start = data.journeyStart <= today ? data.journeyStart : today;
  const yesterday = addDays(today, -1);

  const todayRec = data.days[today];
  const todayHasRelapse = relapseDays.has(today);
  const todayClosedClean = Boolean(todayRec?.evening?.clean) && !todayHasRelapse;

  const pastDays = eachDay(start, yesterday);
  const cleanDays: DateKey[] = [];
  let run = 0;
  let bestStreak = 0;
  for (const d of pastDays) {
    if (relapseDays.has(d)) {
      run = 0;
    } else {
      cleanDays.push(d);
      run++;
      bestStreak = Math.max(bestStreak, run);
    }
  }
  if (todayHasRelapse) {
    run = 0;
  } else if (todayClosedClean) {
    cleanDays.push(today);
    run++;
    bestStreak = Math.max(bestStreak, run);
  }
  const currentStreak = run;

  const confirmedThrough = data.settings.lastConfirmedThrough;
  const unconfirmedDays = pastDays.filter((d) => {
    if (confirmedThrough && d <= confirmedThrough) return false;
    if (relapseDays.has(d)) return false;
    const rec = data.days[d];
    return !rec || (!rec.morning && !rec.evening && !rec.confirmedClean);
  });

  const pendingRelapse =
    [...data.relapses].filter((r) => !r.protocolCompleted).sort((a, b) => (a.at < b.at ? 1 : -1))[0] ?? null;

  const surfed = data.urges.filter((u) => u.outcome === 'surfeado').length;
  const fortaleza = data.friction.filter((f) => f.done).length * 10 + data.plans.filter((p) => p.active).length * 5;

  const totalClean = cleanDays.length;
  const next = nextMilestone(totalClean);

  return {
    today,
    cleanDays,
    totalClean,
    currentStreak,
    bestStreak,
    relapseDays,
    todayClosedClean,
    todayHasRelapse,
    surfed,
    fog: Boolean(pendingRelapse),
    pendingRelapse,
    unconfirmedDays,
    fortaleza,
    next,
    toNext: next ? next.days - totalClean : 0,
  };
}
