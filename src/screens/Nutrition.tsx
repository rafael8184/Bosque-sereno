import { useMemo, useState } from 'react';
import { ChevronDown, Clock, Dumbbell, Flame, Leaf, Pencil, Pill, Plus, Soup, Trash2, Utensils } from 'lucide-react';
import { useStore } from '../store';
import { Modal, Tabs, cx } from '../components/ui';
import { CATEGORY_LABEL, RECIPE_LIBRARY, type LibraryRecipe, type RecipeCategory } from '../content/recipes';
import { ACTIVITY, computeTargets, suggestDay, VEGAN_ESSENTIALS } from '../lib/nutrition';
import { uid } from '../lib/data';
import type { NutritionProfile } from '../types';
import { useVillageActions } from './useVillage';

/** Todas las recetas disponibles: recetario + las tuyas. */
export function useAllRecipes() {
  const { data } = useStore();
  return useMemo(
    () => [
      ...RECIPE_LIBRARY.map((r) => ({ id: r.id, name: r.name, minutes: r.minutes, steps: r.steps, cat: r.cat as RecipeCategory | 'mia' })),
      ...data.food.recipes.map((r) => ({ id: r.id, name: r.name, minutes: r.minutes, steps: r.steps, cat: 'mia' as const })),
    ],
    [data.food.recipes],
  );
}

function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, update } = useStore();
  const [p, setP] = useState<NutritionProfile>(data.food.profile);
  const num = (k: keyof NutritionProfile, label: string, unit: string, step = 1) => (
    <label className="block">
      <span className="text-sm font-semibold text-muted">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <input
          type="number"
          step={step}
          className="field !py-2"
          value={p[k] as number}
          onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })}
        />
        <span className="text-sm text-faint">{unit}</span>
      </div>
    </label>
  );
  return (
    <Modal open={open} onClose={onClose} labelledBy="prof-title">
      <h2 id="prof-title" className="text-xl font-extrabold">
        Mis datos
      </h2>
      <p className="mt-1 text-sm text-muted">Actualiza tu peso y % de grasa cuando te midas (por ejemplo, cada 2 semanas).</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="col-span-2 block">
          <span className="text-sm font-semibold text-muted">Fecha de nacimiento (la edad se actualiza sola)</span>
          <input type="date" className="field mt-1 !py-2" value={p.birthDate} onChange={(e) => e.target.value && setP({ ...p, birthDate: e.target.value })} />
        </label>
        {num('heightCm', 'Estatura', 'cm')}
        {num('weightKg', 'Peso actual', 'kg', 0.1)}
        {num('bodyFat', '% de grasa actual', '%', 0.5)}
        {num('targetWeightKg', 'Peso meta', 'kg', 0.5)}
        {num('targetBodyFat', '% de grasa meta', '%', 0.5)}
        <label className="block">
          <span className="text-sm font-semibold text-muted">Sexo</span>
          <select className="field mt-1 !py-2" value={p.sex} onChange={(e) => setP({ ...p, sex: e.target.value as NutritionProfile['sex'] })}>
            <option value="hombre">Hombre</option>
            <option value="mujer">Mujer</option>
          </select>
        </label>
        <label className="col-span-2 block">
          <span className="text-sm font-semibold text-muted">Actividad física</span>
          <select className="field mt-1 !py-2" value={p.activity} onChange={(e) => setP({ ...p, activity: e.target.value as NutritionProfile['activity'] })}>
            {Object.entries(ACTIVITY).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        className="btn-primary mt-5 w-full"
        onClick={() => {
          update((d) => void (d.food.profile = { ...p, updatedAt: new Date().toISOString() }));
          onClose();
        }}
      >
        Guardar
      </button>
    </Modal>
  );
}

