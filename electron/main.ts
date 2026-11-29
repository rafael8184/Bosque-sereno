import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, session, shell } from 'electron';
import { promises as fsp, existsSync } from 'fs';
import path from 'path';
import { LocalStore } from './storage';
import { decryptText, encryptText, hashPin, isEncryptedPayload, verifyPin } from './crypto';
import { registerSyncIpc } from './sync';

const DEV_URL = process.env.VITE_DEV_SERVER_URL;
const isDev = Boolean(DEV_URL);

app.setName('Bosque Sereno');
if (process.platform === 'win32') app.setAppUserModelId('app.bosquesereno.desktop');

let mainWindow: BrowserWindow | null = null;
let store: LocalStore;
let pendingImportPath: string | null = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function rendererIndex() {
  return path.join(__dirname, '..', 'renderer', 'index.html');
}

function windowIcon(): string | undefined {
  const candidates = [
    path.join(process.resourcesPath ?? '', 'icon.png'),
    path.join(__dirname, '..', '..', 'build', 'icon.png'),
  ];
  return candidates.find((p) => existsSync(p));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1000,
    minHeight: 680,
    show: false,
    title: 'Bosque Sereno',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0e1712' : '#0e1712',
    autoHideMenuBar: true,
    icon: windowIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      devTools: isDev,
      // En Windows se usa el corrector ortográfico del sistema (sin descargas).
      spellcheck: process.platform === 'win32',
    },
  });

  // Versión portable: al anclar a la barra de tareas, apuntar al .exe real
  // (no a la copia temporal que se borra al cerrar).
  const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (process.platform === 'win32' && portableExe) {
    mainWindow.setAppDetails({
      appId: 'app.bosquesereno.desktop',
      relaunchCommand: `"${portableExe}"`,
      relaunchDisplayName: 'Bosque Sereno',
      appIconPath: portableExe,
      appIconIndex: 0,
    });
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Nunca abrir ventanas nuevas ni navegar fuera de la app.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (isDev && DEV_URL && url.startsWith(DEV_URL)) return;
    e.preventDefault();
  });

  if (isDev && DEV_URL) {
    mainWindow.loadURL(DEV_URL);
  } else {
    mainWindow.loadFile(rendererIndex());
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Privacidad absoluta: se bloquea cualquier petición de red que no sea local.
 * La aplicación funciona 100 % sin conexión.
 */
function lockDownNetwork() {
  const ses = session.defaultSession;
  ses.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    const allowed =
      url.startsWith('file:') ||
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith('devtools:') ||
      url.startsWith('chrome-extension:') ||
      (isDev && (url.startsWith('http://localhost') || url.startsWith('ws://localhost')));
    callback({ cancel: !allowed });
  });
  ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
}

function dateStamp() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function registerIpc() {
  ipcMain.handle('data:load', () => store.load());
  ipcMain.handle('data:save', (_e, json: string) => store.save(String(json)));
  ipcMain.on('data:saveSync', (e, json: string) => {
    e.returnValue = store.saveSync(String(json));
  });

  ipcMain.handle('app:info', () => ({
    dataPath: store.file,
    dataDir: store.dir,
    version: app.getVersion(),
    platform: process.platform,
  }));
  ipcMain.handle('app:openDataFolder', async () => {
    await shell.openPath(store.dir);
    return true;
  });

  ipcMain.handle('backup:export', async (_e, json: string, password?: string) => {
    const encrypted = typeof password === 'string' && password.length > 0;
    const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
    const defaultName = encrypted
      ? `bosque-sereno-copia-cifrada-${dateStamp()}.bosque`
      : `bosque-sereno-copia-${dateStamp()}.json`;
    const result = await dialog.showSaveDialog(win!, {
      title: 'Guardar copia de seguridad',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      buttonLabel: 'Guardar copia',
      filters: encrypted
        ? [{ name: 'Copia cifrada de Bosque Sereno', extensions: ['bosque'] }]
        : [{ name: 'Copia JSON de Bosque Sereno', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) return { status: 'canceled' as const };
    try {
      JSON.parse(String(json));
      const content = encrypted ? encryptText(String(json), password!) : String(json);
      await fsp.writeFile(result.filePath, content, 'utf8');
      return { status: 'ok' as const, filePath: result.filePath };
    } catch (err) {
      return { status: 'error' as const, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle('backup:import', async (_e, password?: string) => {
    let filePath = pendingImportPath;
    if (!password || !filePath) {
      const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
      const result = await dialog.showOpenDialog(win!, {
        title: 'Elegir copia de seguridad',
        buttonLabel: 'Importar',
        properties: ['openFile'],
        filters: [{ name: 'Copias de Bosque Sereno', extensions: ['json', 'bosque'] }],
      });
      if (result.canceled || result.filePaths.length === 0) return { status: 'canceled' as const };
      filePath = result.filePaths[0];
    }
    try {
      const raw = await fsp.readFile(filePath, 'utf8');
      if (isEncryptedPayload(raw)) {
        if (!password) {
          pendingImportPath = filePath;
          return { status: 'needs-password' as const };
        }
        const plain = decryptText(raw, password);
        if (plain === null) return { status: 'wrong-password' as const };
        pendingImportPath = null;
        return { status: 'ok' as const, json: plain };
      }
      pendingImportPath = null;
      JSON.parse(raw);
      return { status: 'ok' as const, json: raw };
    } catch (err) {
      pendingImportPath = null;
      return { status: 'error' as const, error: err instanceof Error ? err.message : String(err) };
    }
  });
  ipcMain.handle('backup:cancelImport', () => {
    pendingImportPath = null;
    return true;
  });

  ipcMain.handle('pin:hash', (_e, pin: string) => hashPin(String(pin)));
  ipcMain.handle('pin:verify', (_e, pin: string, salt: string, hash: string) =>
    verifyPin(String(pin), String(salt), String(hash)),
  );
}

if (gotLock) {
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    store = new LocalStore(app.getPath('userData'));
    lockDownNetwork();
    registerIpc();
    registerSyncIpc(app.getPath('userData'), () => mainWindow);
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
