/**
 * Metas nutricionales aproximadas para bajar grasa conservando músculo.
 * - Metabolismo basal con Katch-McArdle (usa la masa magra, más preciso con % de grasa conocido).
 * - Déficit moderado del 20 % (≈0,4–0,5 kg/semana): sostenible y sin perder músculo.
 * - Proteína 2 g/kg de masa magra (rango alto recomendado en déficit, útil en dieta vegana).
 * Son estimaciones orientativas: no reemplazan a un nutricionista.
 */
import type { NutritionProfile } from '../types';
import { RECIPE_LIBRARY, type LibraryRecipe } from '../content/recipes';
import { hash } from './forest';

export const ACTIVITY: Record<NutritionProfile['activity'], { label: string; factor: number }> = {
  sedentaria: { label: 'Sedentaria (poco movimiento)', factor: 1.2 },
  ligera: { label: 'Ligera (caminar, 1–3 entrenos/semana)', factor: 1.375 },
  moderada: { label: 'Moderada (3–5 entrenos/semana)', factor: 1.55 },
  alta: { label: 'Alta (6–7 entrenos/semana)', factor: 1.725 },
};

/** Edad exacta a partir de la fecha de nacimiento (se actualiza sola cada cumpleaños). */
export function ageOn(birthDate: string, today: Date = new Date()): number {
  const [y, m, d] = birthDate.split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--;
  return age;
}

export interface Targets {
  age: number;
  bmi: number;
  leanKg: number;
  fatKg: number;
  bmr: number;
  tdee: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: [number, number];
  /** Composición meta: masa magra necesaria para llegar al % de grasa deseado */
  targetLeanKg: number;
  weeksEstimate: [number, number];
}

const round = (n: number, step: number) => Math.round(n / step) * step;

export function computeTargets(p: NutritionProfile, today: Date = new Date()): Targets {
  const age = ageOn(p.birthDate, today);
  const leanKg = p.weightKg * (1 - p.bodyFat / 100);
  const bmr = 370 + 21.6 * leanKg;
  const tdee = bmr * ACTIVITY[p.activity].factor;
  const kcal = Math.max(p.sex === 'mujer' ? 1300 : 1500, round(tdee * 0.8, 50));
  const protein = round(leanKg * 2, 5);
  const fat = round((kcal * 0.28) / 9, 5);
  const carbs = round((kcal - protein * 4 - fat * 9) / 4, 5);
  const toLose = Math.max(0, p.weightKg - p.targetWeightKg);
  return {
    age,
    bmi: p.weightKg / (p.heightCm / 100) ** 2,
    leanKg,
    fatKg: p.weightKg - leanKg,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    kcal,
    protein,
    fat,
    carbs,
    fiber: p.sex === 'mujer' ? [25, 32] : [30, 38],
    targetLeanKg: p.targetWeightKg * (1 - p.targetBodyFat / 100),
    weeksEstimate: [Math.ceil(toLose / 0.55), Math.ceil(toLose / 0.4)],
  };
}

export interface DayPlan {
  desayuno: LibraryRecipe;
  almuerzo: LibraryRecipe;
  cena: LibraryRecipe;
  snack: LibraryRecipe;
  kcal: number;
  protein: number;
}

/** Sugerencia de un día completo que se acerca a las metas (cambia cada día). */
export function suggestDay(t: Targets, dateKey: string): DayPlan | null {
  const by = (c: string) => RECIPE_LIBRARY.filter((r) => r.cat === c);
  const D = by('desayuno');
  const A = by('almuerzo');
  const S = by('snack');
  const ok: DayPlan[] = [];
  for (const d of D)
    for (const a of A)
      for (const c of A) {
        if (c.id === a.id || c.kcal > 560) continue;
        for (const s of S) {
          const kcal = d.kcal + a.kcal + c.kcal + s.kcal;
          const protein = d.protein + a.protein + c.protein + s.protein;
          if (Math.abs(kcal - t.kcal) <= 90 && protein >= t.protein - 15) ok.push({ desayuno: d, almuerzo: a, cena: c, snack: s, kcal, protein });
        }
      }
  if (!ok.length) return null;
  const seed = dateKey.split('-').reduce((a, b) => a * 31 + Number(b), 7);
  return ok[Math.floor(hash(seed) * ok.length)];
}

export const VEGAN_ESSENTIALS: { name: string; how: string }[] = [
  { name: 'Vitamina B12', how: 'Imprescindible en dieta vegana: suplemento (p. ej. 1.000 µg 2–3 veces por semana o según tu médico).' },
  { name: 'Vitamina D', how: 'Sol de la mañana 15–20 min; pide un examen y suplementa si está baja.' },
  { name: 'Omega-3', how: '1 cda diaria de linaza molida o chía; considera DHA de algas.' },
  { name: 'Hierro', how: 'Legumbres a diario + algo con vitamina C (limón, guayaba, pimentón) en la misma comida.' },
  { name: 'Calcio', how: 'Tofu, bebida vegetal fortificada, verduras de hoja verde, ajonjolí.' },
  { name: 'Zinc', how: 'Legumbres, avena, semillas y maní.' },
  { name: 'Yodo', how: 'Usa sal yodada (la sal común en Colombia lo es).' },
];
