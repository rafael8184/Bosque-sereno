import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CloudRain, Hand, HeartHandshake, ShieldPlus, Sunrise, X } from 'lucide-react';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { Chip, StepDots, cx } from '../components/ui';
import { HALT } from '../content/halt';
import { defuse, SELF_COMPASSION } from '../content/act';
import { BARRIER_SUGGESTIONS, DEVICE_OPTIONS, EMOTION_EXTRA, PERMISSION_SUGGESTIONS, PLACE_OPTIONS, TRIGGER_TIMES } from '../content/habits';
import { addDays, formatLong, isValidKey } from '../lib/dates';
import { uid } from '../lib/data';
import { play } from '../lib/sound';

type Step = 'inicio' | 'compasion' | 'disparador' | 'emocion' | 'pensamiento' | 'barrera' | 'retomar';
const ORDER: Step[] = ['inicio', 'compasion', 'disparador', 'emocion', 'pensamiento', 'barrera', 'retomar'];

export function Relapse() {
  const { data, progress, update, closeRelapse, relapseDate, go } = useStore();
  const reward = useReward();
  const pending = progress.pendingRelapse;

  const [relapseId, setRelapseId] = useState<string | null>(pending?.id ?? null);
  const [step, setStep] = useState<Step>(() => {
    if (!pending) return 'inicio';
    if (!pending.selfCompassionDone) return 'compasion';
    if (!pending.trigger) return 'disparador';
    if (!pending.emotion.length) return 'emocion';
    if (!pending.permissionThought) return 'pensamiento';
    if (!pending.newBarrier) return 'barrera';
    return 'retomar';
  });
  const [date, setDate] = useState(pending?.date ?? relapseDate ?? progress.today);
  const [moment, setMoment] = useState('');
  const [place, setPlace] = useState('');
  const [device, setDevice] = useState('');
  const [triggerText, setTriggerText] = useState('');
  const [emotions, setEmotions] = useState<string[]>(pending?.emotion ?? []);
  const [thought, setThought] = useState(pending?.permissionThought ?? '');
  const [barrier, setBarrier] = useState(pending?.newBarrier ?? '');
  const [makePlan, setMakePlan] = useState(true);
  const [phraseIdx, setPhraseIdx] = useState(0);

  const stepIndex = ORDER.indexOf(step);
  const phase = step === 'inicio' ? -1 : step === 'compasion' ? 0 : step === 'retomar' ? 2 : 1;

  useEffect(() => {
    if (step !== 'compasion') return;
    setPhraseIdx(0);
    const id = window.setInterval(() => setPhraseIdx((i) => Math.min(SELF_COMPASSION.length, i + 1)), 3800);
    return () => window.clearInterval(id);
  }, [step]);

  const patch = (fn: (r: (typeof data.relapses)[number]) => void) => {
    if (!relapseId) return;
    update((d) => {
      const r = d.relapses.find((x) => x.id === relapseId);
      if (r) fn(r);
    });
  };

  const begin = () => {
    const id = uid('r');
    const safeDate = isValidKey(date) && date <= progress.today ? date : progress.today;
    update((d) => {
      d.relapses.push({
        id,
        date: safeDate,
        at: new Date().toISOString(),
        trigger: '',
        emotion: [],
        permissionThought: '',
        newBarrier: '',
        selfCompassionDone: false,
        protocolCompleted: false,
      });
    });
    setRelapseId(id);
    setStep('compasion');
  };

  const next = () => setStep(ORDER[Math.min(ORDER.length - 1, stepIndex + 1)]);
  const back = () => setStep(ORDER[Math.max(1, stepIndex - 1)]);

  const triggerSummary = [moment && `[${moment}]`, place, device, triggerText.trim()].filter(Boolean).join(' · ');
  const defused = useMemo(() => (thought.trim() ? defuse(thought) : null), [thought]);

  const finish = () => {
    const barrierText = barrier.trim();
    update((d) => {
      const r = d.relapses.find((x) => x.id === relapseId);
      if (r) {
        r.protocolCompleted = true;
        r.completedAt = new Date().toISOString();
      }
      if (barrierText && !d.friction.some((f) => f.label.toLowerCase() === barrierText.toLowerCase())) {
        d.friction.push({ id: uid('fr'), label: barrierText, category: 'fisico', done: false, custom: true });
      }
      if (makePlan && barrierText && r?.trigger) {
        const cond = [r.trigger.replace(/\[|\]/g, '')].filter(Boolean);
        d.plans.push({
          id: uid('p'),
          when: cond,
          ifText: '',
          thenText: barrierText,
          halt: HALT.filter((h) => r.emotion.includes(h.label)).map((h) => h.key),
          active: true,
          createdAt: new Date().toISOString(),
          usedCount: 0,
        });
      }
    });
    closeRelapse();
    go('bosque');
    reward({
      title: 'La neblina se disipa',
      subtitle: `Tus ${progress.totalClean} días de libertad siguen intactos. Retomas el camino.`,
      icon: 'clear',
      sound: 'clear',
      particles: 'sparkles',
    });
  };

  const close = () => closeRelapse();

  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-bg/95 backdrop-blur animate-fade-in" role="dialog" aria-modal="true" aria-label="Protocolo de caída">
      <div className="safe-top flex items-center justify-between px-4 py-4 md:px-8 md:py-5">
        <div className="flex items-center gap-3 text-muted">
          <CloudRain size={20} />
          <span className="font-bold">Protocolo de caída y aprendizaje</span>
          {phase >= 0 && <StepDots total={3} current={phase} />}
        </div>
        <button className="btn-ghost" onClick={close}>
          <X size={18} /> {relapseId ? 'Continuar luego' : 'Cerrar'}
        </button>
      </div>

      <div className="flex flex-1 items-start justify-center px-4 pb-10 pt-2 md:px-8 md:pt-4">
        <div key={step} className="card w-full max-w-2xl p-5 animate-fade-up md:p-8">
          {step !== 'inicio' && step !== 'compasion' && (
            <button className="btn-ghost -ml-2 mb-4 !px-2" onClick={back}>
              <ArrowLeft size={18} /> Atrás
            </button>
          )}

          {step === 'inicio' && (
            <div>
              <div className="label">Sin juicio</div>
              <h2 className="mt-2 text-3xl font-extrabold">Gracias por tu honestidad.</h2>
              <p className="mt-3 text-muted">
                Una caída es un dato, no un veredicto. <strong className="text-ink">Tu bosque no se destruye</strong>: tus{' '}
                {progress.totalClean} días de libertad siguen ahí. Una neblina temporal lo cubrirá hasta que completes 3 pasos breves.
              </p>
              <div className="mt-6">
                <div className="label mb-2">¿Cuándo fue?</div>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip on={date === progress.today} onClick={() => setDate(progress.today)}>
                    Hoy
                  </Chip>
                  <Chip on={date === addDays(progress.today, -1)} onClick={() => setDate(addDays(progress.today, -1))}>
                    Ayer
                  </Chip>
                  <input
                    type="date"
                    className="field !w-auto !py-2"
                    value={date}
                    min={data.journeyStart}
                    max={progress.today}
                    onChange={(e) => e.target.value && setDate(e.target.value)}
                    aria-label="Elegir otra fecha"
                  />
                </div>
                <div className="mt-2 text-sm text-faint">{isValidKey(date) ? formatLong(date) : ''}</div>
              </div>
              <button className="btn-primary mt-8" onClick={begin}>
                Empezar (3 pasos) <ArrowRight size={18} />
              </button>
            </div>
          )}

          {step === 'compasion' && (
            <div className="text-center">
              <div className="label">Paso 1 de 3 · Autocompasión</div>
              <div className="mx-auto mt-6 grid h-20 w-20 place-items-center rounded-full bg-earth/20 text-earth">
                <Hand size={36} />
              </div>
              <h2 className="mt-5 text-2xl font-extrabold">Pon una mano en el pecho y respira tres veces.</h2>
              <div className="mx-auto mt-6 min-h-[132px] max-w-md space-y-3">
                {SELF_COMPASSION.map((p, i) => (
                  <p
                    key={p}
                    className={cx('text-lg font-semibold transition-all duration-700', i < phraseIdx ? 'translate-y-0 text-ink opacity-100' : 'translate-y-2 opacity-0')}
                  >
                    {p}
                  </p>
                ))}
              </div>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                La vergüenza empuja a repetir. La amabilidad te permite aprender y seguir.
              </p>
              <button
                className="btn-primary mx-auto mt-8"
                onClick={() => {
                  play('commit');
                  patch((r) => (r.selfCompassionDone = true));
                  next();
                }}
              >
                <HeartHandshake size={18} /> Me hablé con amabilidad
              </button>
            </div>
          )}

          {step === 'disparador' && (
            <div>
              <div className="label">Paso 2 de 3 · Análisis funcional · 1/4</div>
              <h2 className="mt-2 text-2xl font-extrabold">¿Cuál fue el disparador exacto?</h2>
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {TRIGGER_TIMES.map((t) => (
                    <Chip key={t.label} on={moment === t.label} onClick={() => setMoment(moment === t.label ? '' : t.label)}>
                      {t.label}
                    </Chip>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {PLACE_OPTIONS.map((p) => (
                    <Chip key={p} on={place === p} onClick={() => setPlace(place === p ? '' : p)}>
                      {p}
                    </Chip>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {DEVICE_OPTIONS.map((p) => (
                    <Chip key={p} on={device === p} onClick={() => setDevice(device === p ? '' : p)}>
                      {p}
                    </Chip>
                  ))}
                </div>
                <input className="field" placeholder="¿Qué pasó justo antes? (opcional)" value={triggerText} onChange={(e) => setTriggerText(e.target.value)} maxLength={300} />
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  className="btn-primary"
                  onClick={() => {
                    const summary = triggerSummary || 'No lo tengo claro';
                    update((d) => {
                      const r = d.relapses.find((x) => x.id === relapseId);
                      if (r) r.trigger = summary;
                      if (place || device) {
                        d.triggers.push({
                          id: uid('t'),
                          at: (() => {
                            const tt = TRIGGER_TIMES.find((t) => t.label === moment);
                            const base = new Date(`${r?.date ?? progress.today}T12:00:00`);
                            if (tt) base.setHours(tt.hour, 0, 0, 0);
                            return base.toISOString();
                          })(),
                          place,
                          device,
                          halt: [],
                          craving: '',
                          response: 'cedi',
                          note: triggerText.trim(),
                          source: 'caida',
                        });
                      }
                    });
                    next();
                  }}
                >
                  Siguiente <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 'emocion' && (
            <div>
              <div className="label">Paso 2 de 3 · Análisis funcional · 2/4</div>
              <h2 className="mt-2 text-2xl font-extrabold">¿Qué sentías antes?</h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {[...HALT.map((h) => h.label), ...EMOTION_EXTRA].map((e) => (
                  <Chip key={e} on={emotions.includes(e)} onClick={() => setEmotions(emotions.includes(e) ? emotions.filter((x) => x !== e) : [...emotions, e])}>
                    {e}
                  </Chip>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  className="btn-primary"
                  onClick={() => {
                    patch((r) => (r.emotion = emotions.length ? emotions : ['No lo sé']));
                    next();
                  }}
                >
                  Siguiente <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 'pensamiento' && (
            <div>
              <div className="label">Paso 2 de 3 · Análisis funcional · 3/4</div>
              <h2 className="mt-2 text-2xl font-extrabold">¿Qué pensamiento te dio permiso?</h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {PERMISSION_SUGGESTIONS.map((p) => (
                  <Chip key={p} on={thought === p} onClick={() => setThought(thought === p ? '' : p)}>
                    «{p}»
                  </Chip>
                ))}
              </div>
              <input className="field mt-4" placeholder="O escríbelo con tus palabras…" value={thought} onChange={(e) => setThought(e.target.value)} maxLength={200} />
              {defused && (
                <div className="mt-5 rounded-2xl border border-moss/40 bg-moss/10 p-4 animate-fade-up">
                  <div className="label !text-moss">Defusión: tomar distancia</div>
                  <p className="mt-1 font-semibold">{defused.noticing}</p>
                  <p className="mt-1 text-sm text-muted">{defused.distance}</p>
                </div>
              )}
              <div className="mt-6 flex justify-end">
                <button
                  className="btn-primary"
                  onClick={() => {
                    const t = thought.trim() || 'No lo identifiqué';
                    update((d) => {
                      const r = d.relapses.find((x) => x.id === relapseId);
                      if (r) r.permissionThought = t;
                      if (thought.trim() && !d.thoughts.some((x) => x.text.toLowerCase() === t.toLowerCase())) {
                        d.thoughts.push({ id: uid('th'), text: t, createdAt: new Date().toISOString(), defusedCount: 1 });
                      }
                    });
                    next();
                  }}
                >
                  Siguiente <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 'barrera' && (
            <div>
              <div className="label">Paso 2 de 3 · Análisis funcional · 4/4</div>
              <h2 className="mt-2 text-2xl font-extrabold">¿Qué nueva barrera física vas a poner?</h2>
              <p className="mt-1 text-sm text-muted">La fuerza de voluntad se agota. El entorno trabaja por ti las 24 horas.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {BARRIER_SUGGESTIONS.map((b) => (
                  <Chip key={b} on={barrier === b} onClick={() => setBarrier(barrier === b ? '' : b)}>
                    {b}
                  </Chip>
                ))}
              </div>
              <input className="field mt-4" placeholder="O escribe tu barrera…" value={barrier} onChange={(e) => setBarrier(e.target.value)} maxLength={160} />
              <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-muted">
                <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--moss))]" checked={makePlan} onChange={(e) => setMakePlan(e.target.checked)} />
                Crear también un plan Si–Entonces con este disparador
              </label>
              <div className="mt-6 flex justify-end">
                <button
                  className="btn-primary"
                  onClick={() => {
                    patch((r) => (r.newBarrier = barrier.trim() || 'La pensaré mañana'));
                    next();
                  }}
                >
                  Siguiente <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 'retomar' && (
            <div className="text-center">
              <div className="label">Paso 3 de 3 · Retomar el camino</div>
              <div className="mx-auto mt-6 grid h-20 w-20 place-items-center rounded-full bg-moss/20 text-moss">
                <ShieldPlus size={36} />
              </div>
              <h2 className="mt-5 text-3xl font-extrabold">Tu bosque sigue en pie.</h2>
              <p className="mx-auto mt-3 max-w-md text-muted">
                <strong className="text-ink">{progress.totalClean} días de libertad acumulados</strong> siguen siendo tuyos. La racha se reinicia; lo
                aprendido se queda contigo.
              </p>
              {barrier.trim() && (
                <div className="mx-auto mt-5 max-w-md rounded-2xl border border-line bg-surface2/60 p-4 text-left">
                  <div className="label">Tu nueva barrera</div>
                  <div className="mt-1 font-semibold">{barrier.trim()}</div>
                  <div className="mt-1 text-xs text-faint">Se añadió a tu lista de fricción ambiental en el Laboratorio.</div>
                </div>
              )}
              <button className="btn-primary mx-auto mt-8 !px-8 !py-4 text-lg" onClick={finish}>
                <Sunrise size={22} /> Solo por hoy, vuelvo a empezar
              </button>
              <p className="mx-auto mt-6 max-w-md text-xs text-faint">
                Si en algún momento sientes que no puedes más o piensas en hacerte daño, busca ayuda de inmediato: llama a los servicios de
                emergencia de tu país o a una línea de crisis.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
