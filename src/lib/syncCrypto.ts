/**
 * Cifrado del archivo de sincronización, idéntico en la PC (Electron) y el iPhone (Safari):
 * PBKDF2-SHA256 (310 000 iteraciones) + AES-256-GCM con Web Crypto.
 * Google Drive solo ve un bloque cifrado: sin tu contraseña nadie puede leerlo.
 */
export const SYNC_FORMAT = 'bosque-sereno-sync';
export const SYNC_FILE_NAME = 'bosque-sereno-sync.bosque';
const ITERATIONS = 310_000;

const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const keyCache = new Map<string, Promise<CryptoKey>>();

function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const id = `${iterations}:${toB64(salt)}:${password}`;
  let p = keyCache.get(id);
  if (!p) {
    p = (async () => {
      const material = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
        material,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
      );
    })();
    keyCache.set(id, p);
    p.catch(() => keyCache.delete(id));
  }
  return p;
}

export interface SyncEnvelope {
  formato: typeof SYNC_FORMAT;
  v: 1;
  kdf: 'pbkdf2-sha256';
  iter: number;
  sal: string;
  iv: string;
  datos: string;
  actualizado: string;
  dispositivo: string;
}

export function parseEnvelope(raw: string): SyncEnvelope | null {
  try {
    const o = JSON.parse(raw);
    return o && o.formato === SYNC_FORMAT && typeof o.datos === 'string' ? (o as SyncEnvelope) : null;
  } catch {
    return null;
  }
}

/** Cifra reutilizando la sal del archivo existente (así la clave se calcula una sola vez). */
export async function encryptSync(plain: string, password: string, device: string, previous?: SyncEnvelope | null): Promise<string> {
  const salt = previous ? fromB64(previous.sal) : crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iter = previous?.iter ?? ITERATIONS;
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const key = await deriveKey(password, salt, iter);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain));
  const env: SyncEnvelope = {
    formato: SYNC_FORMAT,
    v: 1,
    kdf: 'pbkdf2-sha256',
    iter,
    sal: toB64(salt),
    iv: toB64(iv),
    datos: toB64(data),
    actualizado: new Date().toISOString(),
    dispositivo: device,
  };
  return JSON.stringify(env);
}

/** Devuelve el texto o null si la contraseña no es correcta. */
export async function decryptSync(env: SyncEnvelope, password: string): Promise<string | null> {
  try {
    const key = await deriveKey(password, fromB64(env.sal), env.iter);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) }, key, fromB64(env.datos));
    return dec.decode(plain);
  } catch {
    return null;
  }
}
