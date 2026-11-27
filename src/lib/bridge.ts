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
  async importBackup() {
    return { status: 'canceled' };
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
