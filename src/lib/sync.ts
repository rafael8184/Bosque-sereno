import type { AppData } from '../types';
import { normalizeData } from './data';
import { deepEqual, mergeAppData, shareable } from './merge';
import { decryptSync, encryptSync, parseEnvelope } from './syncCrypto';

/** Dónde vive el archivo cifrado compartido (carpeta de Drive en la PC, API de Drive en el iPhone). */
export interface SyncTransport {
  read(): Promise<string | null>;
  write(content: string): Promise<void>;
}

export class WrongPasswordError extends Error {
  constructor() {
    super('La contraseña de sincronización no coincide con la del otro dispositivo.');
  }
}
export class NeedsAuthError extends Error {
  constructor(msg = 'Hay que volver a conectar con Google Drive.') {
    super(msg);
  }
}

const BASE_KEY = 'bosque-sync-base';

export function loadBase(): AppData | null {
  try {
    const raw = localStorage.getItem(BASE_KEY);
    return raw ? normalizeData(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
export function saveBase(d: AppData | null) {
  try {
    if (d) localStorage.setItem(BASE_KEY, JSON.stringify(shareable(d)));
    else localStorage.removeItem(BASE_KEY);
  } catch {
    // sin base, la próxima fusión será una unión segura
  }
}

export interface SyncResult {
  merged: AppData;
  changedLocal: boolean;
  pushed: boolean;
  remoteDevice?: string;
  remoteAt?: string;
}

/** Lee el archivo remoto, fusiona con los datos locales y sube el resultado si cambió. */
export async function syncOnce(local: AppData, password: string, transport: SyncTransport, device: string): Promise<SyncResult> {
  const raw = await transport.read();
  const env = raw ? parseEnvelope(raw) : null;
  if (raw && !env) throw new Error('El archivo de sincronización está dañado o no es de Bosque Sereno.');

  let merged = local;
  let remote: AppData | null = null;
  if (env) {
    const plain = await decryptSync(env, password);
    if (plain === null) throw new WrongPasswordError();
    remote = normalizeData(JSON.parse(plain));
    merged = normalizeData(mergeAppData(loadBase(), local, remote));
    // normalizeData repone ajustes por defecto: conservar los de este dispositivo
    merged.settings = { ...merged.settings, theme: local.settings.theme, sound: local.settings.sound, volume: local.settings.volume, reducedMotion: local.settings.reducedMotion, pin: local.settings.pin };
  }

  const pushed = !remote || !deepEqual(shareable(merged), shareable(remote));
  if (pushed) await transport.write(await encryptSync(JSON.stringify(shareable(merged)), password, device, env));
  saveBase(merged);
  return {
    merged,
    changedLocal: !deepEqual(merged, local),
    pushed,
    remoteDevice: env?.dispositivo,
    remoteAt: env?.actualizado,
  };
}

/** Si hubo cambios locales mientras se sincronizaba, se combinan con el resultado. */
export function reconcile(snapshot: AppData, current: AppData, merged: AppData): AppData {
  if (current === snapshot || deepEqual(current, snapshot)) return merged;
  return normalizeData(mergeAppData(snapshot, current, merged));
}

/** Reemplaza el archivo de la nube con los datos de este dispositivo (p. ej. al cambiar la contraseña). */
export async function resetRemote(local: AppData, password: string, transport: SyncTransport, device: string) {
  await transport.write(await encryptSync(JSON.stringify(shareable(local)), password, device, null));
  saveBase(local);
}
