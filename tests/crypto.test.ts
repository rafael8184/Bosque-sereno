import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { decryptText, encryptText, hashPin, isEncryptedPayload, verifyPin } from '../electron/crypto';
import { LocalStore } from '../electron/storage';

describe('copias cifradas', () => {
  it('cifra y descifra con la contraseña correcta', () => {
    const plain = JSON.stringify({ hola: 'bosque ñ áéí 🌲' });
    const enc = encryptText(plain, 'contraseña segura');
    expect(isEncryptedPayload(enc)).toBe(true);
    expect(enc).not.toContain('hola');
    expect(decryptText(enc, 'contraseña segura')).toBe(plain);
    expect(decryptText(enc, 'otra')).toBeNull();
  });
  it('el PIN se verifica sin guardarse en claro', () => {
    const h = hashPin('2468');
    expect(JSON.stringify(h)).not.toContain('2468');
    expect(verifyPin('2468', h.salt, h.hash)).toBe(true);
    expect(verifyPin('1357', h.salt, h.hash)).toBe(false);
  });
});

describe('almacenamiento local', () => {
  it('guarda de forma atómica, conserva copia .bak y se recupera de un archivo dañado', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'bosque-'));
    const store = new LocalStore(dir);
    expect((await store.load()).json).toBeNull();
    await store.save(JSON.stringify({ v: 1 }));
    await store.save(JSON.stringify({ v: 2 }));
    expect(JSON.parse(readFileSync(store.file, 'utf8')).v).toBe(2);
    expect(JSON.parse(readFileSync(store.backupFile, 'utf8')).v).toBe(1);
    writeFileSync(store.file, '{roto');
    const rec = await store.load();
    expect(rec.recovered).toBe(true);
    expect(JSON.parse(rec.json!).v).toBe(1);
    expect((await store.save('no es json')).ok).toBe(false);
    expect(store.saveSync(JSON.stringify({ v: 3 }))).toBe(true);
    expect(JSON.parse(readFileSync(store.file, 'utf8')).v).toBe(3);
    expect(existsSync(store.snapshotsDir)).toBe(true);
    expect(readdirSync(store.snapshotsDir).length).toBe(1);
  });
});
