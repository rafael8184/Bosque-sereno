/** Puente con el proceso principal de Electron. En un navegador normal (desarrollo) usa localStorage. */
export interface ExportResult {
  status: 'ok' | 'canceled' | 'error';
  filePath?: string;
  error?: string;
}
export interface ImportResult {
  status: 'ok' | 'canceled' | 'error' | 'needs-password' | 'wrong-password';
  json?: string;
  error?: string;
}
export interface AppInfo {
  dataPath: string;
  dataDir: string;
  version: string;
  platform: string;
}

export interface BosqueBridge {
  isDesktop: boolean;
  loadData(): Promise<{ json: string | null; recovered: boolean }>;
  saveData(json: string): Promise<{ ok: boolean; error?: string }>;
  saveDataSync(json: string): boolean;
  getInfo(): Promise<AppInfo>;
  openDataFolder(): Promise<boolean>;
  exportBackup(json: string, password?: string): Promise<ExportResult>;
  importBackup(password?: string): Promise<ImportResult>;
  cancelImport(): Promise<boolean>;
  hashPin(pin: string): Promise<{ salt: string; hash: string }>;
  verifyPin(pin: string, salt: string, hash: string): Promise<boolean>;
  sync?: DesktopSyncBridge;
}

export interface DesktopSyncBridge {
  status(): Promise<{ folder: string | null; folderExists: boolean; hasPassword: boolean; secureStorage: boolean }>;
  findDrive(): Promise<{ status: 'ok' | 'not-found'; folder?: string }>;
  chooseFolder(): Promise<{ status: 'ok' | 'canceled'; folder?: string }>;
  setPassword(pw: string): Promise<boolean>;
  getPassword(): Promise<string | null>;
  read(): Promise<{ status: 'ok' | 'no-folder' | 'folder-missing' | 'error'; content?: string | null; error?: string }>;
  write(content: string): Promise<{ status: 'ok' | 'folder-missing' | 'error'; error?: string }>;
  disable(): Promise<boolean>;
}

declare global {
  interface Window {
    bosque?: BosqueBridge;
  }
}

const LS_KEY = 'bosque-sereno-datos';

async function sha(text: string) {
  const buf = new TextEncoder().encode(text);
  if (crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return btoa(String.fromCharCode(...new Uint8Array(digest)));
  }
  return btoa(text);
}

const browserBridge: BosqueBridge = {
  isDesktop: false,
  async loadData() {
    try {
      return { json: localStorage.getItem(LS_KEY), recovered: false };
    } catch {
      return { json: null, recovered: false };
    }
  },
  async saveData(json) {
    try {
      localStorage.setItem(LS_KEY, json);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },
  saveDataSync(json) {
    try {
      localStorage.setItem(LS_KEY, json);
      return true;
    } catch {
      return false;
    }
  },
  async getInfo() {
    return { dataPath: 'localStorage (modo navegador)', dataDir: '', version: 'dev', platform: 'web' };
  },
  async openDataFolder() {
    return false;
  },
  async exportBackup(json) {
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bosque-sereno-copia.json';
    a.click();
    return { status: 'ok' };
  },
  importBackup() {
    return new Promise<ImportResult>((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,.bosque,application/json';
      input.onchange = async () => {
        const f = input.files?.[0];
        if (!f) return resolve({ status: 'canceled' });
        const text = await f.text();
        if (text.includes('"bosque-sereno-cifrado"'))
          return resolve({ status: 'error', error: 'las copias cifradas se abren en la PC; en el iPhone usa la sincronización con Google Drive' });
        resolve({ status: 'ok', json: text });
      };
      input.click();
    });
  },
  async cancelImport() {
    return true;
  },
  async hashPin(pin) {
    const salt = Math.random().toString(36).slice(2);
    return { salt, hash: await sha(salt + pin) };
  },
  async verifyPin(pin, salt, hash) {
    return (await sha(salt + pin)) === hash;
  },
};

export const bridge: BosqueBridge = typeof window !== 'undefined' && window.bosque ? window.bosque : browserBridge;
