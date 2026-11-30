import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Brain, Check, Compass, Plus, Radar, ShieldCheck, Sparkles, Trash2, Waypoints, Wind } from 'lucide-react';
import { Breathing } from '../components/Breathing';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { Chip, SectionTitle, Tabs, Toggle, cx } from '../components/ui';
import { HALT, HALT_BY_KEY } from '../content/halt';
import {
  CRAVING_OPTIONS,
  DEVICE_OPTIONS,
  FRICTION_CATEGORY_LABEL,
  IF_OPTIONS,
  PLACE_OPTIONS,
  THEN_SUGGESTIONS,
} from '../content/habits';
import { defuse, TRAP_THOUGHTS, VALUE_OPTIONS } from '../content/act';
import { uid } from '../lib/data';
import { formatDateTime } from '../lib/dates';
import type { FrictionItem, HaltKey, TriggerLog } from '../types';

type LabTab = 'planes' | 'disparadores' | 'friccion' | 'valores' | 'pensamientos' | 'respiracion';

// ---------------- Respiración (práctica en calma) ----------------
function BreathPractice() {
  const reward = useReward();
  const [key, setKey] = useState(0);
  return (
    <div className="card flex flex-col items-center p-5 md:p-8" style={{ background: 'radial-gradient(ellipse at 50% 20%, #1d3a3a 0%, #0c1a1f 70%)' }}>
      <Breathing
        key={key}
        dark
        onDone={() => {
          reward({ title: 'Práctica completada', subtitle: 'Entrenar en calma hace que funcione mejor en crisis.', icon: 'leaf', sound: 'commit', particles: 'leaves' });
          setKey((k) => k + 1);
        }}
        heading={
          <>
            <div className="label !text-white/60">Práctica en calma</div>
            <h2 className="mt-1 text-center text-2xl font-extrabold text-white">Encuentra tu ritmo</h2>
            <p className="mt-1 text-center text-sm text-white/70">El ritmo que elijas aquí será el del modo SOS.</p>
          </>
        }
      />
    </div>
  );
}

