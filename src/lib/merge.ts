/**
 * Fusión a tres bandas (base · local · remoto) para sincronizar la PC y el celular.
 *
 * - `base` es el último estado que ambos dispositivos compartieron.
 * - Si solo un lado cambió algo, gana ese cambio (incluidos los borrados).
 * - Si ambos cambiaron la misma cosa, se fusiona campo a campo; las listas con `id`
 *   se fusionan elemento a elemento y las listas de textos como conjuntos.
 * - Sin base (primera sincronización) se hace una unión: nunca se borra nada.
 */
import type { AppData } from '../types';

type Json = unknown;

const isObj = (v: Json): v is Record<string, Json> => !!v && typeof v === 'object' && !Array.isArray(v);
const hasIds = (a: Json[]) => a.length > 0 && a.every((x) => isObj(x) && typeof x.id === 'string');

export function deepEqual(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  if (isObj(a) && isObj(b)) {
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

/** Valores en conflicto real (ambos lados cambiaron un dato simple). */
function resolveScalar(key: string, local: Json, remote: Json): Json {
  if (key === 'lastMilestoneCelebrated' && typeof local === 'number' && typeof remote === 'number') return Math.max(local, remote);
  if (key === 'lastConfirmedThrough' && typeof local === 'string' && typeof remote === 'string') return local > remote ? local : remote;
  if (key === 'onboarded') return Boolean(local) || Boolean(remote);
  if (key === 'usedCount' || key === 'defusedCount') return Math.max(Number(local) || 0, Number(remote) || 0);
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  if (local === '' && typeof remote === 'string') return remote;
  if (remote === '' && typeof local === 'string') return local;
  return local; // el dispositivo que se usa ahora tiene la última palabra
}

function mergeIdArrays(base: Json[] | undefined, local: Json[], remote: Json[]): Json[] {
  const byId = (arr: Json[] | undefined) => new Map((arr ?? []).filter(isObj).map((x) => [(x as { id: string }).id, x]));
  const b = byId(base);
  const l = byId(local);
  const r = byId(remote);
  const order = [...l.keys(), ...[...r.keys()].filter((k) => !l.has(k))];
  const out: Json[] = [];
  for (const id of order) {
    const m = merge3(b.get(id), l.get(id), r.get(id), id);
    if (m !== undefined) out.push(m);
  }
  return out;
}

function mergeSets(base: Json[] | undefined, local: Json[], remote: Json[]): Json[] {
  const key = (x: Json) => JSON.stringify(x);
  const baseSet = new Set((base ?? []).map(key));
  const lSet = new Set(local.map(key));
  const rSet = new Set(remote.map(key));
  const removed = new Set([...baseSet].filter((k) => !lSet.has(k) || !rSet.has(k)));
  const out: Json[] = [];
  const seen = new Set<string>();
  for (const x of [...local, ...remote]) {
    const k = key(x);
    if (seen.has(k) || removed.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}

export function merge3(base: Json, local: Json, remote: Json, key = ''): Json {
  if (deepEqual(local, remote)) return local;
  if (base !== undefined && deepEqual(base, local)) return remote;
  if (base !== undefined && deepEqual(base, remote)) return local;

  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {};
    const out: Record<string, Json> = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      const m = merge3(b[k], local[k], remote[k], k);
      if (m !== undefined) out[k] = m;
    }
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote)) {
    const b = Array.isArray(base) ? base : undefined;
    if (hasIds(local) || hasIds(remote)) return mergeIdArrays(b, local, remote);
    return mergeSets(b, local, remote);
  }
  // Un lado lo borró y el otro lo modificó: conservar la modificación.
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  return resolveScalar(key, local, remote);
}

/** Ajustes que pertenecen a cada dispositivo y no se sincronizan. */
const DEVICE_SETTINGS = ['theme', 'sound', 'volume', 'reducedMotion', 'pin'] as const;

/** Prepara los datos para subirlos: sin ajustes propios del dispositivo. */
export function shareable(data: AppData): AppData {
  const copy = structuredClone(data);
  for (const k of DEVICE_SETTINGS) delete (copy.settings as unknown as Record<string, unknown>)[k];
  return copy;
}

/** Un dispositivo recién instalado, sin nada registrado todavía. */
export function isFresh(d: AppData): boolean {
  return (
    Object.keys(d.days).length === 0 &&
    d.urges.length === 0 &&
    d.relapses.length === 0 &&
    d.triggers.length === 0 &&
    d.plans.length === 0 &&
    d.thoughts.length === 0 &&
    Object.values(d.steps).every((s) => s.entries.length === 0 && !s.draft) &&
    d.compass.whys.length === 0 &&
    !d.compass.letter &&
    d.friction.every((f) => !f.done)
  );
}

function withDeviceSettings(target: AppData, local: AppData): AppData {
  const out = structuredClone(target);
  for (const k of DEVICE_SETTINGS) {
    (out.settings as unknown as Record<string, unknown>)[k] = (local.settings as unknown as Record<string, unknown>)[k];
  }
  return out;
}

export function mergeAppData(base: AppData | null, local: AppData, remote: AppData): AppData {
  // Primera conexión: si un lado está vacío, se adopta el otro completo.
  if (!base) {
    if (isFresh(local) && !isFresh(remote)) return withDeviceSettings(remote, local);
    if (isFresh(remote) && !isFresh(local)) return structuredClone(local);
  }
  const merged = merge3(base ? shareable(base) : undefined, shareable(local), shareable(remote)) as AppData;
  for (const k of DEVICE_SETTINGS) {
    (merged.settings as unknown as Record<string, unknown>)[k] = (local.settings as unknown as Record<string, unknown>)[k];
  }
  // El inicio del camino nunca debe ser posterior a un día ya contado en el otro dispositivo.
  if (local.journeyStart && remote.journeyStart && (!base || (local.journeyStart !== base.journeyStart && remote.journeyStart !== base.journeyStart))) {
    merged.journeyStart = local.journeyStart < remote.journeyStart ? local.journeyStart : remote.journeyStart;
  }
  return merged;
}
