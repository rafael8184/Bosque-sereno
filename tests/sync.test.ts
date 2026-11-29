import { beforeEach, describe, expect, it } from 'vitest';
import { webcrypto } from 'crypto';
import { createInitialData, normalizeData } from '../src/lib/data';
import { addDays, keyFromDate } from '../src/lib/dates';
import { isFresh, merge3, mergeAppData, shareable } from '../src/lib/merge';
import { decryptSync, encryptSync, parseEnvelope } from '../src/lib/syncCrypto';
import { loadBase, reconcile, saveBase, syncOnce, WrongPasswordError, type SyncTransport } from '../src/lib/sync';
import type { AppData } from '../src/types';

if (!globalThis.crypto) (globalThis as unknown as { crypto: Crypto }).crypto = webcrypto as Crypto;
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
};

const NOW = new Date(2026, 10, 27, 15);
const TODAY = keyFromDate(NOW);

function pcData(): AppData {
  const d = createInitialData(NOW);
  d.settings.onboarded = true;
  d.settings.name = 'Andrés';
  d.journeyStart = addDays(TODAY, -40);
  d.urges.push({ id: 'u1', at: NOW.toISOString(), halt: ['soledad'], outcome: 'surfeado', waves: 1 });
  d.friction[0].done = true;
  d.compass.whys.push('Por mi hija');
  return normalizeData(d);
}

function memTransport(): SyncTransport & { content: string | null } {
  const t = {
    content: null as string | null,
    async read() {
      return t.content;
    },
    async write(c: string) {
      t.content = c;
    },
  };
  return t;
}

describe('fusión a tres bandas', () => {
  it('toma el cambio del lado que cambió, incluidos borrados', () => {
    const base = { a: 1, list: [{ id: 'x', v: 1 }, { id: 'y', v: 1 }], tags: ['a', 'b'] };
    const local = { a: 2, list: [{ id: 'x', v: 1 }], tags: ['a', 'b', 'c'] };
    const remote = { a: 1, list: [{ id: 'x', v: 1 }, { id: 'y', v: 1 }, { id: 'z', v: 1 }], tags: ['a'] };
    expect(merge3(base, local, remote)).toEqual({ a: 2, list: [{ id: 'x', v: 1 }, { id: 'z', v: 1 }], tags: ['a', 'c'] });
  });

  it('un iPhone recién instalado adopta todo el progreso de la PC', () => {
    const phone = createInitialData(NOW);
    phone.settings.theme = 'light';
    expect(isFresh(phone)).toBe(true);
    const m = mergeAppData(null, phone, pcData());
    expect(m.settings.name).toBe('Andrés');
    expect(m.journeyStart).toBe(addDays(TODAY, -40));
    expect(m.urges).toHaveLength(1);
    expect(m.settings.theme).toBe('light'); // ajuste propio del celular
  });

  it('cambios distintos en cada dispositivo se suman', () => {
    const base = pcData();
    const pc = structuredClone(base);
    const phone = structuredClone(base);
    pc.days[TODAY] = { date: TODAY, morning: { at: NOW.toISOString(), committed: true, halt: [], intention: 'Caminar' } };
    phone.urges.push({ id: 'u2', at: NOW.toISOString(), halt: [], outcome: 'surfeado', waves: 1 });
    phone.days[TODAY] = { date: TODAY, evening: { at: NOW.toISOString(), clean: true, wentWell: 'Bien', trigger: '', hadTrigger: false, gratitude: '' } };
    phone.friction[0].done = false; // desmarcó una barrera en el celular
    const m = mergeAppData(base, pc, phone);
    expect(m.urges.map((u) => u.id)).toEqual(['u1', 'u2']);
    expect(m.days[TODAY].morning?.intention).toBe('Caminar');
    expect(m.days[TODAY].evening?.clean).toBe(true);
    expect(m.friction[0].done).toBe(false);
  });

  it('no sube los ajustes propios del dispositivo', () => {
    const d = pcData();
    d.settings.pin = { salt: 's', hash: 'h' };
    const s = shareable(d) as unknown as { settings: Record<string, unknown> };
    expect(s.settings.pin).toBeUndefined();
    expect(s.settings.theme).toBeUndefined();
    expect(s.settings.name).toBe('Andrés');
  });
});

describe('cifrado de sincronización', () => {
  it('ida y vuelta y contraseña incorrecta', async () => {
    const raw = await encryptSync('{"hola":"ñ🌲"}', 'clave-larga', 'PC');
    const env = parseEnvelope(raw)!;
    expect(raw).not.toContain('hola');
    expect(await decryptSync(env, 'clave-larga')).toBe('{"hola":"ñ🌲"}');
    expect(await decryptSync(env, 'otra')).toBeNull();
    const again = parseEnvelope(await encryptSync('x', 'clave-larga', 'iPhone', env))!;
    expect(again.sal).toBe(env.sal);
    expect(again.iv).not.toBe(env.iv);
  });
});

describe('ciclo completo PC ↔ iPhone', () => {
  beforeEach(() => store.clear());

  it('sincroniza en ambos sentidos y detecta contraseña distinta', async () => {
    const t = memTransport();
    // PC sube primero
    let pc = pcData();
    const r1 = await syncOnce(pc, 'secreto', t, 'PC');
    expect(r1.pushed).toBe(true);
    const pcBase = loadBase();
    // iPhone nuevo descarga
    saveBase(null);
    let phone = createInitialData(NOW);
    const r2 = await syncOnce(phone, 'secreto', t, 'iPhone');
    phone = r2.merged;
    expect(r2.changedLocal).toBe(true);
    expect(phone.urges).toHaveLength(1);
    // iPhone surfea una ola y sube
    phone.urges.push({ id: 'u-phone', at: NOW.toISOString(), halt: [], outcome: 'surfeado', waves: 1 });
    await syncOnce(phone, 'secreto', t, 'iPhone');
    // PC recibe
    saveBase(pcBase);
    const r3 = await syncOnce(pc, 'secreto', t, 'PC');
    pc = r3.merged;
    expect(pc.urges.map((u) => u.id)).toContain('u-phone');
    await expect(syncOnce(pc, 'equivocada', t, 'PC')).rejects.toBeInstanceOf(WrongPasswordError);
  });

  it('conserva lo escrito mientras se sincronizaba', () => {
    const snap = pcData();
    const current = structuredClone(snap);
    current.compass.whys.push('Por mi salud');
    const merged = structuredClone(snap);
    merged.urges.push({ id: 'u9', at: NOW.toISOString(), halt: [], outcome: 'surfeado', waves: 1 });
    const r = reconcile(snap, current, merged);
    expect(r.compass.whys).toContain('Por mi salud');
    expect(r.urges.map((u) => u.id)).toContain('u9');
  });
});
