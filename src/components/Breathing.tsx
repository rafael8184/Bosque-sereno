import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, AudioLines, Bell, HeartPulse, Minus, Pause, Play, Plus, Quote, SlidersHorizontal, Wind } from 'lucide-react';
import { breathSound, omSound, startHeartbeat } from '../lib/ambience';
import { BREATH_PHRASES } from '../content/breathPhrases';
import { useStore } from '../store';
import { BREATH_PATTERNS, PHASE_TEXT, phaseAt, stepsFor, targetScale, type BreathKind } from '../content/breathing';
import { breathCue, play } from '../lib/sound';
import type { BreathCustom } from '../types';
import { cx } from './ui';

function fmt(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Reloj con pausa: segundos transcurridos mientras no está pausado. */
function usePausableClock(resetKey: unknown) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const base = useRef(0);
  const startedAt = useRef(performance.now());
  useEffect(() => {
    base.current = 0;
    startedAt.current = performance.now();
    setElapsed(0);
    setPaused(false);
  }, [resetKey]);
  useEffect(() => {
    if (paused) return;
    startedAt.current = performance.now();
    const id = window.setInterval(() => setElapsed(base.current + (performance.now() - startedAt.current) / 1000), 100);
    return () => {
      base.current += (performance.now() - startedAt.current) / 1000;
      window.clearInterval(id);
    };
  }, [paused, resetKey]);
  return { elapsed, paused, setPaused };
}

const CUSTOM_FIELDS: { key: keyof BreathCustom; kind: BreathKind; label: string; min: number; max: number }[] = [
  { key: 'inhala', kind: 'inhala', label: 'Inhalar', min: 1, max: 10 },
  { key: 'inhala2', kind: 'inhala2', label: '2ª inhalación', min: 0, max: 3 },
  { key: 'reten', kind: 'reten', label: 'Retener (lleno)', min: 0, max: 15 },
  { key: 'exhala', kind: 'exhala', label: 'Exhalar', min: 2, max: 15 },
  { key: 'pausa', kind: 'pausa', label: 'Pausa (vacío)', min: 0, max: 10 },
];

