import { randomBytes, scryptSync, createCipheriv, createDecipheriv, timingSafeEqual } from 'crypto';

/**
 * Cifrado de copias de seguridad: AES-256-GCM con clave derivada por scrypt.
 * Formato de archivo (JSON):
 * { formato: 'bosque-sereno-cifrado', v: 1, sal, iv, etiqueta, datos } (todo en base64)
 */
export const ENCRYPTED_FORMAT = 'bosque-sereno-cifrado';

const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

function deriveKey(password: string, salt: Buffer) {
  return scryptSync(password.normalize('NFC'), salt, 32, SCRYPT);
}

export function encryptText(plain: string, password: string): string {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = deriveKey(password, salt);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    formato: ENCRYPTED_FORMAT,
    v: 1,
    kdf: 'scrypt',
    sal: salt.toString('base64'),
    iv: iv.toString('base64'),
    etiqueta: tag.toString('base64'),
    datos: data.toString('base64'),
  });
}

export function isEncryptedPayload(raw: string): boolean {
  try {
    const o = JSON.parse(raw);
    return o && typeof o === 'object' && o.formato === ENCRYPTED_FORMAT;
  } catch {
    return false;
  }
}

/** Devuelve el texto descifrado o null si la contraseña es incorrecta / el archivo está dañado. */
export function decryptText(raw: string, password: string): string | null {
  try {
    const o = JSON.parse(raw);
    const salt = Buffer.from(o.sal, 'base64');
    const iv = Buffer.from(o.iv, 'base64');
    const tag = Buffer.from(o.etiqueta, 'base64');
    const data = Buffer.from(o.datos, 'base64');
    const key = deriveKey(password, salt);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** PIN de privacidad: se guarda solo un hash con sal (nunca el PIN). */
export function hashPin(pin: string): { salt: string; hash: string } {
  const salt = randomBytes(16);
  const hash = scryptSync(pin, salt, 32, { N: 1 << 14, r: 8, p: 1 });
  return { salt: salt.toString('base64'), hash: hash.toString('base64') };
}

export function verifyPin(pin: string, salt: string, hash: string): boolean {
  try {
    const expected = Buffer.from(hash, 'base64');
    const got = scryptSync(pin, Buffer.from(salt, 'base64'), expected.length, { N: 1 << 14, r: 8, p: 1 });
    return got.length === expected.length && timingSafeEqual(got, expected);
  } catch {
    return false;
  }
}