// ---------------- Planes Si–Entonces ----------------
function Plans() {
  const { data, update } = useStore();
  const reward = useReward();
  const [when, setWhen] = useState<string[]>([]);
  const [halt, setHalt] = useState<HaltKey[]>([]);
  const [ifText, setIfText] = useState('');
  const [thenText, setThenText] = useState('');

  const toggle = (v: string) => setWhen(when.includes(v) ? when.filter((x) => x !== v) : [...when, v]);
  const sentenceIf = [...when, ...halt.map((h) => `siento ${HALT_BY_KEY[h].label.toLowerCase()}`), ifText.trim()].filter(Boolean);
  const canSave = sentenceIf.length > 0 && thenText.trim().length > 0;

  const save = () => {
    update((d) => {
      d.plans.unshift({
        id: uid('p'),
        when,
        ifText: ifText.trim(),
        thenText: thenText.trim(),
        halt,
        active: true,
        createdAt: new Date().toISOString(),
        usedCount: 0,
      });
    });
    setWhen([]);
    setHalt([]);
    setIfText('');
    setThenText('');
    reward({ title: 'Plan Si–Entonces creado', subtitle: '+5 de fortaleza para tu bosque. Aparecerá en el modo SOS.', icon: 'leaf', sound: 'commit', particles: 'leaves' });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="card p-6">
        <div className="label">Constructor</div>
        <h2 className="mt-1 text-xl font-extrabold">Si ocurre esto…</h2>
        <div className="mt-4 space-y-3">
          {(Object.keys(IF_OPTIONS) as (keyof typeof IF_OPTIONS)[]).map((k) => (
            <div key={k} className="flex flex-wrap gap-2">
              {IF_OPTIONS[k].map((v) => (
                <Chip key={v} on={when.includes(v)} onClick={() => toggle(v)}>
                  {v}
                </Chip>
              ))}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {HALT.map((h) => (
              <Chip key={h.key} on={halt.includes(h.key)} onClick={() => setHalt(halt.includes(h.key) ? halt.filter((x) => x !== h.key) : [...halt, h.key])}>
                Siento {h.label.toLowerCase()}
              </Chip>
            ))}
          </div>
          <input className="field" placeholder="Otra condición (opcional)…" value={ifText} onChange={(e) => setIfText(e.target.value)} maxLength={120} />
        </div>
        <h2 className="mt-6 text-xl font-extrabold">…entonces haré esto:</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {THEN_SUGGESTIONS.map((t) => (
            <Chip key={t} on={thenText === t} onClick={() => setThenText(thenText === t ? '' : t)}>
              {t}
            </Chip>
          ))}
        </div>
        <input className="field mt-3" placeholder="Mi acción concreta…" value={thenText} onChange={(e) => setThenText(e.target.value)} maxLength={160} />

        <div className="mt-6 rounded-2xl border border-dashed border-moss/50 bg-moss/5 p-4">
          <div className="label !text-moss">Vista previa</div>
          <p className="mt-1 text-lg font-semibold leading-snug">
            <span className="text-moss">Si</span> {sentenceIf.length ? sentenceIf.join(', ').toLowerCase() : '…'}{' '}
            <span className="text-earth">→ Entonces</span> {thenText.trim() ? thenText.trim().toLowerCase() : '…'}
          </p>
        </div>
        <button className="btn-primary mt-5" disabled={!canSave} onClick={save}>
          <Plus size={18} /> Guardar plan
        </button>
      </div>

      <div className="space-y-3">
        <div className="label">Mis planes ({data.plans.length})</div>
        {data.plans.length === 0 && (
          <div className="card p-6 text-sm text-muted">
            Las intenciones de implementación ("si X, entonces Y") duplican la probabilidad de actuar como quieres en el momento difícil.
            Empieza por tu hora de mayor riesgo.
          </div>
        )}
        {data.plans.map((p) => (
          <div key={p.id} className={cx('card p-4 transition', !p.active && 'opacity-55')}>
            <p className="font-semibold leading-snug">
              <span className="text-moss">Si</span>{' '}
              {[...p.when, ...p.halt.map((h) => `siento ${HALT_BY_KEY[h].label.toLowerCase()}`), p.ifText].filter(Boolean).join(', ').toLowerCase()}{' '}
              <span className="text-earth">→</span> {p.thenText.toLowerCase()}
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-faint">
              <span>{p.usedCount > 0 ? `Usado ${p.usedCount} ${p.usedCount === 1 ? 'vez' : 'veces'} en SOS` : 'Aún sin usar'}</span>
              <div className="flex items-center gap-2">
                <Toggle on={p.active} label="Plan activo" onChange={(v) => update((d) => { const x = d.plans.find((y) => y.id === p.id); if (x) x.active = v; })} />
                <button className="btn-ghost !p-2" aria-label="Eliminar plan" onClick={() => update((d) => { d.plans = d.plans.filter((y) => y.id !== p.id); })}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- Registro de disparadores ----------------
function Triggers() {
  const { data, update } = useStore();
  const reward = useReward();
  const [place, setPlace] = useState('');
  const [device, setDevice] = useState('');
  const [halt, setHalt] = useState<HaltKey[]>([]);
  const [craving, setCraving] = useState('');
  const [response, setResponse] = useState<TriggerLog['response'] | ''>('');
  const [note, setNote] = useState('');

  const save = () => {
    update((d) => {
      d.triggers.unshift({
        id: uid('t'),
        at: new Date().toISOString(),
        place,
        device,
        halt,
        craving,
        response: response || 'otro',
        note: note.trim(),
        source: 'laboratorio',
      });
    });
    setPlace('');
    setDevice('');
    setHalt([]);
    setCraving('');
    setResponse('');
    setNote('');
    reward({ title: 'Disparador registrado', subtitle: 'Cada dato hace más claro tu mapa.', icon: 'sparkle', sound: 'tap', particles: 'none' });
  };

  const RESPONSES: { key: TriggerLog['response']; label: string }[] = [
    { key: 'surfee', label: 'Lo surfeé' },
    { key: 'distraje', label: 'Me distraje' },
    { key: 'cedi', label: 'Cedí' },
    { key: 'otro', label: 'Otro' },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="card p-6">
        <div className="label">Señal → Antojo → Respuesta → Recompensa</div>
        <h2 className="mt-1 text-xl font-extrabold">Registro rápido de un disparador</h2>
        <p className="mt-1 text-sm text-muted">La hora se guarda sola. Todo es opcional: toca lo que aplique.</p>
        <div className="mt-5 space-y-4">
          <div>
            <div className="label mb-2">Señal · Lugar</div>
            <div className="flex flex-wrap gap-2">
              {PLACE_OPTIONS.map((p) => (
                <Chip key={p} on={place === p} onClick={() => setPlace(place === p ? '' : p)}>
                  {p}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-2">Señal · Dispositivo</div>
            <div className="flex flex-wrap gap-2">
              {DEVICE_OPTIONS.map((p) => (
                <Chip key={p} on={device === p} onClick={() => setDevice(device === p ? '' : p)}>
                  {p}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-2">Emoción previa (HALT+)</div>
            <div className="flex flex-wrap gap-2">
              {HALT.map((h) => (
                <Chip key={h.key} on={halt.includes(h.key)} onClick={() => setHalt(halt.includes(h.key) ? halt.filter((x) => x !== h.key) : [...halt, h.key])}>
                  {h.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-2">Antojo · ¿Qué buscaba realmente?</div>
            <div className="flex flex-wrap gap-2">
              {CRAVING_OPTIONS.map((p) => (
                <Chip key={p} on={craving === p} onClick={() => setCraving(craving === p ? '' : p)}>
                  {p}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-2">Respuesta</div>
            <div className="flex flex-wrap gap-2">
              {RESPONSES.map((r) => (
                <Chip key={r.key} on={response === r.key} onClick={() => setResponse(response === r.key ? '' : r.key)}>
                  {r.label}
                </Chip>
              ))}
            </div>
          </div>
          <input className="field" placeholder="Nota breve (opcional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={240} />
        </div>
        <button className="btn-primary mt-5" disabled={!place && !device && !halt.length && !craving && !response && !note.trim()} onClick={save}>
          <Plus size={18} /> Registrar
        </button>
      </div>
      <div className="space-y-3">
        <div className="label">Últimos registros</div>
        {data.triggers.length === 0 && <div className="card p-6 text-sm text-muted">Aquí verás tus disparadores. Con unos pocos registros, Estadísticas te mostrará patrones.</div>}
        {[...data.triggers]
          .sort((a, b) => (a.at < b.at ? 1 : -1))
          .slice(0, 8)
          .map((t) => (
            <div key={t.id} className="card p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold">{formatDateTime(t.at)}</span>
                <span className="text-xs text-faint">{t.source === 'noche' ? 'Cierre nocturno' : t.source === 'caida' ? 'Protocolo de caída' : 'Laboratorio'}</span>
              </div>
              <div className="mt-1 text-muted">
                {[t.place, t.device, ...t.halt.map((h) => HALT_BY_KEY[h].label), t.craving].filter(Boolean).join(' · ') || 'Sin detalles'}
              </div>
              {t.note && <div className="mt-1 text-faint">{t.note}</div>}
            </div>
          ))}
      </div>
    </div>
  );
}

// ---------------- Fricción ambiental ----------------
function Friction() {
  const { data, update, progress } = useStore();
  const reward = useReward();
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<FrictionItem['category']>('digital');
  const groups = (Object.keys(FRICTION_CATEGORY_LABEL) as FrictionItem['category'][]).map((c) => ({
    c,
    items: data.friction.filter((f) => f.category === c),
  }));
  const done = data.friction.filter((f) => f.done).length;

  const toggle = (id: string) => {
    const item = data.friction.find((f) => f.id === id);
    update((d) => {
      const f = d.friction.find((x) => x.id === id);
      if (f) {
        f.done = !f.done;
        f.doneAt = f.done ? new Date().toISOString() : undefined;
      }
    });
    if (item && !item.done) {
      reward({ title: 'Barrera activada: +10 de fortaleza', subtitle: 'Una piedra guardiana se suma a tu bosque.', icon: 'sparkle', sound: 'commit', particles: 'sparkles' });
    }
  };

  const add = () => {
    if (!label.trim()) return;
    update((d) => {
      d.friction.push({ id: uid('fr'), label: label.trim(), category, done: false, custom: true });
    });
    setLabel('');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        {groups.map(({ c, items }) =>
          items.length ? (
            <div key={c} className="card p-5">
              <div className="label mb-3">{FRICTION_CATEGORY_LABEL[c]}</div>
              <div className="space-y-2">
                {items.map((f) => (
                  <div key={f.id} className="group flex items-center gap-3">
                    <button
                      onClick={() => toggle(f.id)}
                      className={cx(
                        'flex flex-1 items-center gap-3 rounded-xl border px-4 py-3 text-left transition',
                        f.done ? 'border-moss/50 bg-moss/10' : 'border-line bg-surface2/40 hover:border-moss/40',
                      )}
                    >
                      <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-md border', f.done ? 'border-moss bg-moss text-bg' : 'border-line')}>
                        {f.done && <Check size={16} strokeWidth={3} />}
                      </span>
                      <span className={cx('font-semibold', f.done ? 'text-ink' : 'text-muted')}>{f.label}</span>
                    </button>
                    {f.custom && (
                      <button className="btn-ghost !p-2 opacity-0 group-hover:opacity-100" aria-label="Eliminar" onClick={() => update((d) => { d.friction = d.friction.filter((x) => x.id !== f.id); })}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null,
        )}
      </div>
      <div className="space-y-4">
        <div className="card p-5 text-center">
          <ShieldCheck className="mx-auto text-moss" size={32} />
          <div className="mt-2 text-4xl font-extrabold text-moss">{progress.fortaleza}</div>
          <div className="label mt-1">Fortaleza del bosque</div>
          <p className="mt-3 text-sm text-muted">
            {done} de {data.friction.length} barreras activas. Cada una añade una piedra guardiana a tu bosque.
          </p>
        </div>
        <div className="card p-5">
          <div className="label mb-2">Añadir barrera propia</div>
          <input className="field" placeholder="Ej.: Wifi apagado de 23 a 7 h" value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} maxLength={140} />
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(FRICTION_CATEGORY_LABEL) as FrictionItem['category'][]).map((c) => (
              <Chip key={c} on={category === c} onClick={() => setCategory(c)}>
                {FRICTION_CATEGORY_LABEL[c]}
              </Chip>
            ))}
          </div>
          <button className="btn-soft mt-4 w-full" disabled={!label.trim()} onClick={add}>
            <Plus size={18} /> Añadir
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Brújula de valores ----------------
function Values() {
  const { data, update } = useStore();
  const reward = useReward();
  const [why, setWhy] = useState('');
  const [letter, setLetter] = useState(data.compass.letter);
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (letter !== data.compass.letter) update((d) => void (d.compass.letter = letter));
    }, 500);
    return () => window.clearTimeout(id);
  }, [letter, data.compass.letter, update]);

  const toggleValue = (v: string) =>
    update((d) => {
      d.compass.values = d.compass.values.includes(v) ? d.compass.values.filter((x) => x !== v) : [...d.compass.values, v].slice(-5);
    });

  const addWhy = () => {
    if (!why.trim()) return;
    update((d) => void d.compass.whys.push(why.trim()));
    setWhy('');
    reward({ title: 'Tu porqué quedó guardado', subtitle: 'Te lo recordaremos justo cuando más lo necesites.', icon: 'sparkle', sound: 'commit', particles: 'sparkles' });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-6">
        <div className="label">Mi Norte</div>
        <h2 className="mt-1 text-xl font-extrabold">¿Qué valores quieres que guíen tu vida?</h2>
        <p className="mt-1 text-sm text-muted">Elige hasta 5. No son metas: son direcciones.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {VALUE_OPTIONS.map((v) => (
            <Chip key={v} on={data.compass.values.includes(v)} onClick={() => toggleValue(v)}>
              {v}
            </Chip>
          ))}
        </div>
        <h2 className="mt-8 text-xl font-extrabold">Carta a mí mismo en crisis</h2>
        <p className="mt-1 text-sm text-muted">Escríbela hoy, con calma. Aparecerá durante la ola del modo SOS.</p>
        <textarea
          className="field mt-3 min-h-[140px] resize-y"
          placeholder="Querido yo: sé que ahora sientes ganas fuertes. Recuerda que…"
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          maxLength={1200}
        />
      </div>
      <div className="card p-6">
        <div className="label">Mi porqué</div>
        <h2 className="mt-1 text-xl font-extrabold">¿Por qué quieres dejar este hábito?</h2>
        <p className="mt-1 text-sm text-muted">Razones profundas, en una línea. Ej.: "Quiero mirar a los ojos a mi pareja sin secretos".</p>
        <div className="mt-4 flex gap-2">
          <input className="field" placeholder="Escribe una razón…" value={why} onChange={(e) => setWhy(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addWhy()} maxLength={180} />
          <button className="btn-primary !px-4" disabled={!why.trim()} onClick={addWhy} aria-label="Añadir razón">
            <Plus size={20} />
          </button>
        </div>
        <div className="mt-5 space-y-2">
          {data.compass.whys.length === 0 && <div className="text-sm text-faint">Aún no hay razones escritas.</div>}
          {data.compass.whys.map((w, i) => (
            <div key={i} className="group flex items-start gap-3 rounded-xl border border-line bg-surface2/50 px-4 py-3">
              <Compass size={18} className="mt-0.5 shrink-0 text-earth" />
              <span className="flex-1 font-semibold">{w}</span>
              <button className="opacity-0 transition group-hover:opacity-100" aria-label="Eliminar razón" onClick={() => update((d) => void d.compass.whys.splice(i, 1))}>
                <Trash2 size={16} className="text-faint hover:text-ink" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------- Pensamientos trampa (defusión) ----------------
function Thoughts() {
  const { data, update } = useStore();
  const reward = useReward();
  const [text, setText] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const defused = useMemo(() => (active ? defuse(active) : null), [active]);
  const known = TRAP_THOUGHTS.find((t) => t.text === active);

  const thank = () => {
    if (!active) return;
    update((d) => {
      const t = d.thoughts.find((x) => x.text.toLowerCase() === active.toLowerCase());
      if (t) t.defusedCount++;
      else d.thoughts.push({ id: uid('th'), text: active, createdAt: new Date().toISOString(), defusedCount: 1 });
    });
    reward({ title: 'Gracias, mente', subtitle: 'Viste el pensamiento sin obedecerlo. Se guardó para el modo SOS.', icon: 'sparkle', sound: 'commit', particles: 'sparkles' });
    setActive(null);
    setText('');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="card p-6">
        <div className="label">Terapia de Aceptación y Compromiso</div>
        <h2 className="mt-1 text-xl font-extrabold">¿Qué te dice tu mente para darte permiso?</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {TRAP_THOUGHTS.map((t) => (
            <Chip key={t.text} on={active === t.text} onClick={() => setActive(t.text)}>
              «{t.text}»
            </Chip>
          ))}
          {data.thoughts
            .filter((t) => !TRAP_THOUGHTS.some((x) => x.text.toLowerCase() === t.text.toLowerCase()))
            .map((t) => (
              <Chip key={t.id} on={active === t.text} onClick={() => setActive(t.text)}>
                «{t.text}»
              </Chip>
            ))}
        </div>
        <div className="mt-4 flex gap-2">
          <input
            className="field"
            placeholder="Escribe tu propio pensamiento trampa…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && text.trim() && setActive(text.trim())}
            maxLength={160}
          />
          <button className="btn-soft !px-4" disabled={!text.trim()} onClick={() => setActive(text.trim())}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
      <div className="card flex flex-col p-6">
        {defused && active ? (
          <div key={active} className="flex flex-1 flex-col animate-fade-up">
            <div className="label">Defusión cognitiva</div>
            <p className="mt-3 text-2xl font-extrabold leading-snug text-muted line-through decoration-earth/60 decoration-2">«{active}»</p>
            <div className="mt-6 space-y-3">
              <div className="rounded-2xl border border-line bg-surface2/60 p-4">
                <div className="label mb-1">1 · Nómbralo</div>
                <p className="font-semibold">{defused.noticing}</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface2/60 p-4">
                <div className="label mb-1">2 · Agradece a tu mente</div>
                <p className="font-semibold">{defused.mind}</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface2/60 p-4">
                <div className="label mb-1">3 · Toma distancia</div>
                <p className="font-semibold">{known ? `Es ${known.story}. ${known.answer}` : defused.distance}</p>
              </div>
            </div>
            <button className="btn-primary mt-6 self-start" onClick={thank}>
              <Sparkles size={18} /> Gracias, mente
            </button>
          </div>
        ) : (
          <div className="m-auto max-w-sm text-center text-muted">
            <Brain className="mx-auto mb-3 text-faint" size={36} />
            Elige o escribe un pensamiento. Verás cómo tomar distancia de él sin pelear ni obedecer.
          </div>
        )}
      </div>
    </div>
  );
}

export function Lab() {
  const { sub } = useStore();
  const [tab, setTab] = useState<LabTab>((sub as LabTab) || 'planes');
  useEffect(() => {
    if (sub) setTab(sub as LabTab);
  }, [sub]);
  return (
    <div className="mx-auto max-w-[1180px]">
      <SectionTitle eyebrow="TCC · ACT · Ciencia de hábitos" title="Laboratorio de Hábitos">
        Diseña tu entorno y tus respuestas por adelantado, cuando estás en calma. Así el momento difícil te encuentra preparado.
      </SectionTitle>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'planes', label: 'Planes Si–Entonces', icon: <Waypoints size={16} /> },
          { key: 'disparadores', label: 'Disparadores', icon: <Radar size={16} /> },
          { key: 'friccion', label: 'Fricción ambiental', icon: <ShieldCheck size={16} /> },
          { key: 'valores', label: 'Brújula de valores', icon: <Compass size={16} /> },
          { key: 'pensamientos', label: 'Pensamientos trampa', icon: <Brain size={16} /> },
          { key: 'respiracion', label: 'Respiración', icon: <Wind size={16} /> },
        ]}
      />
      {tab === 'planes' && <Plans />}
      {tab === 'disparadores' && <Triggers />}
      {tab === 'friccion' && <Friction />}
      {tab === 'valores' && <Values />}
      {tab === 'pensamientos' && <Thoughts />}
      {tab === 'respiracion' && <BreathPractice />}
    </div>
  );
}