function RecipeCard({ r }: { r: LibraryRecipe }) {
  const [open, setOpen] = useState(false);
  const { logMeal } = useVillageActions();
  return (
    <div className={cx('rounded-xl border bg-surface2/40 transition', open ? 'border-moss/40' : 'border-line')}>
      <button className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Soup size={18} className="shrink-0 text-moss" />
        <span className="flex-1 font-bold leading-snug">{r.name}</span>
        <span className="hidden shrink-0 text-xs font-semibold text-faint sm:block">
          {r.minutes} min · {r.kcal} kcal · {r.protein} g prot.
        </span>
        <ChevronDown size={18} className={cx('shrink-0 text-faint transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-line/60 px-4 pb-4 pt-3 text-sm animate-fade-in">
          <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-surface px-2.5 py-1"><Clock size={12} className="mr-1 inline" />{r.minutes} min</span>
            <span className="rounded-full bg-surface px-2.5 py-1"><Flame size={12} className="mr-1 inline" />~{r.kcal} kcal</span>
            <span className="rounded-full bg-surface px-2.5 py-1"><Dumbbell size={12} className="mr-1 inline" />~{r.protein} g proteína</span>
            <span className="rounded-full bg-surface px-2.5 py-1"><Leaf size={12} className="mr-1 inline" />~{r.fiber} g fibra</span>
          </div>
          <div className="label mb-1">Ingredientes</div>
          <ul className="mb-3 list-disc space-y-0.5 pl-5 text-muted">
            {r.ingredients.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
          <div className="label mb-1">Pasos</div>
          <ol className="list-decimal space-y-0.5 pl-5 text-muted">
            {r.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {r.tip && <p className="mt-3 rounded-lg bg-earth/10 px-3 py-2 text-earth">{r.tip}</p>}
          <button className="btn-primary mt-4 !py-2" onClick={() => logMeal(r.name)}>
            <Utensils size={16} /> Cociné esto (+1 a tu aldea)
          </button>
        </div>
      )}
    </div>
  );
}

export function NutritionPlan() {
  const { data, progress } = useStore();
  const [edit, setEdit] = useState(false);
  const p = data.food.profile;
  const t = useMemo(() => computeTargets(p), [p]);
  const day = useMemo(() => suggestDay(t, progress.today), [t, progress.today]);
  return (
    <div className="card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="label">Mi plan de alimentación</div>
          <h2 className="mt-1 text-xl font-extrabold">
            {t.kcal.toLocaleString('es-CO')} kcal · {t.protein} g de proteína al día
          </h2>
          <p className="mt-1 text-sm text-muted">
            {p.sex === 'hombre' ? 'Hombre' : 'Mujer'} de {t.age} años · {p.heightCm} cm · {p.weightKg} kg · {p.bodyFat} % de grasa → meta {p.targetWeightKg} kg y{' '}
            {p.targetBodyFat} %
          </p>
        </div>
        <button className="btn-soft !py-2" onClick={() => setEdit(true)}>
          <Pencil size={16} /> Mis datos
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {[
          ['Calorías', `${t.kcal.toLocaleString('es-CO')} kcal`],
          ['Proteína', `${t.protein} g`],
          ['Grasas · Carbohidratos', `${t.fat} g · ${t.carbs} g`],
          ['Fibra', `${t.fiber[0]}–${t.fiber[1]} g`],
        ].map(([a, b]) => (
          <div key={a} className="rounded-xl bg-surface2/60 px-3 py-2.5">
            <div className="text-xs font-bold text-faint">{a}</div>
            <div className="font-extrabold">{b}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        Masa magra ≈ {t.leanKg.toFixed(1)} kg · gasto diario ≈ {t.tdee.toLocaleString('es-CO')} kcal · déficit del 20 % (≈0,4–0,5 kg por semana).{' '}
        {p.weightKg > p.targetWeightKg && `Meta de peso en unas ${t.weeksEstimate[0]}–${t.weeksEstimate[1]} semanas. `}
        {t.targetLeanKg > t.leanKg - 0.5 &&
          `Para llegar al ${p.targetBodyFat} % de grasa necesitas conservar o ganar algo de músculo: entrena fuerza 2–3 veces por semana.`}
      </p>

      {day && (
        <div className="mt-4 rounded-2xl border border-moss/30 bg-moss/5 p-4">
          <div className="label !text-moss">Sugerencia para hoy · {day.kcal} kcal · {day.protein} g de proteína</div>
          <div className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
            {(
              [
                ['Desayuno', day.desayuno],
                ['Almuerzo', day.almuerzo],
                ['Cena', day.cena],
                ['Snack', day.snack],
              ] as const
            ).map(([k, r]) => (
              <div key={k}>
                <span className="font-bold">{k}:</span> <span className="text-muted">{r.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <details className="mt-4 text-sm">
        <summary className="flex cursor-pointer items-center gap-2 font-bold">
          <Pill size={16} className="text-earth" /> Nutrientes clave en dieta vegana
        </summary>
        <ul className="mt-2 space-y-1.5">
          {VEGAN_ESSENTIALS.map((v) => (
            <li key={v.name}>
              <strong>{v.name}:</strong> <span className="text-muted">{v.how}</span>
            </li>
          ))}
        </ul>
      </details>
      <p className="mt-3 text-xs text-faint">
        Cálculos aproximados (fórmula de Katch-McArdle). Úsalos como guía y, si puedes, revísalos con un nutricionista, sobre todo los suplementos.
      </p>
      <ProfileModal key={String(edit)} open={edit} onClose={() => setEdit(false)} />
    </div>
  );
}

export function RecipeBook() {
  const { data, update } = useStore();
  const [tab, setTab] = useState<RecipeCategory | 'mia'>('desayuno');
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(15);
  const [steps, setSteps] = useState('');
  const { logMeal } = useVillageActions();
  const list = RECIPE_LIBRARY.filter((r) => r.cat === tab);
  return (
    <div className="card p-5 md:p-6">
      <div className="label mb-3">Recetario vegano · todo en 30 minutos o menos</div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'desayuno', label: `${CATEGORY_LABEL.desayuno} (10)` },
          { key: 'almuerzo', label: `${CATEGORY_LABEL.almuerzo} (20)` },
          { key: 'snack', label: `${CATEGORY_LABEL.snack} (15)` },
          { key: 'mia', label: `Mis recetas (${data.food.recipes.length})` },
        ]}
      />
      {tab !== 'mia' ? (
        <div className="space-y-2">
          {list.map((r) => (
            <RecipeCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <div>
          <div className="space-y-2">
            {data.food.recipes.length === 0 && <p className="text-sm text-muted">Aquí puedes guardar tus propias recetas fáciles.</p>}
            {data.food.recipes.map((r) => (
              <div key={r.id} className="group flex items-start gap-3 rounded-xl border border-line bg-surface2/40 px-4 py-3">
                <Soup size={18} className="mt-0.5 shrink-0 text-moss" />
                <div className="flex-1">
                  <div className="font-bold">
                    {r.name} <span className="text-sm font-semibold text-faint">· {r.minutes} min</span>
                  </div>
                  <div className="text-sm text-muted">{r.steps.join(' → ')}</div>
                  <button className="btn-ghost -ml-3 mt-1 !py-1 text-sm" onClick={() => logMeal(r.name)}>
                    <Utensils size={14} /> Cociné esto
                  </button>
                </div>
                <button aria-label="Eliminar receta" onClick={() => update((d) => void (d.food.recipes = d.food.recipes.filter((x) => x.id !== r.id)))}>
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
                  void d.food.recipes.push({ id: uid('rc'), name: name.trim(), minutes, steps: steps.split('\n').map((x) => x.trim()).filter(Boolean), custom: true }),
                );
                setName('');
                setSteps('');
              }}
            >
              <Plus size={16} /> Guardar receta
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
