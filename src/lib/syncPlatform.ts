/** Elige cómo sincronizar según el dispositivo: carpeta de Drive (PC) o API de Drive (iPhone). */
import { bridge } from './bridge';
import { drivePassword, driveTransport, hasValidToken, isDriveEnabled } from './googleDrive';
import { NeedsAuthError, type SyncTransport } from './sync';

export interface SyncAdapter {
  kind: 'carpeta' | 'drive';
  device: string;
  /** null = no está activada en este dispositivo */
  credentials(): Promise<{ password: string; transport: SyncTransport } | null>;
}

const desktopTransport: SyncTransport = {
  async read() {
    const r = await bridge.sync!.read();
    if (r.status === 'ok') return r.content ?? null;
    if (r.status === 'folder-missing')
      throw new Error('No encuentro la carpeta de Google Drive. ¿Está abierto "Google Drive para escritorio"?');
    if (r.status === 'no-folder') throw new Error('Aún no elegiste la carpeta de Google Drive.');
    throw new Error(r.error ?? 'No se pudo leer la carpeta de sincronización.');
  },
  async write(content) {
    const r = await bridge.sync!.write(content);
    if (r.status !== 'ok') throw new Error(r.error ?? 'No se pudo escribir en la carpeta de Google Drive.');
  },
};

export const syncAdapter: SyncAdapter = bridge.isDesktop && bridge.sync
  ? {
      kind: 'carpeta',
      device: 'PC',
      async credentials() {
        const st = await bridge.sync!.status();
        if (!st.folder || !st.hasPassword) return null;
        const password = await bridge.sync!.getPassword();
        return password ? { password, transport: desktopTransport } : null;
      },
    }
  : {
      kind: 'drive',
      device: /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : 'celular',
      async credentials() {
        if (!isDriveEnabled()) return null;
        const password = drivePassword.get();
        if (!password) return null;
        if (!hasValidToken()) throw new NeedsAuthError();
        return { password, transport: driveTransport };
      },
    };
