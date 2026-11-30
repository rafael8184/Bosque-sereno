import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { AppLoader, StoreProvider, useStore } from './store';
import { RewardProvider } from './components/Rewards';
import { Sidebar, Logo, MobileNav } from './components/Sidebar';
import { Modal } from './components/ui';
import { TreeIcon } from './components/forest/Trees';
import { Dashboard } from './screens/Dashboard';
import { SOS } from './screens/SOS';
import { Ritual } from './screens/Ritual';
import { Lab } from './screens/Lab';
import { Relapse } from './screens/Relapse';
import { Steps } from './screens/Steps';
import { Village } from './screens/Village';
import { Stats } from './screens/Stats';
import { Settings } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { MILESTONES } from './content/milestones';
import { bridge } from './lib/bridge';
import { play } from './lib/sound';
import { seasonFor } from './lib/dates';

function MilestoneCelebration() {
  const { data, progress, update, now } = useStore();
  const last = data.settings.lastMilestoneCelebrated;
  const reached = MILESTONES.filter((m) => m.days <= progress.totalClean && m.days > last);
  const top = reached[reached.length - 1];
  const open = Boolean(top) && data.settings.onboarded && !progress.fog;

  useEffect(() => {
    if (open) play('milestone');
  }, [open, top?.days]);

  if (!top) return null;
  const close = () => update((d) => void (d.settings.lastMilestoneCelebrated = top.days));
  return (
    <Modal open={open} onClose={close} labelledBy="ms-title">
      <div className="text-center">
        <div className="label !text-earth">Nuevo hito · {top.days} {top.days === 1 ? 'día' : 'días'} de libertad acumulados</div>
        <div className="mx-auto my-4 grid h-36 w-36 place-items-center rounded-full bg-moss/10 animate-pop">
          <TreeIcon species={top.species} season={seasonFor(now, data.settings.hemisphere)} size={120} />
        </div>
        <h2 id="ms-title" className="text-2xl font-extrabold">
          {top.message}
        </h2>
        <div className="mt-4 space-y-1 text-sm text-muted">
          {reached.map((m) => (
            <div key={m.days}>
              Desbloqueaste <strong className="text-ink">{m.speciesName}</strong> y <strong className="text-ink">{m.elementName}</strong>
            </div>
          ))}
        </div>
        <button className="btn-primary mx-auto mt-6" onClick={close}>
          Ver mi bosque
        </button>
      </div>
    </Modal>
  );
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { data } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const check = async (value: string) => {
    const p = data.settings.pin;
    if (!p) return onUnlock();
    if (await bridge.verifyPin(value, p.salt, p.hash)) onUnlock();
    else {
      setError(true);
      setPin('');
    }
  };
  return (
    <div className="grid h-full place-items-center">
      <div className="card w-full max-w-sm p-8 text-center">
        <div className="mx-auto mb-4 w-fit">
          <Logo size={56} />
        </div>
        <h1 className="text-xl font-extrabold">Bosque Sereno</h1>
        <p className="mt-1 flex items-center justify-center gap-2 text-sm text-muted">
          <Lock size={14} /> Escribe tu PIN
        </p>
        <input
          autoFocus
          type="password"
          inputMode="numeric"
          className="field mt-5 text-center text-2xl tracking-[0.5em]"
          value={pin}
          onChange={(e) => {
            setError(false);
            setPin(e.target.value.replace(/\D/g, '').slice(0, 8));
          }}
          onKeyDown={(e) => e.key === 'Enter' && pin && check(pin)}
          aria-label="PIN"
        />
        {error && <p className="mt-2 text-sm text-sos">PIN incorrecto</p>}
        <button className="btn-primary mt-5 w-full" disabled={pin.length < 4} onClick={() => check(pin)}>
          Entrar
        </button>
      </div>
    </div>
  );
}

function Shell() {
  const { data, screen, sosOpen, openSOS, relapseOpen, saveError } = useStore();
  const [unlocked, setUnlocked] = useState(!data.settings.pin);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        if (unlocked && data.settings.onboarded) openSOS();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSOS, unlocked, data.settings.onboarded]);

  // Al cambiar de sección, empezar desde arriba
  useEffect(() => {
    document.getElementById('contenido')?.scrollTo({ top: 0 });
  }, [screen]);

  if (!unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} />;
  if (!data.settings.onboarded) return <Onboarding />;

  return (
    <div className="flex h-full">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <main className="safe-top relative flex-1 overflow-y-auto px-4 pb-32 md:px-8 md:py-7 md:pb-7" id="contenido">
        <div key={screen} className="animate-fade-in">
          {screen === 'bosque' && <Dashboard />}
          {screen === 'aldea' && data.settings.foodEnabled && <Village />}
          {screen === 'ritual' && <Ritual />}
          {screen === 'laboratorio' && <Lab />}
          {screen === 'pasos' && <Steps />}
          {screen === 'estadisticas' && <Stats />}
          {screen === 'ajustes' && <Settings />}
        </div>
        {saveError && (
          <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-sos/50 bg-surface px-4 py-3 text-sm shadow-soft">
            No se pudo guardar: {saveError}
          </div>
        )}
      </main>
      <MobileNav />
      {sosOpen && <SOS />}
      {relapseOpen && <Relapse />}
      <MilestoneCelebration />
    </div>
  );
}

export default function App() {
  return (
    <AppLoader>
      {(initial) => (
        <StoreProvider initial={initial}>
          <RewardProvider>
            <Shell />
          </RewardProvider>
        </StoreProvider>
      )}
    </AppLoader>
  );
}
