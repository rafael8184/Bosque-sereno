import { ChartColumn, CloudRain, FlaskConical, Footprints, LifeBuoy, Settings, Sunrise, TreePine } from 'lucide-react';
import { useStore, type Screen } from '../store';
import { cx } from './ui';

const NAV: { key: Screen; label: string; icon: typeof TreePine }[] = [
  { key: 'bosque', label: 'Mi Bosque', icon: TreePine },
  { key: 'ritual', label: 'Solo por Hoy', icon: Sunrise },
  { key: 'laboratorio', label: 'Laboratorio', icon: FlaskConical },
  { key: 'pasos', label: '12 Pasos', icon: Footprints },
  { key: 'estadisticas', label: 'Estadísticas', icon: ChartColumn },
  { key: 'ajustes', label: 'Ajustes', icon: Settings },
];

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="rgb(var(--moss) / 0.16)" />
      <path d="M32 10 L46 34 H38 L48 48 H16 L26 34 H18 Z" fill="rgb(var(--moss))" />
      <rect x="29.5" y="46" width="5" height="8" rx="1.5" fill="rgb(var(--earth))" />
    </svg>
  );
}

export function Sidebar() {
  const { screen, go, openSOS, openRelapse, progress } = useStore();
  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r border-line/60 bg-surface/70 px-4 py-5">
      <div className="mb-6 flex items-center gap-3 px-2">
        <Logo />
        <div>
          <div className="text-lg font-extrabold leading-tight tracking-tight">Bosque Sereno</div>
          <div className="text-xs font-semibold text-faint">Solo por hoy</div>
        </div>
      </div>

      <button
        onClick={openSOS}
        className="btn-sos mb-6 w-full animate-pulse-soft whitespace-nowrap !px-3 !py-3.5 text-[15px]"
        title="Modo SOS (tecla F1)"
      >
        <LifeBuoy size={20} />
        SOS: tengo un impulso
      </button>

      <nav className="flex flex-col gap-1" aria-label="Navegación principal">
        {NAV.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => go(key)}
            aria-current={screen === key ? 'page' : undefined}
            className={cx(
              'flex items-center gap-3 rounded-xl px-3.5 py-3 text-left font-bold transition',
              screen === key ? 'bg-moss/15 text-ink' : 'text-muted hover:bg-surface2 hover:text-ink',
            )}
          >
            <Icon size={20} className={screen === key ? 'text-moss' : undefined} />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-xl border border-line/60 bg-surface2/50 px-3.5 py-3">
          <div className="label">Días de libertad</div>
          <div className="text-2xl font-extrabold text-moss">{progress.totalClean}</div>
        </div>
        <button onClick={() => openRelapse()} className="btn-ghost w-full justify-start !px-3.5 text-sm">
          <CloudRain size={18} />
          Registrar una caída
        </button>
      </div>
    </aside>
  );
}
