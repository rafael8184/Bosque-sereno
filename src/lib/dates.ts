import type { DateKey } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function keyFromDate(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Convierte una clave a Date al mediodía local (evita problemas con horario de verano). */
export function dateFromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function isValidKey(key: unknown): key is DateKey {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const d = dateFromKey(key);
  return keyFromDate(d) === key;
}

/** Día lógico: si el día "termina" a las 3 AM, a la 1 AM sigue siendo el día anterior. */
export function logicalTodayKey(dayEndsAt = 0, now: Date = new Date()): DateKey {
  const shifted = new Date(now.getTime() - dayEndsAt * 3600_000);
  return keyFromDate(shifted);
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = dateFromKey(key);
  d.setDate(d.getDate() + n);
  return keyFromDate(d);
}

/** Días de diferencia b - a. */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((dateFromKey(b).getTime() - dateFromKey(a).getTime()) / 86_400_000);
}

export function eachDay(from: DateKey, toInclusive: DateKey): DateKey[] {
  const out: DateKey[] = [];
  if (from > toInclusive) return out;
  let k = from;
  // límite de seguridad (más de 30 años)
  for (let i = 0; i < 12000 && k <= toInclusive; i++) {
    out.push(k);
    k = addDays(k, 1);
  }
  return out;
}

/** Progreso (0..1) del día lógico actual. */
export function dayProgress(dayEndsAt = 0, now: Date = new Date()) {
  const start = new Date(now.getTime() - dayEndsAt * 3600_000);
  start.setHours(0, 0, 0, 0);
  const startMs = start.getTime() + dayEndsAt * 3600_000;
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const endMs = end.getTime() + dayEndsAt * 3600_000;
  const p = (now.getTime() - startMs) / (endMs - startMs);
  return { progress: Math.min(1, Math.max(0, p)), msLeft: Math.max(0, endMs - now.getTime()) };
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function formatLong(key: DateKey): string {
  const d = dateFromKey(key);
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

export function formatShort(key: DateKey): string {
  const d = dateFromKey(key);
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${formatShort(keyFromDate(d))} · ${formatTime(iso)}`;
}

export function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h <= 0) return `${m} min`;
  return `${h} h ${pad(m)} min`;
}

export function monthName(m: number) {
  return MESES[m];
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h >= 5 && h < 12) return 'Buenos días';
  if (h >= 12 && h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export type DayPhase = 'amanecer' | 'dia' | 'atardecer' | 'noche';

export function dayPhase(now: Date = new Date()): DayPhase {
  const h = now.getHours() + now.getMinutes() / 60;
  if (h >= 5.5 && h < 8) return 'amanecer';
  if (h >= 8 && h < 18) return 'dia';
  if (h >= 18 && h < 20.5) return 'atardecer';
  return 'noche';
}

export type Season = 'primavera' | 'verano' | 'otono' | 'invierno';

export function seasonFor(now: Date, hemisphere: 'norte' | 'sur'): Season {
  const m = now.getMonth(); // 0..11
  // Estaciones meteorológicas (hemisferio norte)
  let s: Season;
  if (m >= 2 && m <= 4) s = 'primavera';
  else if (m >= 5 && m <= 7) s = 'verano';
  else if (m >= 8 && m <= 10) s = 'otono';
  else s = 'invierno';
  if (hemisphere === 'sur') {
    const flip: Record<Season, Season> = {
      primavera: 'otono',
      verano: 'invierno',
      otono: 'primavera',
      invierno: 'verano',
    };
    s = flip[s];
  }
  return s;
}

export const SEASON_LABEL: Record<Season, string> = {
  primavera: 'Primavera',
  verano: 'Verano',
  otono: 'Otoño',
  invierno: 'Invierno',
};

export const PHASE_LABEL: Record<DayPhase, string> = {
  amanecer: 'Amanecer',
  dia: 'Día',
  atardecer: 'Atardecer',
  noche: 'Noche',
};
