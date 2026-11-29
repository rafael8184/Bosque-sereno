import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppData } from './types';
import { deepEqual, shareable } from './lib/merge';
import { NeedsAuthError, reconcile, syncOnce, WrongPasswordError } from './lib/sync';
import { syncAdapter } from './lib/syncPlatform';

export type SyncStatus = 'apagada' | 'sincronizando' | 'al-dia' | 'error' | 'reconectar' | 'contrasena';

export interface SyncState {
  status: SyncStatus;
  lastAt: string | null;
  error: string | null;
  remoteDevice?: string;
  run: () => Promise<void>;
}

const LAST_KEY = 'bosque-sync-ultima';

function readLast() {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

/** Sincroniza automáticamente: al abrir, al volver a la app, cada 90 s y unos segundos después de cada cambio. */
export function useSync(data: AppData, getLatest: () => AppData, apply: (d: AppData) => void): SyncState {
  const [state, setState] = useState<Omit<SyncState, 'run'>>({ status: 'apagada', lastAt: readLast(), error: null });
  const running = useRef(false);
  const queued = useRef(false);
  const lastShared = useRef<string | null>(null);

  const run = useCallback(async () => {
    if (running.current) {
      queued.current = true;
      return;
    }
    running.current = true;
    try {
      const creds = await syncAdapter.credentials();
      if (!creds) {
        setState((s) => ({ ...s, status: 'apagada', error: null }));
        return;
      }
      setState((s) => ({ ...s, status: 'sincronizando' }));
      const snapshot = getLatest();
      const r = await syncOnce(snapshot, creds.password, creds.transport, syncAdapter.device);
      const current = getLatest();
      const final = reconcile(snapshot, current, r.merged);
      if (!deepEqual(final, current)) apply(final);
      lastShared.current = JSON.stringify(shareable(r.merged));
      const at = new Date().toISOString();
      try {
        localStorage.setItem(LAST_KEY, at);
      } catch {
        /* opcional */
      }
      setState({ status: 'al-dia', lastAt: at, error: null, remoteDevice: r.remoteDevice });
    } catch (e) {
      if (e instanceof NeedsAuthError) setState((s) => ({ ...s, status: 'reconectar', error: e.message }));
      else if (e instanceof WrongPasswordError) setState((s) => ({ ...s, status: 'contrasena', error: e.message }));
      else {
        const offline = e instanceof TypeError || (typeof navigator !== 'undefined' && navigator.onLine === false);
        setState((s) => ({
          ...s,
          status: 'error',
          error: offline ? 'Sin conexión. Tus cambios están a salvo y se sincronizarán después.' : (e as Error).message,
        }));
      }
    } finally {
      running.current = false;
      if (queued.current) {
        queued.current = false;
        window.setTimeout(() => void run(), 400);
      }
    }
  }, [getLatest, apply]);

  // Al abrir, al volver a la app y periódicamente
  useEffect(() => {
    const first = window.setTimeout(() => void run(), 900);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void run();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void run();
    }, 90_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [run]);

  // Tras un cambio local, sincronizar a los pocos segundos
  useEffect(() => {
    if (state.status === 'apagada' && lastShared.current === null) return;
    const id = window.setTimeout(() => {
      if (JSON.stringify(shareable(data)) !== lastShared.current) void run();
    }, 4000);
    return () => window.clearTimeout(id);
  }, [data, run, state.status]);

  return { ...state, run };
}
