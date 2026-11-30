import { useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck, Sprout, TreePine } from 'lucide-react';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { Chip, StepDots } from '../components/ui';
import { ForestScene } from '../components/forest/ForestScene';
import { Logo } from '../components/Sidebar';
import { VALUE_OPTIONS } from '../content/act';
import { addDays, dayPhase, diffDays, formatLong, isValidKey, seasonFor } from '../lib/dates';
import { buildForest } from '../lib/forest';
import { computeHours } from '../lib/hours';
import { isDriveEnabled } from '../lib/googleDrive';
import { syncAdapter } from '../lib/syncPlatform';
import { SyncSettings } from './SyncSettings';

export function Onboarding() {
  const { data, progress, now, update } = useStore();
  const reward = useReward();
  const [step, setStep] = useState(syncAdapter.kind === 'drive' && isDriveEnabled() ? -1 : 0);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'hoy' | 'antes'>('hoy');
  const [start, setStart] = useState(addDays(progress.today, -3));
  const [values, setValues] = useState<string[]>([]);
  const [why, setWhy] = useState('');

  const model = useMemo(() => buildForest(data, progress, computeHours(data, now)), [data, progress, now]);

  const finish = () => {
    const journeyStart = mode === 'antes' && isValidKey(start) && start < progress.today ? start : progress.today;
    const prior = diffDays(journeyStart, progress.today);
    update((d) => {
      d.settings.name = name.trim();
      d.settings.onboarded = true;
      d.journeyStart = journeyStart;
      d.settings.lastConfirmedThrough = addDays(progress.today, -1);
      d.compass.values = values;
      if (why.trim()) d.compass.whys = [why.trim()];
      // Los hitos ya alcanzados con días previos se celebran una sola vez, de forma conjunta.
      d.settings.lastMilestoneCelebrated = 0;
    });
    reward({
      title: prior > 0 ? `${prior} días de libertad ya plantados` : 'Tu primera semilla está plantada',
      subtitle: 'Solo por hoy. Bienvenido a tu bosque.',
      icon: 'leaf',
      sound: 'milestone',
      particles: 'leaves',
    });
  };

  return (
    <div className="relative grid h-full place-items-center overflow-hidden">
      <ForestScene
        model={model}
        phase={dayPhase(now)}
        season={seasonFor(now, data.settings.hemisphere)}
        now={now}
        className="absolute inset-0 h-full w-full opacity-60"
      />
      <div className="absolute inset-0 bg-bg/50" />
      <div className="card relative mx-4 max-h-[92dvh] w-full max-w-xl overflow-y-auto p-6 animate-fade-up md:p-9">
        <div className="mb-6 flex items-center justify-between">
          <Logo size={40} />
          {step >= 0 && <StepDots total={4} current={step} />}
        </div>
        <div key={step} className="animate-fade-up">
          {step === 0 && (
            <div>
              <h1 className="text-3xl font-extrabold leading-tight">Bienvenido a Bosque Sereno</h1>
              <p className="mt-3 text-muted">
                Un espacio tranquilo para acompañarte, un día a la vez, en tu recuperación. Cada 6 horas libres nace un árbol. Cada impulso que
                surfeas hace brotar una flor. Y si un día caes, tu bosque <strong className="text-ink">no se destruye</strong>.
              </p>
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-moss/40 bg-moss/10 p-4 text-sm">
                <ShieldCheck className="mt-0.5 shrink-0 text-moss" size={20} />
                <span>Todo se guarda solo en este equipo. Sin cuentas, sin nube, sin internet.</span>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <button className="btn-primary" onClick={() => setStep(1)}>
                  Empezar <ArrowRight size={18} />
                </button>
                {syncAdapter.kind === 'drive' && (
                  <button className="btn-soft" onClick={() => setStep(-1)}>
                    Ya uso Bosque Sereno en mi PC
                  </button>
                )}
              </div>
            </div>
          )}
          {step === -1 && (
            <div>
              <h2 className="mb-1 text-2xl font-extrabold">Traer tu bosque desde la PC</h2>
              <p className="mb-4 text-sm text-muted">
                Cuando se conecte, tu progreso aparecerá aquí solo. Primero activa la sincronización en la PC (Ajustes).
              </p>
              <div className="-mx-6 md:mx-0">
                <SyncSettings />
              </div>
              <button className="btn-ghost" onClick={() => setStep(0)}>
                Volver
              </button>
            </div>
          )}
          {step === 1 && (
            <div>
              <h2 className="text-2xl font-extrabold">¿Cómo quieres que te llame?</h2>
              <p className="mt-1 text-sm text-muted">Opcional. Puedes dejarlo vacío.</p>
              <input
                className="field mt-5 text-lg"
                placeholder="Tu nombre o apodo"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setStep(2)}
                autoFocus
              />
              <button className="btn-primary mt-6" onClick={() => setStep(2)}>
                Siguiente <ArrowRight size={18} />
              </button>
            </div>
          )}
          {step === 2 && (
            <div>
              <h2 className="text-2xl font-extrabold">¿Cuándo empieza tu camino?</h2>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  onClick={() => setMode('hoy')}
                  className={`rounded-2xl border p-5 text-left transition ${mode === 'hoy' ? 'border-moss bg-moss/15 shadow-glow' : 'border-line bg-surface2/50'}`}
                >
                  <Sprout className="mb-2 text-moss" />
                  <div className="font-extrabold">Hoy empiezo</div>
                  <div className="text-sm text-muted">Planto mi primera semilla</div>
                </button>
                <button
                  onClick={() => setMode('antes')}
                  className={`rounded-2xl border p-5 text-left transition ${mode === 'antes' ? 'border-moss bg-moss/15 shadow-glow' : 'border-line bg-surface2/50'}`}
                >
                  <TreePine className="mb-2 text-moss" />
                  <div className="font-extrabold">Ya llevo días</div>
                  <div className="text-sm text-muted">Cuento mis días libres previos</div>
                </button>
              </div>
              {mode === 'antes' && (
                <div className="mt-4 animate-fade-up">
                  <label className="label">Mi primer día libre fue el…</label>
                  <input
                    type="date"
                    className="field mt-2"
                    value={start}
                    max={addDays(progress.today, -1)}
                    onChange={(e) => setStart(e.target.value)}
                  />
                  {isValidKey(start) && start < progress.today && (
                    <p className="mt-2 text-sm text-muted">
                      Desde el {formatLong(start)}: <strong className="text-moss">{diffDays(start, progress.today)} días libres</strong> que se plantarán
                      en tu bosque.
                    </p>
                  )}
                </div>
              )}
              <button className="btn-primary mt-6" onClick={() => setStep(3)}>
                Siguiente <ArrowRight size={18} />
              </button>
            </div>
          )}
          {step === 3 && (
            <div>
              <h2 className="text-2xl font-extrabold">Tu Norte</h2>
              <p className="mt-1 text-sm text-muted">Elige hasta 3 valores. Te los recordaremos en los momentos difíciles.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {VALUE_OPTIONS.slice(0, 12).map((v) => (
                  <Chip
                    key={v}
                    on={values.includes(v)}
                    onClick={() => setValues(values.includes(v) ? values.filter((x) => x !== v) : [...values, v].slice(-3))}
                  >
                    {v}
                  </Chip>
                ))}
              </div>
              <input
                className="field mt-5"
                placeholder="¿Por qué quieres esto? (una línea, opcional)"
                value={why}
                maxLength={180}
                onChange={(e) => setWhy(e.target.value)}
              />
              <button className="btn-primary mt-6" onClick={finish}>
                Plantar mi bosque <Sprout size={18} />
              </button>
              <p className="mt-5 text-xs text-faint">
                Bosque Sereno acompaña tu proceso, pero no sustituye a un profesional de la salud mental ni a un grupo de apoyo.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
