import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Flame, RotateCcw, ShoppingBag, Soup, Utensils, X } from 'lucide-react';
import { useStore } from '../store';
import { StepDots, cx } from '../components/ui';
import { HALT } from '../content/halt';
import { CRAVINGS, FOOD_ACTIONS, FOOD_PHRASES, HUNGER_CHECK } from '../content/food';
import { play } from '../lib/sound';
import type { CravingKind, HaltKey } from '../types';
import { Surf } from './SOS';
import { useVillageActions } from './useVillage';
import { useAllRecipes } from './Nutrition';

type Step = 'que' | 'hambre' | 'comer' | 'ola' | 'accion';

const panel = 'rounded-2xl border px-4 py-3 text-left transition';
const off = 'border-white/12 bg-white/5 text-white/80 hover:bg-white/10';
const on = 'border-[#f2994a] bg-[#f2994a]/25 text-white';

/** SOS para antojos de comida chatarra (vegano, sin culpa, sin rachas). */
export function FoodSOS() {
  const { data, closeSOS, go } = useStore();
  const { logCraving } = useVillageActions();
  const [step, setStep] = useState<Step>('que');
  const [craving, setCraving] = useState<CravingKind[]>([]);
  const [hunger, setHunger] = useState<'fisica' | 'antojo' | 'nose'>('nose');
  const [halt, setHalt] = useState<HaltKey[]>([]);
  const [action, setAction] = useState<string | undefined>();
  const [wave, setWave] = useState(1);
  const [intensity, setIntensity] = useState<number | undefined>();
  const recorded = useRef(false);

  const all = useAllRecipes();
  const quickRecipes = useMemo(() => all.filter((r) => r.cat !== 'snack' && r.minutes <= 10).slice(0, 3), [all]);
  const messages = useMemo(() => {
    const personal = data.compass.whys.map((w) => `Recuerda tu porqué: ${w}`);
    return FOOD_PHRASES.flatMap((p, i) => (personal.length && i % 3 === 2 ? [p, personal[i % personal.length]] : [p]));
  }, [data.compass.whys]);
  const suggestions = Array.from(new Set([...craving.flatMap((c) => FOOD_ACTIONS[c]), ...FOOD_ACTIONS.general])).slice(0, 7);

  const finish = (outcome: 'surfeado' | 'escuche' | 'cedi') => {
    recorded.current = true;
    logCraving({ craving, hunger, halt, action, outcome });
    closeSOS();
    go('aldea');
  };
  const close = () => {
    if (!recorded.current && step !== 'que') logCraving({ craving, hunger, halt, action, outcome: 'incompleto' });
    closeSOS();
  };
  const idx = ['que', 'hambre', 'ola', 'accion'].indexOf(step === 'comer' ? 'accion' : step);

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto animate-fade-in"
      style={{ background: 'radial-gradient(ellipse at 50% 20%, #3a2a1d 0%, #1a130d 55%, #0d0a07 100%)' }}
      role="dialog"
      aria-modal="true"
      aria-label="SOS de antojo"
    >
      <div className="safe-top flex items-center justify-between px-4 py-4 md:px-8 md:py-5">
        <div className="flex items-center gap-3 text-white/80">
          <Flame size={20} className="text-[#f2994a]" />
          <span className="font-bold">SOS · Antojo</span>
          <StepDots total={4} current={Math.max(0, idx)} />
        </div>
        <button className="btn-ghost !text-white/60 hover:!bg-white/10 hover:!text-white" onClick={close} aria-label="Salir">
          <X size={20} /> Salir
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-10 md:px-8">
        <div key={step} className="w-full max-w-3xl animate-fade-up">
          {step === 'que' && (
            <div className="flex flex-col items-center">
              <div className="label !text-white/60">Paso 1 · Nombrarlo</div>
              <h2 className="mt-2 text-center text-2xl font-extrabold text-white md:text-3xl">¿Qué se te antoja?</h2>
              <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
                {CRAVINGS.map((c) => (
                  <button
                    key={c.key}
                    className={cx(panel, craving.includes(c.key) ? on : off)}
                    onClick={() => {
                      play('tap');
                      setCraving(craving.includes(c.key) ? craving.filter((x) => x !== c.key) : [...craving, c.key]);
                    }}
                  >
                    <div className="font-extrabold">{c.label}</div>
                    {c.hint && <div className="text-xs opacity-70">{c.hint}</div>}
                  </button>
                ))}
              </div>
              <button className="btn-primary mt-8" onClick={() => setStep('hambre')}>
                Continuar <ArrowRight size={18} />
              </button>
            </div>
          )}

          {step === 'hambre' && (
            <div className="flex flex-col items-center">
              <div className="label !text-white/60">Paso 2 · Escuchar al cuerpo</div>
              <h2 className="mt-2 text-center text-2xl font-extrabold text-white md:text-3xl">¿Es hambre o es antojo?</h2>
              <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-white/5 p-4 text-white/85">
                  <div className="mb-2 font-extrabold text-[#a7e3bb]">Hambre física</div>
                  {HUNGER_CHECK.fisica.map((t) => (
                    <div key={t} className="text-sm">• {t}</div>
                  ))}
                </div>
                <div className="rounded-2xl bg-white/5 p-4 text-white/85">
                  <div className="mb-2 font-extrabold text-[#f2994a]">Antojo</div>
                  {HUNGER_CHECK.antojo.map((t) => (
                    <div key={t} className="text-sm">• {t}</div>
                  ))}
                </div>
              </div>
              <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row">
                <button className={cx(panel, off, 'flex-1')} onClick={() => { setHunger('fisica'); setStep('comer'); }}>
                  <Utensils className="mb-1 text-[#a7e3bb]" size={22} />
                  <div className="font-extrabold">Creo que es hambre real</div>
                  <div className="text-xs opacity-70">Comer algo casero y nutritivo</div>
                </button>
                <button className={cx(panel, off, 'flex-1')} onClick={() => { setHunger('antojo'); setStep('ola'); }}>
                  <Flame className="mb-1 text-[#f2994a]" size={22} />
                  <div className="font-extrabold">Es antojo</div>
                  <div className="text-xs opacity-70">Surfear la ola 3 minutos</div>
                </button>
                <button className={cx(panel, off, 'flex-1')} onClick={() => { setHunger('nose'); setStep('ola'); }}>
                  <div className="font-extrabold">No lo sé</div>
                  <div className="text-xs opacity-70">Bebe agua y surfea la ola</div>
                </button>
              </div>
            </div>
          )}

          {step === 'comer' && (
            <div className="flex flex-col items-center">
              <div className="label !text-white/60">Escuchar al cuerpo</div>
              <h2 className="mt-2 text-center text-2xl font-extrabold text-white md:text-3xl">Tu cuerpo pide combustible. Dáselo de verdad.</h2>
              <p className="mt-2 max-w-lg text-center text-white/70">Lo más rápido de tu cocina, vegano y casero:</p>
              <div className="mt-5 grid w-full gap-3 sm:grid-cols-3">
                {quickRecipes.map((r) => (
                  <button key={r.id} className={cx(panel, action === r.name ? on : off)} onClick={() => setAction(r.name)}>
                    <Soup className="mb-1 text-[#a7e3bb]" size={20} />
                    <div className="font-extrabold">{r.name}</div>
                    <div className="text-xs opacity-70">{r.minutes} min · {r.steps[0]}</div>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {[...FOOD_ACTIONS.dulce.slice(0, 1), ...FOOD_ACTIONS.salado.slice(2, 3), 'Algo de mi reserva rápida'].map((a) => (
                  <button key={a} className={cx('rounded-full border px-4 py-2 text-sm font-semibold', action === a ? on : off)} onClick={() => setAction(a)}>
                    {a}
                  </button>
                ))}
              </div>
              <button className="btn-primary mt-8 !px-8 !py-4 text-lg" onClick={() => finish('escuche')}>
                <Utensils size={20} /> Comí algo casero (+1 a tu aldea)
              </button>
              <button className="btn-ghost mt-3 !text-white/70 hover:!bg-white/10" onClick={() => setStep('ola')}>
                Pensándolo bien, es antojo
              </button>
            </div>
          )}

          {step === 'ola' && (
            <div className="flex justify-center">
              <Surf
                wave={wave}
                messages={messages}
                intensity={intensity}
                setIntensity={setIntensity}
                onDone={() => setStep('accion')}
                stepNo={3}
                label="Surfear el antojo"
                title="El antojo sube, llega a la cresta y baja. Obsérvalo."
              />
            </div>
          )}

          {step === 'accion' && (
            <div className="flex flex-col items-center">
              <div className="label !text-white/60">Paso 4 · ¿Qué necesitas de verdad?</div>
              <h2 className="mt-2 text-center text-2xl font-extrabold text-white md:text-3xl">Escaneo rápido HALT+</h2>
              <div className="mt-5 grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
                {HALT.map((h) => (
                  <button
                    key={h.key}
                    className={cx(panel, '!py-2.5', halt.includes(h.key) ? on : off)}
                    onClick={() => setHalt(halt.includes(h.key) ? halt.filter((x) => x !== h.key) : [...halt, h.key])}
                  >
                    <div className="font-extrabold">{h.label}</div>
                    <div className="text-xs opacity-70">{h.need}</div>
                  </button>
                ))}
              </div>
              <div className="mt-5 w-full">
                <div className="mb-2 text-sm font-semibold text-white/70">En vez del antojo, ahora:</div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button key={s} className={cx('rounded-full border px-4 py-2 text-sm font-semibold', action === s ? on : off)} onClick={() => setAction(action === s ? undefined : s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn-primary mt-8 !px-8 !py-4 text-lg" onClick={() => finish('surfeado')}>
                <Flame size={20} /> Superé el antojo (+1 a tu aldea)
              </button>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button className="btn-ghost !text-white/70 hover:!bg-white/10 hover:!text-white" onClick={() => { setWave((w) => w + 1); setStep('ola'); }}>
                  <RotateCcw size={16} /> Necesito otra ola
                </button>
                <button className="btn-ghost !text-white/60 hover:!bg-white/10 hover:!text-white" onClick={() => finish('cedi')}>
                  <ShoppingBag size={16} /> Lo compré / lo pedí
                </button>
              </div>
              <p className="mt-3 max-w-md text-center text-xs text-white/50">Si lo compraste, no pasa nada: aquí no hay rachas ni neblina. Registrarlo te ayuda a ver patrones.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
