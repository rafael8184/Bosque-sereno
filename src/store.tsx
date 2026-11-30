import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData } from './types';
import { bridge } from './lib/bridge';
import { createInitialData, normalizeData } from './lib/data';
import { computeProgress, type Progress } from './lib/progress';
import { configureSound } from './lib/sound';
import { useSync, type SyncState } from './useSync';

export type Screen = 'bosque' | 'aldea' | 'ritual' | 'laboratorio' | 'pasos' | 'estadisticas' | 'ajustes';
export type SosKind = 'porno' | 'comida';

interface StoreValue {
  data: AppData;
  progress: Progress;
  now: Date;
  update: (mutate: (draft: AppData) => void) => void;
  replaceAll: (next: AppData) => void;
  screen: Screen;
  go: (s: Screen, sub?: string) => void;
  sub: string | undefined;
  sosOpen: boolean;
  /** Sin argumento (o con un evento de clic) pregunta qué impulso es. */
  openSOS: (kind?: SosKind | unknown) => void;
  sosKind: SosKind | null;
  closeSOS: () => void;
  relapseOpen: boolean;
  openRelapse: (opts?: { date?: string }) => void;
  closeRelapse: () => void;
  relapseDate: string | undefined;
  saveError: string | null;
  sync: SyncState;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore() {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore fuera del proveedor');
  return v;
}

/** Hook de "ahora" que se actualiza cada minuto (ciclo día/noche, barra del día). */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function AppLoader({ children }: { children: (initial: AppData, recovered: boolean) => ReactNode }) {
  const [state, setState] = useState<{ data: AppData; recovered: boolean } | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { json, recovered } = await bridge.loadData();
        const parsed = json ? normalizeData(JSON.parse(json)) : createInitialData();
        if (!cancelled) setState({ data: parsed, recovered });
      } catch {
        if (!cancelled) setState({ data: createInitialData(), recovered: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  if (!state) return null;
  return <>{children(state.data, state.recovered)}</>;
}

export function StoreProvider({ initial, children }: { initial: AppData; children: ReactNode }) {
  const [data, setData] = useState<AppData>(initial);
  const [screen, setScreen] = useState<Screen>('bosque');
  const [sub, setSub] = useState<string | undefined>();
  const [sosOpen, setSosOpen] = useState(false);
  const [sosKind, setSosKind] = useState<SosKind | null>(null);
  const [relapseOpen, setRelapseOpen] = useState(false);
  const [relapseDate, setRelapseDate] = useState<string | undefined>();
  const [saveError, setSaveError] = useState<string | null>(null);
  const now = useNow();

  const latest = useRef(data);
  const dirty = useRef(false);
  const timer = useRef<number | null>(null);

  const flush = useCallback(async () => {
    if (!dirty.current) return;
    dirty.current = false;
    const res = await bridge.saveData(JSON.stringify(latest.current));
    setSaveError(res.ok ? null : res.error ?? 'No se pudo guardar');
  }, []);

  const scheduleSave = useCallback(() => {
    dirty.current = true;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 350);
  }, [flush]);

  useEffect(() => {
    const onUnload = () => {
      if (dirty.current) {
        bridge.saveDataSync(JSON.stringify(latest.current));
        dirty.current = false;
      }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  const update = useCallback(
    (mutate: (draft: AppData) => void) => {
      setData((prev) => {
        const draft = structuredClone(prev);
        mutate(draft);
        latest.current = draft;
        return draft;
      });
      scheduleSave();
    },
    [scheduleSave],
  );

  const replaceAll = useCallback(
    (next: AppData) => {
      latest.current = next;
      setData(next);
      scheduleSave();
    },
    [scheduleSave],
  );

  // Tema y sonido
  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
    document.documentElement.dataset.motion = data.settings.reducedMotion ? 'reduced' : 'full';
    configureSound({ enabled: data.settings.sound, volume: data.settings.volume });
  }, [data.settings.theme, data.settings.reducedMotion, data.settings.sound, data.settings.volume]);

  const getLatest = useCallback(() => latest.current, []);
  const sync = useSync(data, getLatest, replaceAll);

  const progress = useMemo(() => computeProgress(data, now), [data, now]);

  const go = useCallback((s: Screen, subScreen?: string) => {
    setScreen(s);
    setSub(subScreen);
  }, []);

  const value: StoreValue = {
    data,
    progress,
    now,
    update,
    replaceAll,
    screen,
    go,
    sub,
    sosOpen,
    openSOS: useCallback((kind?: unknown) => {
      setSosKind(kind === 'porno' || kind === 'comida' ? kind : null);
      setSosOpen(true);
    }, []),
    sosKind,
    closeSOS: useCallback(() => setSosOpen(false), []),
    relapseOpen,
    openRelapse: useCallback((opts?: { date?: string }) => {
      setRelapseDate(opts?.date);
      setRelapseOpen(true);
    }, []),
    closeRelapse: useCallback(() => setRelapseOpen(false), []),
    relapseDate,
    saveError,
    sync,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
