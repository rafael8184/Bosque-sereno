import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CloudRain, Droplets, Leaf, Moon, Pencil, Sunrise } from 'lucide-react';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { Chip, StepDots, Tabs, cx } from '../components/ui';
import { HALT } from '../content/halt';
import { DEVICE_OPTIONS, GRATITUDE_SUGGESTIONS, INTENTION_SUGGESTIONS, PLACE_OPTIONS, WENT_WELL_SUGGESTIONS } from '../content/habits';
import { addDays, formatShort } from '../lib/dates';
import { uid } from '../lib/data';
import type { HaltKey } from '../types';

function Shell({ children, step, total, onBack }: { children: React.ReactNode; step: number; total: number; onBack?: () => void }) {
  return (
    <div className="card mx-auto w-full max-w-2xl p-5 md:p-8">
      <div className="mb-6 flex items-center justify-between">
        {onBack && step > 0 ? (
          <button className="btn-ghost !px-2" onClick={onBack}>
            <ArrowLeft size={18} /> Atrás
          </button>
        ) : (
          <span />
        )}
        <StepDots total={total} current={step} />
      </div>
      <div key={step} className="animate-fade-up">
        {children}
      </div>
    </div>
  );
}

function Morning() {
  const { data, progress, update } = useStore();
  const reward = useReward();
  const existing = data.days[progress.today]?.morning;
  const [editing, setEditing] = useState(!existing);
  const [step, setStep] = useState(0);
  const [halt, setHalt] = useState<HaltKey[]>(existing?.halt ?? []);
  const [fine, setFine] = useState(false);
  const [intention, setIntention] = useState(existing?.intention ?? '');

  const save = () => {
    update((d) => {
      const rec = d.days[progress.today] ?? { date: progress.today };
      rec.morning = { at: new Date().toISOString(), committed: true, halt, intention: intention.trim() };
      d.days[progress.today] = rec;
    });
    setEditing(false);
    reward({
      title: 'Compromiso sellado: solo por hoy',
      subtitle: 'Un sol suave ilumina tu bosque.',
      icon: 'sun',
      sound: 'commit',
      particles: 'sparkles',
    });
  };

  if (!editing && existing) {
    return (
      <div className="card mx-auto w-full max-w-2xl p-5 md:p-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-earth/20 text-earth">
          <Sunrise size={30} />
        </div>
        <h2 className="text-2xl font-extrabold">Hoy elegiste tu libertad</h2>
        <p className="mt-2 text-muted">Solo por hoy. Las próximas 24 horas, nada más.</p>
        {existing.intention && (
          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-line bg-surface2/60 p-4">
            <div className="label">Tu micro-intención</div>
            <div className="mt-1 text-lg font-bold">{existing.intention}</div>
          </div>
        )}
        <button className="btn-ghost mx-auto mt-6" onClick={() => { setEditing(true); setStep(0); }}>
          <Pencil size={16} /> Editar
        </button>
      </div>
    );
  }

  return (
    <Shell step={step} total={3} onBack={() => setStep((s) => s - 1)}>
      {step === 0 && (
        <div className="text-center">
          <div className="label">Ritual de la mañana · 1 minuto</div>
          <h2 className="mt-2 text-3xl font-extrabold">No tienes que prometer para siempre.</h2>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Solo las próximas 24 horas. Si el día se pone difícil, solo los próximos 15 minutos.
          </p>
          <button className="btn-primary mx-auto mt-8 !px-8 !py-4 text-lg" onClick={() => setStep(1)}>
            <Sunrise size={22} /> Solo por hoy elijo mi libertad
          </button>
        </div>
      )}
      {step === 1 && (
        <div>
          <div className="label">Escáner HALT+</div>
          <h2 className="mt-2 text-2xl font-extrabold">¿Cómo llegas hoy?</h2>
          <p className="mt-1 text-sm text-muted">Toca lo que sientas. Nombrarlo ya le quita fuerza.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Chip on={fine} onClick={() => { setFine(!fine); setHalt([]); }}>
              Estoy bien
            </Chip>
            {HALT.map((h) => (
              <Chip
                key={h.key}
                on={halt.includes(h.key)}
                onClick={() => {
                  setFine(false);
                  setHalt(halt.includes(h.key) ? halt.filter((x) => x !== h.key) : [...halt, h.key]);
                }}
              >
                {h.short}
              </Chip>
            ))}
          </div>
          {halt.length > 0 && (
            <div className="mt-5 rounded-2xl bg-surface2/60 p-4 text-sm text-muted">
              Hoy cuídalo: {halt.map((h) => HALT.find((x) => x.key === h)!.need.toLowerCase()).join('; ')}.
            </div>
          )}
          <div className="mt-8 flex justify-end">
            <button className="btn-primary" onClick={() => setStep(2)}>
              Siguiente <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
      {step === 2 && (
        <div>
          <div className="label">Una sola cosa</div>
          <h2 className="mt-2 text-2xl font-extrabold">Tu micro-intención para hoy</h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {INTENTION_SUGGESTIONS.map((s) => (
              <Chip key={s} on={intention === s} onClick={() => setIntention(intention === s ? '' : s)}>
                {s}
              </Chip>
            ))}
          </div>
          <input
            className="field mt-4"
            placeholder="O escribe la tuya…"
            value={intention}
            maxLength={140}
            onChange={(e) => setIntention(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
          />
          <div className="mt-8 flex justify-end">
            <button className="btn-primary" onClick={save}>
              Sellar mi día <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Evening() {
  const { data, progress, update, openRelapse } = useStore();
  const reward = useReward();
  const existing = data.days[progress.today]?.evening;
  const [editing, setEditing] = useState(!existing);
  const [step, setStep] = useState(0);
  const [clean, setClean] = useState(existing?.clean ?? !progress.todayHasRelapse);
  const [wentWell, setWentWell] = useState(existing?.wentWell ?? '');
  const [hadTrigger, setHadTrigger] = useState<boolean | null>(existing ? existing.hadTrigger : null);
  const [trigger, setTrigger] = useState(existing?.trigger ?? '');
  const [place, setPlace] = useState('');
  const [device, setDevice] = useState('');
  const [tHalt, setTHalt] = useState<HaltKey[]>([]);
  const [gratitude, setGratitude] = useState(existing?.gratitude ?? '');

  const save = () => {
    const isClean = clean && !progress.todayHasRelapse;
    update((d) => {
      const rec = d.days[progress.today] ?? { date: progress.today };
      rec.evening = {
        at: new Date().toISOString(),
        clean: isClean,
        wentWell: wentWell.trim(),
        trigger: trigger.trim(),
        hadTrigger: Boolean(hadTrigger),
        gratitude: gratitude.trim(),
      };
      d.days[progress.today] = rec;
      if (hadTrigger && (place || device || tHalt.length || trigger.trim())) {
        d.triggers.push({
          id: uid('t'),
          at: new Date().toISOString(),
          place,
          device,
          halt: tHalt,
          craving: '',
          response: isClean ? 'surfee' : 'cedi',
          note: trigger.trim(),
          source: 'noche',
        });
      }
    });
    setEditing(false);
    reward(
      isClean
        ? {
            title: existing ? 'Inventario actualizado' : 'Regaste tu bosque',
            subtitle: existing ? 'Tu árbol de hoy sigue firme.' : `Nació el árbol del día ${progress.totalClean + (progress.todayClosedClean ? 0 : 1)}.`,
            icon: 'drop',
            sound: 'water',
            particles: 'drops',
          }
        : { title: 'Inventario guardado', subtitle: 'Mirar con honestidad también es avanzar.', icon: 'leaf', sound: 'commit', particles: 'leaves' },
    );
  };

  if (!editing && existing) {
    return (
      <div className="card mx-auto w-full max-w-2xl p-5 md:p-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-sky/20 text-sky">
          <Droplets size={30} />
        </div>
        <h2 className="text-2xl font-extrabold">{existing.clean ? 'Día cerrado en libertad' : 'Inventario del día guardado'}</h2>
        <p className="mt-2 text-muted">
          {existing.clean ? 'Tu árbol de hoy fue plantado y regado.' : 'Mañana es un día nuevo. Solo por hoy.'}
        </p>
        <div className="mx-auto mt-6 grid max-w-lg gap-3 text-left">
          {existing.wentWell && (
            <div className="rounded-2xl border border-line bg-surface2/60 p-4">
              <div className="label">Salió bien</div>
              <div className="mt-1 font-semibold">{existing.wentWell}</div>
            </div>
          )}
          {existing.gratitude && (
            <div className="rounded-2xl border border-line bg-surface2/60 p-4">
              <div className="label">Agradezco</div>
              <div className="mt-1 font-semibold">{existing.gratitude}</div>
            </div>
          )}
        </div>
        <button className="btn-ghost mx-auto mt-6" onClick={() => { setEditing(true); setStep(0); }}>
          <Pencil size={16} /> Editar
        </button>
      </div>
    );
  }

  return (
    <Shell step={step} total={4} onBack={() => setStep((s) => s - 1)}>
      {step === 0 && (
        <div className="text-center">
          <div className="label">Cierre del día · Paso 10 · 2 minutos</div>
          <h2 className="mt-2 text-3xl font-extrabold">¿Cómo fue tu día?</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">Sin culpa. Solo honestidad: es un dato, no un veredicto.</p>
          {progress.todayHasRelapse ? (
            <div className="mt-8">
              <p className="mx-auto max-w-md text-sm text-muted">
                Hoy registraste una caída. Aun así, tu inventario riega lo aprendido.
              </p>
              <button className="btn-primary mx-auto mt-5" onClick={() => { setClean(false); setStep(1); }}>
                Continuar con el inventario <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-4">
              <button
                className="rounded-2xl border border-moss/50 bg-moss/15 p-6 text-left transition hover:bg-moss/25"
                onClick={() => {
                  setClean(true);
                  setStep(1);
                }}
              >
                <Leaf className="mb-3 text-moss" size={28} />
                <div className="text-lg font-extrabold">Día libre</div>
                <div className="text-sm text-muted">Planta el árbol de hoy</div>
              </button>
              <button
                className="rounded-2xl border border-line bg-surface2/60 p-6 text-left transition hover:border-mist/60"
                onClick={() => openRelapse({ date: progress.today })}
              >
                <CloudRain className="mb-3 text-mist" size={28} />
                <div className="text-lg font-extrabold">Hubo una caída</div>
                <div className="text-sm text-muted">3 pasos breves, sin juicio</div>
              </button>
            </div>
          )}
        </div>
      )}
      {step === 1 && (
        <div>
          <h2 className="text-2xl font-extrabold">¿Qué salió bien hoy?</h2>
          <p className="mt-1 text-sm text-muted">Aunque sea pequeño. Tu cerebro necesita registrar lo que funciona.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {WENT_WELL_SUGGESTIONS.map((s) => (
              <Chip key={s} on={wentWell === s} onClick={() => setWentWell(wentWell === s ? '' : s)}>
                {s}
              </Chip>
            ))}
          </div>
          <textarea className="field mt-4 min-h-[90px] resize-none" placeholder="Escribe una línea…" value={wentWell} onChange={(e) => setWentWell(e.target.value)} maxLength={400} />
          <div className="mt-6 flex justify-end">
            <button className="btn-primary" onClick={() => setStep(2)}>
              Siguiente <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
      {step === 2 && (
        <div>
          <h2 className="text-2xl font-extrabold">¿Hubo algún disparador?</h2>
          <div className="mt-5 flex gap-3">
            <Chip on={hadTrigger === false} onClick={() => setHadTrigger(false)}>
              No, fue un día tranquilo
            </Chip>
            <Chip on={hadTrigger === true} onClick={() => setHadTrigger(true)}>
              Sí, hubo uno
            </Chip>
          </div>
          {hadTrigger && (
            <div className="mt-6 space-y-4 animate-fade-up">
              <div>
                <div className="label mb-2">Dónde</div>
                <div className="flex flex-wrap gap-2">
                  {PLACE_OPTIONS.map((p) => (
                    <Chip key={p} on={place === p} onClick={() => setPlace(place === p ? '' : p)}>
                      {p}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <div className="label mb-2">Con qué</div>
                <div className="flex flex-wrap gap-2">
                  {DEVICE_OPTIONS.map((p) => (
                    <Chip key={p} on={device === p} onClick={() => setDevice(device === p ? '' : p)}>
                      {p}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <div className="label mb-2">Cómo me sentía</div>
                <div className="flex flex-wrap gap-2">
                  {HALT.map((h) => (
                    <Chip key={h.key} on={tHalt.includes(h.key)} onClick={() => setTHalt(tHalt.includes(h.key) ? tHalt.filter((x) => x !== h.key) : [...tHalt, h.key])}>
                      {h.label}
                    </Chip>
                  ))}
                </div>
              </div>
              <input className="field" placeholder="¿Qué pasó? (opcional)" value={trigger} onChange={(e) => setTrigger(e.target.value)} maxLength={300} />
            </div>
          )}
          <div className="mt-6 flex justify-end">
            <button className="btn-primary" disabled={hadTrigger === null} onClick={() => setStep(3)}>
              Siguiente <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
      {step === 3 && (
        <div>
          <h2 className="text-2xl font-extrabold">¿Qué agradeces hoy?</h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {GRATITUDE_SUGGESTIONS.map((s) => (
              <Chip key={s} on={gratitude === s} onClick={() => setGratitude(gratitude === s ? '' : s)}>
                {s}
              </Chip>
            ))}
          </div>
          <textarea className="field mt-4 min-h-[90px] resize-none" placeholder="Escribe una línea…" value={gratitude} onChange={(e) => setGratitude(e.target.value)} maxLength={400} />
          <div className="mt-6 flex justify-end">
            <button className="btn-primary" onClick={save}>
              <Droplets size={18} /> {clean && !progress.todayHasRelapse ? 'Regar mi bosque' : 'Guardar inventario'}
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}

function WeekStrip() {
  const { data, progress } = useStore();
  const days = Array.from({ length: 7 }).map((_, i) => addDays(progress.today, i - 6));
  return (
    <div className="card mx-auto mt-6 flex w-full max-w-2xl items-center justify-between px-3 py-4 sm:px-6">
      {days.map((d) => {
        const rec = data.days[d];
        const relapse = progress.relapseDays.has(d);
        const clean = progress.cleanDays.includes(d);
        const isToday = d === progress.today;
        return (
          <div key={d} className="flex flex-col items-center gap-1.5">
            <div className={cx('text-xs font-bold', isToday ? 'text-ink' : 'text-faint')}>{isToday ? 'Hoy' : formatShort(d)}</div>
            <div
              className={cx(
                'grid h-9 w-9 place-items-center rounded-full border text-xs',
                relapse ? 'border-mist/60 bg-mist/15 text-mist' : clean ? 'border-moss/60 bg-moss/20 text-moss' : 'border-line text-faint',
              )}
              title={relapse ? 'Día de aprendizaje' : clean ? 'Día libre' : isToday ? 'En curso' : 'Antes de comenzar'}
            >
              {relapse ? <CloudRain size={15} /> : clean ? <Leaf size={15} /> : '·'}
            </div>
            <div className="flex gap-1">
              <Sunrise size={12} className={rec?.morning ? 'text-earth' : 'text-line'} />
              <Moon size={12} className={rec?.evening ? 'text-sky' : 'text-line'} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Ritual() {
  const { sub, now, data, progress } = useStore();
  const initial = sub === 'noche' || sub === 'manana' ? sub : data.days[progress.today]?.morning || now.getHours() >= 17 ? 'noche' : 'manana';
  const [tab, setTab] = useState<'manana' | 'noche'>(initial);
  useEffect(() => {
    if (sub === 'noche' || sub === 'manana') setTab(sub);
  }, [sub]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 text-center">
        <div className="label">Ritual diario</div>
        <h1 className="h-title mt-1">Solo por Hoy</h1>
      </div>
      <div className="flex justify-center">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'manana', label: 'Mañana · Compromiso', icon: <Sunrise size={16} /> },
            { key: 'noche', label: 'Noche · Inventario', icon: <Moon size={16} /> },
          ]}
        />
      </div>
      {tab === 'manana' ? <Morning key="m" /> : <Evening key="n" />}
      <WeekStrip />
    </div>
  );
}
