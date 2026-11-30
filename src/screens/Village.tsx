import { useEffect, useMemo, useState } from 'react';
import { Check, ChefHat, Clock, Flame, Lock, Plus, Soup, Sparkles, Timer, Trash2, Utensils } from 'lucide-react';
import { useStore } from '../store';
import { Chip, Modal, ProgressBar, SectionTitle, cx } from '../components/ui';
import { VillageScene } from '../components/village/VillageScene';
import { buildVillage } from '../lib/village';
import { COOK_STARTERS, CRAVINGS, VILLAGE_STAGES } from '../content/food';
import { dayPhase, formatDateTime, seasonFor } from '../lib/dates';
import { uid } from '../lib/data';
import { play } from '../lib/sound';
import type { Recipe } from '../types';
import { useVillageActions } from './useVillage';

/** "Me da pereza cocinar": empezar con 2 minutos y un solo paso. */
function CookStarter({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useStore();
  const { logMeal } = useVillageActions();
  const recipes = useMemo(() => [...data.food.recipes].sort((a, b) => a.minutes - b.minutes), [data.food.recipes]);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState<number[]>([]);
  const starter = useMemo(() => COOK_STARTERS[Math.floor(Math.random() * COOK_STARTERS.length)], [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!startedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [startedAt]);
  useEffect(() => {
    if (!open) {
      setRecipe(null);
      setStartedAt(null);
      setDone([]);
    }
  }, [open]);

  const left = startedAt ? Math.max(0, 120 - Math.floor((now - startedAt) / 1000)) : 120;
  const finished = () => {
    logMeal(recipe?.name ?? 'Comida casera');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="cook-title">
      {!recipe ? (
        <div>
          <div className="label">Contra la pereza de cocinar</div>
          <h2 id="cook-title" className="mt-1 text-2xl font-extrabold">
            No tienes que cocinar. Solo empezar 2 minutos.
          </h2>
          <p className="mt-2 text-sm text-muted">Elige la receta que menos te cueste hoy:</p>
          <div className="mt-4 space-y-2">
            {recipes.map((r) => (
              <button key={r.id} className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface2/50 px-4 py-3 text-left hover:border-moss/50" onClick={() => setRecipe(r)}>
                <Soup size={18} className="shrink-0 text-moss" />
                <span className="flex-1 font-bold">{r.name}</span>
                <span className="text-sm text-faint">{r.minutes} min</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="label">{recipe.name} · {recipe.minutes} min</div>
          {!startedAt ? (
            <>
              <h2 id="cook-title" className="mt-1 text-2xl font-extrabold">
                Primer micro-paso:
              </h2>
              <p className="mt-3 rounded-2xl border border-earth/40 bg-earth/10 p-4 text-lg font-bold">{starter}</p>
              <p className="mt-3 text-sm text-muted">Pon el temporizador y haz solo eso. Si a los 2 minutos quieres parar, puedes parar.</p>
              <button
                className="btn-primary mt-5"
                onClick={() => {
                  play('commit');
                  setStartedAt(Date.now());
                }}
              >
                <Timer size={18} /> Empezar 2 minutos
              </button>
            </>
          ) : (
            <>
              <div className="mt-2 flex items-center gap-3">
                <Clock className="text-moss" />
                <span className="font-mono text-3xl font-extrabold">{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '¡Listo!'}</span>
              </div>
              <p className="mt-2 text-sm text-muted">{left > 0 ? starter : 'Ya empezaste, que es lo más difícil. ¿Seguimos con la receta?'}</p>
              <div className="mt-4 space-y-2">
                {recipe.steps.map((st, i) => (
                  <button
                    key={i}
                    className={cx('flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left', done.includes(i) ? 'border-moss/50 bg-moss/10' : 'border-line bg-surface2/50')}
                    onClick={() => {
                      play('tap');
                      setDone(done.includes(i) ? done.filter((x) => x !== i) : [...done, i]);
                    }}
                  >
                    <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-md border', done.includes(i) ? 'border-moss bg-moss text-bg' : 'border-line')}>
                      {done.includes(i) && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className="font-semibold">{st}</span>
                  </button>
                ))}
              </div>
              <button className="btn-primary mt-5" onClick={finished}>
                <Utensils size={18} /> Cociné en casa (+1 a tu aldea)
              </button>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

function MealModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useStore();
  const { logMeal } = useVillageActions();
  const [recipe, setRecipe] = useState('');
  const [note, setNote] = useState('');
  return (
    <Modal open={open} onClose={onClose} labelledBy="meal-title">
      <h2 id="meal-title" className="text-2xl font-extrabold">
        ¿Qué cocinaste?
      </h2>
      <p className="mt-1 text-sm text-muted">Cualquier cosa casera cuenta, aunque sea sencilla.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {data.food.recipes.map((r) => (
          <Chip key={r.id} on={recipe === r.name} onClick={() => setRecipe(recipe === r.name ? '' : r.name)}>
            {r.name}
          </Chip>
        ))}
      </div>
      <input className="field mt-4" placeholder="Otra cosa (opcional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
      <button
        className="btn-primary mt-5 w-full"
        onClick={() => {
          logMeal(recipe || note.trim() || 'Comida casera', recipe ? note.trim() : '');
          setRecipe('');
          setNote('');
          onClose();
        }}
      >
        <Utensils size={18} /> Guardar (+1 cultivo en el huerto)
      </button>
    </Modal>
  );
}

function RecipeEditor() {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(15);
  const [steps, setSteps] = useState('');
  return (
    <div className="card p-5">
      <div className="label mb-3">Mis recetas fáciles</div>
      <div className="space-y-2">
        {data.food.recipes.map((r) => (
          <div key={r.id} className="group flex items-start gap-3 rounded-xl border border-line bg-surface2/40 px-4 py-3">
            <Soup size={18} className="mt-0.5 shrink-0 text-moss" />
            <div className="flex-1">
              <div className="font-bold">
                {r.name} <span className="text-sm font-semibold text-faint">· {r.minutes} min</span>
              </div>
              <div className="text-sm text-muted">{r.steps.join(' → ')}</div>
            </div>
            <button className="opacity-0 transition group-hover:opacity-100" aria-label="Eliminar receta" onClick={() => update((d) => void (d.food.recipes = d.food.recipes.filter((x) => x.id !== r.id)))}>
              <Trash2 size={16} className="text-faint" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 space-y-2 rounded-xl bg-surface2/50 p-3">
        <div className="text-sm font-bold">Añadir receta</div>
        <div className="flex gap-2">
          <input className="field" placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <input className="field !w-24" type="number" min={1} max={120} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 15)} aria-label="Minutos" />
        </div>
        <textarea className="field min-h-[72px] resize-none" placeholder="Un paso por línea" value={steps} onChange={(e) => setSteps(e.target.value)} />
        <button
          className="btn-soft !py-2"
          disabled={!name.trim()}
          onClick={() => {
            update((d) =>
              void d.food.recipes.push({
                id: uid('rc'),
                name: name.trim(),
                minutes,
                steps: steps.split('\n').map((x) => x.trim()).filter(Boolean),
                custom: true,
              }),
            );
            setName('');
            setSteps('');
          }}
        >
          <Plus size={16} /> Guardar receta
        </button>
      </div>
    </div>
  );
}

function Barriers() {
  const { data, update } = useStore();
  const [label, setLabel] = useState('');
  return (
    <div className="card p-5">
      <div className="label mb-3">Barreras para los antojos</div>
      <div className="space-y-2">
        {data.food.barriers.map((b) => (
          <button
            key={b.id}
            onClick={() => {
              play('tap');
              update((d) => {
                const x = d.food.barriers.find((y) => y.id === b.id);
                if (x) x.done = !x.done;
              });
            }}
            className={cx('flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition', b.done ? 'border-moss/50 bg-moss/10' : 'border-line bg-surface2/40')}
          >
            <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-md border', b.done ? 'border-moss bg-moss text-bg' : 'border-line')}>
              {b.done && <Check size={14} strokeWidth={3} />}
            </span>
            <span className={cx('font-semibold', b.done ? 'text-ink' : 'text-muted')}>{b.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input className="field" placeholder="Añadir barrera propia" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} />
        <button
          className="btn-soft !px-4"
          disabled={!label.trim()}
          aria-label="Añadir barrera"
          onClick={() => {
            update((d) => void d.food.barriers.push({ id: uid('fb'), label: label.trim(), done: false, custom: true }));
            setLabel('');
          }}
        >
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

export function Village() {
  const { data, now, openSOS } = useStore();
  const [meal, setMeal] = useState(false);
  const [cook, setCook] = useState(false);
  const village = useMemo(() => buildVillage(data), [data]);
  const phase = dayPhase(now);
  const season = seasonFor(now, data.settings.hemisphere);
  const prevStage = [...VILLAGE_STAGES].reverse().find((s) => s.wins <= village.wins)?.wins ?? 0;
  const recent = [...data.food.cravings].filter((c) => c.outcome !== 'incompleto').sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 5);

  // Hora en que más llegan los antojos
  const hours = new Array(24).fill(0) as number[];
  data.food.cravings.forEach((c) => hours[new Date(c.at).getHours()]++);
  const peak = hours.indexOf(Math.max(...hours));

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <SectionTitle eyebrow="Antojos · cocinar en casa · 100 % vegano" title="Mi Aldea">
        Cada antojo que superas y cada vez que cocinas en casa hacen crecer una pequeña civilización. Aquí no hay rachas ni caídas: todo suma.
      </SectionTitle>

      <section className="card relative overflow-hidden !p-0">
        <VillageScene village={village} phase={phase} season={season} className="block h-[clamp(260px,44vh,480px)] w-full" />
        <div className="pointer-events-none absolute left-3 top-3 rounded-2xl bg-black/40 px-4 py-2.5 text-white backdrop-blur sm:left-4 sm:top-4">
          <div className="text-[11px] font-bold uppercase tracking-wide text-white/70">Victorias</div>
          <div className="text-3xl font-extrabold leading-none">{village.wins}</div>
        </div>
        {village.next && (
          <div className="pointer-events-none absolute right-3 top-3 w-[170px] rounded-2xl bg-black/40 px-3.5 py-2.5 text-white backdrop-blur sm:right-4 sm:top-4 sm:w-[240px]">
            <div className="text-[10px] font-bold uppercase tracking-wide text-white/70 sm:text-[11px]">Próximo: {village.next.name}</div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-[#f2994a]" style={{ width: `${Math.round(((village.wins - prevStage) / (village.next.wins - prevStage)) * 100)}%` }} />
            </div>
            <div className="mt-1 text-xs text-white/80">
              {village.next.wins - village.wins === 1 ? 'Falta 1 victoria' : `Faltan ${village.next.wins - village.wins} victorias`}
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <button
          onClick={() => openSOS('comida')}
          className="flex items-center gap-4 rounded-2xl px-5 py-4 text-left shadow-soft transition hover:brightness-110"
          style={{ background: '#e7955b', color: '#2a170b' }}
        >
          <Flame size={30} className="shrink-0" />
          <div>
            <div className="text-lg font-extrabold leading-tight">SOS: tengo un antojo</div>
            <div className="text-sm font-semibold opacity-80">¿Hambre o antojo? · 3 min</div>
          </div>
        </button>
        <button onClick={() => setMeal(true)} className="card flex items-center gap-4 px-5 py-4 text-left transition hover:border-moss/50">
          <Utensils size={28} className="shrink-0 text-moss" />
          <div>
            <div className="text-lg font-extrabold leading-tight">Cociné en casa</div>
            <div className="text-sm text-muted">+1 cultivo en tu huerto</div>
          </div>
        </button>
        <button onClick={() => setCook(true)} className="card flex items-center gap-4 px-5 py-4 text-left transition hover:border-moss/50">
          <ChefHat size={28} className="shrink-0 text-earth" />
          <div>
            <div className="text-lg font-extrabold leading-tight">Me da pereza cocinar</div>
            <div className="text-sm text-muted">Empieza solo 2 minutos</div>
          </div>
        </button>
      </section>

      <section className="grid gap-3 sm:grid-cols-4">
        {[
          ['Antojos superados', village.surfed],
          ['Hambre escuchada', village.listened],
          ['Comidas caseras', village.meals],
          ['Hora de más antojos', data.food.cravings.length ? `${String(peak).padStart(2, '0')}:00` : '—'],
        ].map(([label, value]) => (
          <div key={label as string} className="card px-5 py-4">
            <div className="label">{label}</div>
            <div className="text-2xl font-extrabold">{value}</div>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="label mb-3">Tu civilización</div>
          <div className="space-y-2">
            {VILLAGE_STAGES.map((s) => {
              const ok = village.wins >= s.wins;
              return (
                <div key={s.key} className={cx('flex items-center gap-3 rounded-xl px-3 py-2', ok ? 'bg-moss/10' : 'opacity-60')}>
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', ok ? 'bg-moss/25 text-moss' : 'bg-surface2 text-faint')}>
                    {ok ? <Sparkles size={15} /> : <Lock size={14} />}
                  </span>
                  <div className="flex-1">
                    <div className="font-bold">{s.name}</div>
                    <div className="text-xs text-muted">{ok ? s.message : `A las ${s.wins} victorias`}</div>
                  </div>
                </div>
              );
            })}
          </div>
          {village.next && <ProgressBar className="mt-4" tone="earth" value={(village.wins - prevStage) / (village.next.wins - prevStage)} />}
        </div>
        <div className="flex flex-col gap-5">
          <Barriers />
          {recent.length > 0 && (
            <div className="card p-5">
              <div className="label mb-3">Últimos antojos</div>
              <div className="space-y-2 text-sm">
                {recent.map((c) => (
                  <div key={c.id} className="flex justify-between gap-3 border-b border-line/40 pb-2">
                    <span className="text-muted">
                      {formatDateTime(c.at)} · {c.craving.map((k) => CRAVINGS.find((x) => x.key === k)?.label).join(', ') || 'Antojo'}
                    </span>
                    <span className="shrink-0 font-bold">
                      {c.outcome === 'surfeado' ? 'Superado' : c.outcome === 'escuche' ? 'Hambre real' : 'Registrado'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <RecipeEditor />

      <MealModal open={meal} onClose={() => setMeal(false)} />
      <CookStarter open={cook} onClose={() => setCook(false)} />
    </div>
  );
}
