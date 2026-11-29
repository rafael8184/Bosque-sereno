import { contextBridge, ipcRenderer } from 'electron';

/**
 * Puente mínimo y seguro entre la interfaz y el sistema de archivos local.
 * La interfaz no tiene acceso a Node ni a internet.
 */
contextBridge.exposeInMainWorld('bosque', {
  isDesktop: true,
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (json: string) => ipcRenderer.invoke('data:save', json),
  saveDataSync: (json: string) => ipcRenderer.sendSync('data:saveSync', json) as boolean,
  getInfo: () => ipcRenderer.invoke('app:info'),
  openDataFolder: () => ipcRenderer.invoke('app:openDataFolder'),
  exportBackup: (json: string, password?: string) => ipcRenderer.invoke('backup:export', json, password),
  importBackup: (password?: string) => ipcRenderer.invoke('backup:import', password),
  cancelImport: () => ipcRenderer.invoke('backup:cancelImport'),
  hashPin: (pin: string) => ipcRenderer.invoke('pin:hash', pin),
  verifyPin: (pin: string, salt: string, hash: string) => ipcRenderer.invoke('pin:verify', pin, salt, hash),
  sync: {
    status: () => ipcRenderer.invoke('sync:status'),
    findDrive: () => ipcRenderer.invoke('sync:findDrive'),
    chooseFolder: () => ipcRenderer.invoke('sync:chooseFolder'),
    setPassword: (pw: string) => ipcRenderer.invoke('sync:setPassword', pw),
    getPassword: () => ipcRenderer.invoke('sync:getPassword'),
    read: () => ipcRenderer.invoke('sync:read'),
    write: (content: string) => ipcRenderer.invoke('sync:write', content),
    disable: () => ipcRenderer.invoke('sync:disable'),
  },
});
