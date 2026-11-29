import { BrowserWindow, dialog, ipcMain, safeStorage } from 'electron';
import { existsSync, promises as fsp } from 'fs';
import os from 'os';
import path from 'path';

/**
 * Sincronización en la PC a través de la carpeta de "Google Drive para escritorio".
 * Esta app NO se conecta a internet: solo lee y escribe un archivo cifrado en esa carpeta,
 * y es el programa de Google Drive quien lo sube y lo baja de la nube.
 */
const SYNC_FILE = 'bosque-sereno-sync.bosque';
const APP_FOLDER = 'Bosque Sereno';

interface SyncConfig {
  folder: string | null;
}

export function registerSyncIpc(userData: string, getWindow: () => BrowserWindow | null) {
  const configFile = path.join(userData, 'sincronizacion.json');
  const secretFile = path.join(userData, 'sincronizacion-clave.bin');

  async function readConfig(): Promise<SyncConfig> {
    try {
      const o = JSON.parse(await fsp.readFile(configFile, 'utf8'));
      return { folder: typeof o.folder === 'string' ? o.folder : null };
    } catch {
      return { folder: null };
    }
  }
  const writeConfig = (c: SyncConfig) => fsp.writeFile(configFile, JSON.stringify(c), 'utf8');

  /** Posibles ubicaciones de "Mi unidad" de Google Drive para escritorio en Windows. */
  function driveCandidates(): string[] {
    const names = ['Mi unidad', 'My Drive'];
    const out: string[] = [];
    for (const letter of 'GHIJKLMNOPQRSTUVWXYZDEF') for (const n of names) out.push(`${letter}:\\${n}`);
    const home = os.homedir();
    for (const n of names) {
      out.push(path.join(home, 'Google Drive', n));
      out.push(path.join(home, 'Mi unidad'));
      out.push(path.join(home, 'My Drive'));
    }
    out.push(path.join(home, 'Google Drive'));
    return out;
  }

  ipcMain.handle('sync:status', async () => {
    const c = await readConfig();
    return {
      folder: c.folder,
      folderExists: c.folder ? existsSync(c.folder) : false,
      hasPassword: existsSync(secretFile),
      secureStorage: safeStorage.isEncryptionAvailable(),
    };
  });

  ipcMain.handle('sync:findDrive', async () => {
    const found = driveCandidates().find((p) => {
      try {
        return existsSync(p);
      } catch {
        return false;
      }
    });
    if (!found) return { status: 'not-found' as const };
    const folder = path.join(found, APP_FOLDER);
    await fsp.mkdir(folder, { recursive: true });
    await writeConfig({ folder });
    return { status: 'ok' as const, folder };
  });

  ipcMain.handle('sync:chooseFolder', async () => {
    const win = getWindow();
    const res = await dialog.showOpenDialog(win!, {
      title: 'Elige la carpeta "Bosque Sereno" dentro de Google Drive (Mi unidad)',
      buttonLabel: 'Usar esta carpeta',
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: driveCandidates().find((p) => existsSync(p)) ?? os.homedir(),
    });
    if (res.canceled || !res.filePaths[0]) return { status: 'canceled' as const };
    await writeConfig({ folder: res.filePaths[0] });
    return { status: 'ok' as const, folder: res.filePaths[0] };
  });

  ipcMain.handle('sync:setPassword', async (_e, password: string) => {
    const pw = String(password);
    const data = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(pw) : Buffer.from('plain:' + pw, 'utf8');
    await fsp.writeFile(secretFile, data);
    return true;
  });

  ipcMain.handle('sync:getPassword', async () => {
    try {
      const buf = await fsp.readFile(secretFile);
      const asText = buf.toString('utf8');
      if (asText.startsWith('plain:')) return asText.slice(6);
      return safeStorage.decryptString(buf);
    } catch {
      return null;
    }
  });

  ipcMain.handle('sync:read', async () => {
    const c = await readConfig();
    if (!c.folder) return { status: 'no-folder' as const };
    if (!existsSync(c.folder)) return { status: 'folder-missing' as const };
    const file = path.join(c.folder, SYNC_FILE);
    try {
      return { status: 'ok' as const, content: await fsp.readFile(file, 'utf8') };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { status: 'ok' as const, content: null };
      return { status: 'error' as const, error: (e as Error).message };
    }
  });

  ipcMain.handle('sync:write', async (_e, content: string) => {
    const c = await readConfig();
    if (!c.folder || !existsSync(c.folder)) return { status: 'folder-missing' as const };
    try {
      JSON.parse(String(content));
      // Escritura en el mismo archivo (sin renombrar) para que Google Drive lo trate como
      // una nueva versión del mismo archivo y el iPhone lo siga encontrando.
      await fsp.writeFile(path.join(c.folder, SYNC_FILE), String(content), 'utf8');
      return { status: 'ok' as const };
    } catch (e) {
      return { status: 'error' as const, error: (e as Error).message };
    }
  });

  ipcMain.handle('sync:disable', async () => {
    await fsp.rm(configFile, { force: true });
    await fsp.rm(secretFile, { force: true });
    return true;
  });
}