export function Breathing({
  dark,
  onDone,
  doneLabel,
  heading,
}: {
  dark?: boolean;
  onDone?: () => void;
  doneLabel?: string;
  heading?: React.ReactNode;
}) {
  const { data, update } = useStore();
  const prefs = data.settings.breath;
  const steps = useMemo(() => stepsFor(prefs.pattern, prefs.custom), [prefs.pattern, prefs.custom]);
  const resetKey = `${prefs.pattern}|${steps.map((s) => s.secs).join(',')}|${prefs.minutes}`;
  const { elapsed, paused, setPaused } = usePausableClock(resetKey);
  const [showCustom, setShowCustom] = useState(prefs.pattern === 'personalizado');
  const total = prefs.minutes * 60;
  const finished = total > 0 && elapsed >= total;
  const ph = phaseAt(steps, elapsed);
  const scale = targetScale(steps, ph.index);
  const txt = PHASE_TEXT[ph.step.kind];

  const setPrefs = (fn: (b: typeof prefs) => void) => update((d) => fn(d.settings.breath));

  // Tono al empezar cada fase
  const lastPhase = useRef('');
  useEffect(() => {
    const id = `${ph.cycleNo}-${ph.index}`;
    if (paused || finished || lastPhase.current === id) return;
    lastPhase.current = id;
    if (prefs.cues) breathCue(ph.step.kind, ph.step.secs);
    if (prefs.sounds.respiracion) breathSound(ph.step.kind, ph.step.secs);
    if (prefs.sounds.om && ph.step.kind === 'exhala') omSound(ph.step.secs);
  }, [ph.cycleNo, ph.index, ph.step, paused, finished, prefs.cues, prefs.sounds.respiracion, prefs.sounds.om]);

  // Latidos de fondo mientras se respira
  useEffect(() => {
    if (!prefs.sounds.latidos || paused || finished) return;
    const h = startHeartbeat();
    return () => h?.stop();
  }, [prefs.sounds.latidos, paused, finished]);

  // Frases que cambian suavemente cada ~9 s
  const phraseOrder = useMemo(() => [...BREATH_PHRASES].sort(() => Math.random() - 0.5), []);
  const phrase = phraseOrder[Math.floor(elapsed / 9) % phraseOrder.length];

  const doneOnce = useRef(false);
  useEffect(() => {
    if (finished && !doneOnce.current) {
      doneOnce.current = true;
      play('commit');
      onDone?.();
    }
    if (!finished) doneOnce.current = false;
  }, [finished, onDone]);

  const ink = dark ? 'text-white' : 'text-ink';
  const muted = dark ? 'text-white/70' : 'text-muted';
  const chip = (on: boolean) =>
    cx(
      'shrink-0 rounded-2xl border px-3.5 py-2 text-left transition',
      on
        ? dark
          ? 'border-moss bg-moss/25 text-white'
          : 'border-moss bg-moss/15 text-ink shadow-glow'
        : dark
          ? 'border-white/12 bg-white/5 text-white/75 hover:bg-white/10'
          : 'border-line bg-surface2/60 text-muted hover:border-moss/50',
    );

  const current = BREATH_PATTERNS.find((p) => p.key === prefs.pattern)!;
  const ring = 2 * Math.PI * 160;
  const phaseProgress = 1 - ph.remaining / ph.step.secs;

  return (
    <div className="flex w-full max-w-2xl flex-col items-center">
      {heading}

      {/* Elegir ritmo */}
      <div className="mt-4 flex w-full gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Ritmo de respiración">
        {BREATH_PATTERNS.map((p) => (
          <button
            key={p.key}
            role="radio"
            aria-checked={prefs.pattern === p.key}
            className={chip(prefs.pattern === p.key)}
            onClick={() => {
              play('tap');
              setPrefs((b) => void (b.pattern = p.key));
              setShowCustom(p.key === 'personalizado');
            }}
          >
            <div className="whitespace-nowrap text-sm font-extrabold">{p.name}</div>
            <div className="whitespace-nowrap text-xs opacity-75">{p.key === 'personalizado' ? 'a tu medida' : p.rhythm}</div>
          </button>
        ))}
      </div>
      <p className={cx('mt-2 min-h-[2.5rem] text-center text-sm', muted)}>{current.desc}</p>

      {prefs.pattern === 'personalizado' && showCustom && (
        <div className={cx('mt-1 grid w-full gap-2 rounded-2xl p-3 sm:grid-cols-2', dark ? 'bg-white/5' : 'bg-surface2/60')}>
          {CUSTOM_FIELDS.map((f) => (
            <div key={f.key} className="flex items-center justify-between gap-3">
              <span className={cx('flex items-center gap-2 text-sm font-semibold', ink)}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PHASE_TEXT[f.kind].color }} />
                {f.label}
              </span>
              <span className="flex items-center gap-1">
                <button
                  className={cx('grid h-8 w-8 place-items-center rounded-full', dark ? 'bg-white/10 text-white' : 'bg-surface text-ink')}
                  aria-label={`Menos ${f.label}`}
                  onClick={() => setPrefs((b) => void (b.custom[f.key] = Math.max(f.min, b.custom[f.key] - 0.5)))}
                >
                  <Minus size={14} />
                </button>
                <span className={cx('w-12 text-center font-mono text-sm font-bold', ink)}>{prefs.custom[f.key]} s</span>
                <button
                  className={cx('grid h-8 w-8 place-items-center rounded-full', dark ? 'bg-white/10 text-white' : 'bg-surface text-ink')}
                  aria-label={`Más ${f.label}`}
                  onClick={() => setPrefs((b) => void (b.custom[f.key] = Math.min(f.max, b.custom[f.key] + 0.5)))}
                >
                  <Plus size={14} />
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Círculo guía */}
      <div className="relative my-6 grid h-[280px] w-[280px] place-items-center sm:h-[330px] sm:w-[330px]">
        <svg className="absolute inset-0" viewBox="0 0 360 360" aria-hidden>
          <circle cx="180" cy="180" r="160" stroke={dark ? 'rgb(255 255 255 / 0.1)' : 'rgb(var(--line))'} strokeWidth="6" fill="none" />
          <circle
            cx="180"
            cy="180"
            r="160"
            stroke={txt.color}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={ring}
            strokeDashoffset={ring * (1 - phaseProgress)}
            transform="rotate(-90 180 180)"
            style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.4s' }}
          />
        </svg>
        <div
          className="breath-circle absolute h-[216px] w-[216px] rounded-full sm:h-[256px] sm:w-[256px]"
          style={{
            transform: `scale(${paused ? scale : scale})`,
            transition: paused ? 'transform 0.4s ease' : `transform ${ph.step.secs}s ${ph.step.kind === 'exhala' ? 'cubic-bezier(.3,.1,.3,1)' : 'ease-in-out'}`,
            background: `radial-gradient(circle at 40% 35%, ${txt.color}e6, rgb(var(--moss-deep) / 0.6) 62%, rgb(var(--moss-deep) / 0.2))`,
            boxShadow: `0 0 80px ${txt.color}55`,
          }}
        />
        <div className="relative text-center" aria-live="polite">
          <div className="text-3xl font-extrabold text-white drop-shadow">{paused ? 'En pausa' : txt.title}</div>
          {!paused && <div className="mt-1 font-mono text-5xl font-extrabold text-white drop-shadow">{Math.ceil(ph.remaining)}</div>}
          <div className="mt-1 text-sm font-semibold text-white/80">{paused ? 'toca ▶ para seguir' : txt.sub}</div>
        </div>
      </div>

      {/* Barra del ciclo: qué viene después */}
      <div className="w-full max-w-md">
        <div className="relative flex h-3 w-full gap-[2px] overflow-hidden rounded-full">
          {steps.map((s, i) => (
            <div
              key={i}
              className="h-full transition-opacity"
              style={{ flex: s.secs, background: PHASE_TEXT[s.kind].color, opacity: i === ph.index ? 1 : 0.35 }}
            />
          ))}
          <div
            className="absolute top-0 h-full w-1 rounded-full bg-white shadow"
            style={{ left: `calc(${(ph.inCycle / ph.cycle) * 100}% - 2px)`, transition: 'left 0.1s linear' }}
          />
        </div>
        <div className={cx('mt-1.5 flex w-full gap-[2px] text-[11px] font-bold', muted)}>
          {steps.map((s, i) => (
            <div key={i} className={cx('truncate text-center', i === ph.index && ink)} style={{ flex: s.secs }}>
              {PHASE_TEXT[s.kind].title} {s.secs}
            </div>
          ))}
        </div>
      </div>

      {/* Frase del momento (debajo, sin tapar el círculo) */}
      {prefs.phrases && (
        <div className="mt-5 flex min-h-[4.5rem] w-full max-w-lg items-center justify-center">
          <p key={phrase.text} className={cx('text-center font-serif text-lg italic leading-relaxed animate-fade-up sm:text-xl', dark ? 'text-white/90' : 'text-ink/90')}>
            «{phrase.text}»
            <span className={cx('mt-1 block font-sans text-[10px] font-bold not-italic uppercase tracking-[0.2em]', dark ? 'text-white/35' : 'text-faint')}>
              {phrase.source}
            </span>
          </p>
        </div>
      )}

      {/* Duración y controles */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className={cx('text-sm font-semibold', muted)}>Duración:</span>
        {[1, 2, 3, 5, 0].map((m) => (
          <button
            key={m}
            className={cx(
              'rounded-full px-3 py-1.5 text-sm font-bold',
              prefs.minutes === m ? (dark ? 'bg-white text-slate-900' : 'bg-moss text-bg') : dark ? 'bg-white/10 text-white/80' : 'bg-surface2 text-muted',
            )}
            onClick={() => setPrefs((b) => void (b.minutes = m))}
          >
            {m === 0 ? '∞' : `${m} min`}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2" aria-label="Sonidos (se pueden mezclar)">
        <span className={cx('text-sm font-semibold', muted)}>Sonidos:</span>
        {(
          [
            ['respiracion', 'Respiración', Wind],
            ['latidos', 'Latidos', HeartPulse],
            ['om', 'Om', AudioLines],
            ['cues', 'Tonos', Bell],
            ['phrases', 'Frases', Quote],
          ] as const
        ).map(([k, label, Icon]) => {
          const on = k === 'cues' ? prefs.cues : k === 'phrases' ? prefs.phrases : prefs.sounds[k];
          return (
            <button
              key={k}
              aria-pressed={on}
              onClick={() =>
                setPrefs((b) => {
                  if (k === 'cues') b.cues = !b.cues;
                  else if (k === 'phrases') b.phrases = !b.phrases;
                  else b.sounds[k] = !b.sounds[k];
                })
              }
              className={cx(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition',
                on ? (dark ? 'bg-white text-slate-900' : 'bg-moss text-bg') : dark ? 'bg-white/10 text-white/70' : 'bg-surface2 text-muted',
              )}
            >
              <Icon size={14} /> {label}
            </button>
          );
        })}
      </div>
      <div className={cx('mt-4 flex flex-wrap items-center justify-center gap-3', muted)}>
        {total > 0 && <span className="font-mono text-lg">{fmt(total - elapsed)}</span>}
        <button
          className={cx('grid h-11 w-11 place-items-center rounded-full', dark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-surface2 text-ink')}
          onClick={() => setPaused(!paused)}
          aria-label={paused ? 'Reanudar' : 'Pausar'}
        >
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
        {prefs.pattern === 'personalizado' && (
          <button
            className={cx('grid h-11 w-11 place-items-center rounded-full', dark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-surface2 text-ink')}
            onClick={() => setShowCustom(!showCustom)}
            aria-label="Ajustar tiempos"
          >
            <SlidersHorizontal size={18} />
          </button>
        )}
        {onDone && doneLabel && (
          <button className={dark ? 'btn-ghost !text-white/75 hover:!bg-white/10 hover:!text-white' : 'btn-soft'} onClick={onDone}>
            {doneLabel} <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
