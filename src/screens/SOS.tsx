import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CloudRain, Compass, Flower2, RotateCcw, Waves, Wind, X } from 'lucide-react';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { StepDots, cx } from '../components/ui';
import { HALT, HALT_BY_KEY, GENERAL_ACTIONS } from '../content/halt';
import { DEFUSION_PHRASES } from '../content/act';
import { play } from '../lib/sound';
import { uid } from '../lib/data';
import type { HaltKey } from '../types';

const BREATH_TOTAL = 60;
const SURF_TOTAL = 180;

/** Segundos transcurridos desde que `running` pasó a true. */
function useElapsed(running: boolean, key: unknown) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    setElapsed(0);
    if (!running) return;
    const start = performance.now();
    const id = window.setInterval(() => setElapsed((performance.now() - start) / 1000), 200);
    return () => window.clearInterval(id);
  }, [running, key]);
  return elapsed;
}

function fmt(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------- Paso 1: Suspiro fisiológico ----------
const BREATH_PHASES = [
  { text: 'Inhala por la nariz', sub: 'llena los pulmones', dur: 2, scale: 0.86 },
  { text: 'Un poco más', sub: 'segunda inhalación corta', dur: 1, scale: 1 },
  { text: 'Exhala lento por la boca', sub: 'largo, como un suspiro', dur: 6, scale: 0.48 },
  { text: 'Descansa', sub: '', dur: 1, scale: 0.48 },
];
const CYCLE = BREATH_PHASES.reduce((a, p) => a + p.dur, 0);

function Breathing({ onDone }: { onDone: () => void }) {
  const elapsed = useElapsed(true, 'breath');
  const inCycle = elapsed % CYCLE;
  let acc = 0;
  let idx = 0;
  for (let i = 0; i < BREATH_PHASES.length; i++) {
    if (inCycle < acc + BREATH_PHASES[i].dur) {
      idx = i;
      break;
    }
    acc += BREATH_PHASES[i].dur;
  }
  const ph = BREATH_PHASES[idx];
  const lastIdx = useRef(-1);
  useEffect(() => {
    if (lastIdx.current === idx) return;
    lastIdx.current = idx;
    if (idx === 0) play('breath-in');
    if (idx === 2) play('breath-out');
  }, [idx]);
  useEffect(() => {
    if (elapsed >= BREATH_TOTAL) onDone();
  }, [elapsed, onDone]);

  const ring = 2 * Math.PI * 160;
  return (
    <div className="flex flex-col items-center">
      <div className="label !text-white/60">Paso 1 · Regulación (60 segundos)</div>
      <h2 className="mt-2 text-2xl font-extrabold text-white md:text-3xl">Estás a salvo. Esta ola va a pasar.</h2>
      <div className="relative my-8 grid h-[300px] w-[300px] place-items-center sm:my-10 sm:h-[360px] sm:w-[360px]">
        <svg className="absolute inset-0" viewBox="0 0 360 360">
          <circle cx="180" cy="180" r="160" stroke="rgb(255 255 255 / 0.1)" strokeWidth="6" fill="none" />
          <circle
            cx="180"
            cy="180"
            r="160"
            stroke="rgb(var(--moss))"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={ring}
            strokeDashoffset={ring * (1 - Math.min(1, elapsed / BREATH_TOTAL))}
            transform="rotate(-90 180 180)"
            style={{ transition: 'stroke-dashoffset 0.25s linear' }}
          />
        </svg>
        <div
          className="breath-circle absolute h-[234px] w-[234px] rounded-full sm:h-[280px] sm:w-[280px]"
          style={{
            transform: `scale(${ph.scale})`,
            transition: `transform ${ph.dur}s ${idx === 2 ? 'cubic-bezier(.3,.1,.3,1)' : 'ease-in-out'}`,
            background: 'radial-gradient(circle at 40% 35%, rgb(var(--moss) / 0.9), rgb(var(--moss-deep) / 0.65) 60%, rgb(var(--moss-deep) / 0.25))',
            boxShadow: '0 0 80px rgb(var(--moss) / 0.35)',
          }}
        />
        <div className="relative text-center">
          <div className="text-2xl font-extrabold text-white drop-shadow">{ph.text}</div>
          <div className="text-sm font-semibold text-white/75">{ph.sub}</div>
        </div>
      </div>
      <div className="flex items-center gap-4 text-white/70">
        <span className="font-mono text-lg">{fmt(BREATH_TOTAL - elapsed)}</span>
        <button className="btn-ghost !text-white/70 hover:!bg-white/10 hover:!text-white" onClick={onDone}>
          Ir a la ola <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ---------- Paso 2: Surf del impulso ----------
function envelope(t: number) {
  if (t < 0.35) return 0.25 + 0.75 * Math.sin(((t / 0.35) * Math.PI) / 2);
  return 0.12 + 0.88 * Math.cos((((t - 0.35) / 0.65) * Math.PI) / 2);
}

function Wave({ startedAt, total, reduced }: { startedAt: number; total: number; reduced: boolean }) {
  const pathRef = useRef<SVGPathElement>(null);
  const backRef = useRef<SVGPathElement>(null);
  const surferRef = useRef<SVGGElement>(null);
  useEffect(() => {
    let raf = 0;
    const W = 900;
    const H = 260;
    const mid = 150;
    const draw = () => {
      const now = performance.now();
      const t = Math.min(1, (now - startedAt) / 1000 / total);
      const A = envelope(t) * 82;
      const phase = reduced ? 0 : (now / 1000) * 1.6;
      const build = (amp: number, ph: number, lambda: number) => {
        let d = `M0,${H}`;
        for (let x = 0; x <= W; x += 12) {
          const y = mid - amp * Math.sin((2 * Math.PI * x) / lambda - ph) * (0.6 + 0.4 * Math.sin((Math.PI * x) / W));
          d += ` L${x},${y.toFixed(1)}`;
        }
        return d + ` L${W},${H} Z`;
      };
      pathRef.current?.setAttribute('d', build(A, phase, 420));
      backRef.current?.setAttribute('d', build(A * 0.7, phase * 0.7 + 1.3, 520));
      const sx = W * 0.5;
      const sy = mid - A * Math.sin((2 * Math.PI * sx) / 420 - phase) * 1;
      const slope = Math.cos((2 * Math.PI * sx) / 420 - phase) * A * ((2 * Math.PI) / 420);
      surferRef.current?.setAttribute('transform', `translate(${sx},${(sy - 10).toFixed(1)}) rotate(${(-Math.atan(slope) * 180) / Math.PI})`);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [startedAt, total, reduced]);
  return (
    <svg viewBox="0 0 900 260" preserveAspectRatio="xMidYMid slice" className="h-[240px] w-full" aria-hidden>
      <defs>
        <linearGradient id="sosWave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc6e8" />
          <stop offset="1" stopColor="#24557a" />
        </linearGradient>
      </defs>
      <path ref={backRef} fill="#3c7fa8" opacity={0.45} />
      <path ref={pathRef} fill="url(#sosWave)" />
      <g ref={surferRef}>
        <ellipse cx={0} cy={6} rx={22} ry={4} fill="#f6d29a" />
        <circle cx={0} cy={-10} r={9} fill="#fff" />
      </g>
    </svg>
  );
}

function Surf({
  wave,
  messages,
  intensity,
  setIntensity,
  onDone,
}: {
  wave: number;
  messages: string[];
  intensity?: number;
  setIntensity: (n: number) => void;
  onDone: () => void;
}) {
  const startedAt = useMemo(() => performance.now(), [wave]);
  const elapsed = useElapsed(true, wave);
  const { data } = useStore();
  const done = elapsed >= SURF_TOTAL;
  const msg = messages[Math.floor(elapsed / 12) % messages.length];
  const chimed = useRef(false);
  useEffect(() => {
    if (done && !chimed.current) {
      chimed.current = true;
      play('commit');
    }
  }, [done]);

  return (
    <div className="flex w-full max-w-4xl flex-col items-center">
      <div className="label !text-white/60">Paso 2 · Surfear la ola (3 minutos){wave > 1 ? ` · ola ${wave}` : ''}</div>
      <h2 className="mt-2 text-center text-2xl font-extrabold text-white md:text-3xl">No luches contra la ola. Obsérvala subir… y bajar.</h2>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <span className="mr-2 text-sm font-semibold text-white/70">¿Qué tan fuerte es ahora?</span>
        {Array.from({ length: 10 }).map((_, i) => (
          <button
            key={i}
            onClick={() => {
              play('tap');
              setIntensity(i + 1);
            }}
            className={cx(
              'h-9 w-9 rounded-full text-sm font-bold transition',
              intensity === i + 1 ? 'bg-white text-slate-900' : 'bg-white/10 text-white/80 hover:bg-white/20',
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="relative mt-4 w-full overflow-hidden rounded-3xl bg-white/5">
        <Wave startedAt={startedAt} total={SURF_TOTAL} reduced={data.settings.reducedMotion} />
        <div className="absolute left-5 top-4 font-mono text-2xl font-bold text-white/90">{fmt(SURF_TOTAL - elapsed)}</div>
      </div>

      <div key={msg} className="mt-6 min-h-[84px] max-w-2xl text-center text-xl font-semibold leading-relaxed text-white/90 animate-fade-up">
        {msg}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button className={cx(done ? 'btn-primary' : 'btn-soft !border-white/15 !bg-white/10 !text-white')} onClick={onDone}>
          {done ? 'La ola bajó. Continuar' : 'Ya bajó, continuar'} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

// ---------- Paso 3: HALT+ y acción sustituta ----------
function NeedCheck({
  halt,
  setHalt,
  action,
  setAction,
  after,
  setAfter,
  onVictory,
  onAnother,
  onFall,
}: {
  halt: HaltKey[];
  setHalt: (h: HaltKey[]) => void;
  action?: string;
  setAction: (a?: string) => void;
  after?: number;
  setAfter: (n: number) => void;
  onVictory: () => void;
  onAnother: () => void;
  onFall: () => void;
}) {
  const { data } = useStore();
  const planActions = data.plans
    .filter((p) => p.active && (p.halt.length === 0 || p.halt.some((h) => halt.includes(h))))
    .map((p) => p.thenText)
    .slice(0, 3);
  const suggestions = Array.from(
    new Set([...planActions, ...halt.flatMap((h) => HALT_BY_KEY[h].actions.slice(0, 2)), ...GENERAL_ACTIONS]),
  ).slice(0, 7);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center">
      <div className="label !text-white/60">Paso 3 · ¿Qué necesita de verdad tu cerebro?</div>
      <h2 className="mt-2 text-center text-2xl font-extrabold text-white md:text-3xl">Escanea rápido: HALT+</h2>
      <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
        {HALT.map((h) => {
          const on = halt.includes(h.key);
          return (
            <button
              key={h.key}
              onClick={() => {
                play('tap');
                setHalt(on ? halt.filter((x) => x !== h.key) : [...halt, h.key]);
              }}
              className={cx(
                'rounded-2xl border px-4 py-3 text-left transition',
                on ? 'border-moss bg-moss/25 text-white' : 'border-white/10 bg-white/5 text-white/80 hover:bg-white/10',
              )}
            >
              <div className="font-extrabold">{h.label}</div>
              <div className="text-xs opacity-75">{h.need}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 w-full">
        <div className="mb-2 text-sm font-semibold text-white/70">Elige una acción para los próximos 10 minutos:</div>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => {
                play('tap');
                setAction(action === s ? undefined : s);
              }}
              className={cx(
                'rounded-full border px-4 py-2 text-sm font-semibold transition',
                action === s ? 'border-earth bg-earth/30 text-white' : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-white/70">Intensidad ahora (opcional):</span>
        {Array.from({ length: 10 }).map((_, i) => (
          <button
            key={i}
            onClick={() => {
              play('tap');
              setAfter(i + 1);
            }}
            className={cx('h-8 w-8 rounded-full text-xs font-bold', after === i + 1 ? 'bg-white text-slate-900' : 'bg-white/10 text-white/80 hover:bg-white/20')}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <button onClick={onVictory} className="btn-primary mt-8 !px-8 !py-4 text-lg">
        <Flower2 size={22} /> Surfeé la ola (+1 flor en el bosque)
      </button>
      <div className="mt-4 flex gap-3">
        <button className="btn-ghost !text-white/70 hover:!bg-white/10 hover:!text-white" onClick={onAnother}>
          <RotateCcw size={16} /> Necesito otra ola
        </button>
        <button className="btn-ghost !text-white/60 hover:!bg-white/10 hover:!text-white" onClick={onFall}>
          <CloudRain size={16} /> Tuve una caída
        </button>
      </div>
    </div>
  );
}

// ---------- Contenedor ----------
export function SOS() {
  const { data, update, closeSOS, go, openRelapse } = useStore();
  const reward = useReward();
  const [step, setStep] = useState(0);
  const [wave, setWave] = useState(1);
  const [halt, setHalt] = useState<HaltKey[]>([]);
  const [action, setAction] = useState<string | undefined>();
  const [before, setBefore] = useState<number | undefined>();
  const [after, setAfter] = useState<number | undefined>();
  const urgeId = useRef(uid('u'));
  const startedAt = useRef(new Date().toISOString());

  const messages = useMemo(() => {
    const personal: string[] = [
      ...data.compass.whys.map((w) => `Recuerda tu porqué: ${w}`),
      ...(data.compass.values.length ? [`Elegiste vivir con ${data.compass.values.slice(0, 3).join(', ').toLowerCase()}. Esta ola no decide por ti.`] : []),
      ...(data.compass.letter.trim() ? [`Tu carta para este momento: «${data.compass.letter.trim().slice(0, 180)}${data.compass.letter.trim().length > 180 ? '…' : ''}»`] : []),
      ...data.thoughts.slice(0, 3).map((t) => `Si aparece «${t.text}», recuerda: es solo un pensamiento, no una orden.`),
    ];
    const out: string[] = [];
    const n = Math.max(DEFUSION_PHRASES.length, personal.length * 2);
    for (let i = 0; i < n; i++) {
      out.push(DEFUSION_PHRASES[i % DEFUSION_PHRASES.length]);
      if (personal.length && i % 2 === 1) out.push(personal[Math.floor(i / 2) % personal.length]);
    }
    return out;
  }, [data.compass, data.thoughts]);

  const record = (outcome: 'surfeado' | 'caida' | 'incompleto') => {
    update((d) => {
      d.urges.push({
        id: urgeId.current,
        at: startedAt.current,
        halt,
        intensityBefore: before,
        intensityAfter: after,
        action,
        outcome,
        waves: wave,
      });
      if (outcome === 'surfeado' && action) {
        const plan = d.plans.find((p) => p.thenText === action);
        if (plan) plan.usedCount++;
      }
    });
  };

  const close = () => {
    if (step >= 1) record('incompleto');
    closeSOS();
  };

  const victory = () => {
    record('surfeado');
    const n = data.urges.filter((u) => u.outcome === 'surfeado').length + 1;
    closeSOS();
    go('bosque');
    reward({
      title: 'Surfeaste la ola. Una flor nueva brotó.',
      subtitle: n === 1 ? 'Tu primera ola surfeada. Así se reentrena el cerebro.' : `Ya son ${n} olas surfeadas.`,
      icon: 'flower',
      sound: 'surf',
      particles: 'petals',
    });
  };

  const fall = () => {
    record('caida');
    closeSOS();
    openRelapse();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto animate-fade-in"
      style={{ background: 'radial-gradient(ellipse at 50% 20%, #1d3a3a 0%, #0c1a1f 55%, #070f13 100%)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Modo SOS"
    >
      <div className="safe-top flex items-center justify-between px-4 py-4 md:px-8 md:py-5">
        <div className="flex items-center gap-3 text-white/80">
          {step === 0 ? <Wind size={20} /> : step === 1 ? <Waves size={20} /> : <Compass size={20} />}
          <span className="font-bold">Modo SOS</span>
          <StepDots total={3} current={step} />
        </div>
        <button className="btn-ghost !text-white/60 hover:!bg-white/10 hover:!text-white" onClick={close} aria-label="Salir del modo SOS">
          <X size={20} /> Salir
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-10 md:px-8">
        {step === 0 && <Breathing onDone={() => setStep(1)} />}
        {step === 1 && (
          <Surf
            wave={wave}
            messages={messages}
            intensity={before}
            setIntensity={setBefore}
            onDone={() => setStep(2)}
          />
        )}
        {step === 2 && (
          <NeedCheck
            halt={halt}
            setHalt={setHalt}
            action={action}
            setAction={setAction}
            after={after}
            setAfter={setAfter}
            onVictory={victory}
            onAnother={() => {
              setWave((w) => w + 1);
              setStep(1);
            }}
            onFall={fall}
          />
        )}
      </div>
    </div>
  );
}
