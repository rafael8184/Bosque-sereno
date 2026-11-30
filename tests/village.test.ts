import { describe, expect, it } from 'vitest';
import { createInitialData, normalizeData } from '../src/lib/data';
import { buildVillage } from '../src/lib/village';
import { mergeAppData } from '../src/lib/merge';
import { VILLAGE_STAGES } from '../src/content/food';
import { RECIPE_LIBRARY } from '../src/content/recipes';
import { ageOn, computeTargets, suggestDay } from '../src/lib/nutrition';
import { defaultProfile } from '../src/lib/data';

function withWins(surfed: number, meals: number, extra: Partial<{ cedi: number; listened: number }> = {}) {
  const d = createInitialData(new Date(2026, 10, 30, 12));
  for (let i = 0; i < surfed; i++) d.food.cravings.push({ id: `s${i}`, at: d.createdAt, craving: ['dulce'], hunger: 'antojo', halt: [], outcome: 'surfeado' });
  for (let i = 0; i < (extra.listened ?? 0); i++) d.food.cravings.push({ id: `l${i}`, at: d.createdAt, craving: [], hunger: 'fisica', halt: [], outcome: 'escuche' });
  for (let i = 0; i < (extra.cedi ?? 0); i++) d.food.cravings.push({ id: `c${i}`, at: d.createdAt, craving: ['domicilio'], hunger: 'antojo', halt: [], outcome: 'cedi' });
  for (let i = 0; i < meals; i++) d.food.meals.push({ id: `m${i}`, at: d.createdAt, recipe: 'Tacos', note: '' });
  return d;
}

describe('Mi Aldea', () => {
  it('cuenta victorias: antojos superados, hambre escuchada y comidas caseras', () => {
    const v = buildVillage(withWins(3, 2, { listened: 1, cedi: 4 }));
    expect(v.wins).toBe(6);
    expect(v.unlocked.has('fogata')).toBe(true);
    expect(v.unlocked.has('herramientas')).toBe(true);
    expect(v.unlocked.has('choza1')).toBe(false);
    expect(v.next?.key).toBe('choza1');
    expect(v.crops).toBe(2);
  });

  it('comprar o pedir comida nunca quita nada (sin rachas ni caídas)', () => {
    expect(buildVillage(withWins(5, 0, { cedi: 20 })).wins).toBe(5);
  });

  it('crece hasta la última etapa y sigue sumando personas', () => {
    const v = buildVillage(withWins(150, 40));
    expect(v.unlocked.size).toBe(VILLAGE_STAGES.length);
    expect(v.next).toBeNull();
    expect(v.extraPeople).toBeGreaterThan(0);
    expect(v.crops).toBe(18);
  });

  it('los datos de la aldea se normalizan y viene con recetas veganas', () => {
    const d = normalizeData({ food: { cravings: [{ outcome: 'raro' }], meals: 'x' } });
    expect(d.food.cravings[0].outcome).toBe('incompleto');
    expect(d.food.meals).toEqual([]);
    // las 7 recetas de ejemplo de la 1.3 pasan al recetario; las propias se conservan
    const old = normalizeData({ food: { recipes: [{ id: 'rc_0', name: 'Tacos' }, { id: 'rc_x', name: 'Mía', custom: true }] } });
    expect(old.food.recipes.map((r) => r.name)).toEqual(['Mía']);
  });

  it('conserva campos de versiones futuras (compatibilidad)', () => {
    const d = normalizeData({ ...createInitialData(), moduloFuturo: { a: 1 }, settings: { ...createInitialData().settings, opcionFutura: true } });
    expect((d as unknown as Record<string, unknown>).moduloFuturo).toEqual({ a: 1 });
    expect((d.settings as unknown as Record<string, unknown>).opcionFutura).toBe(true);
  });

  it('se sincroniza: un antojo en el iPhone y una comida en la PC se suman', () => {
    const base = withWins(1, 1);
    const phone = structuredClone(base);
    const pc = structuredClone(base);
    phone.food.cravings.push({ id: 'p1', at: base.createdAt, craving: ['salado'], hunger: 'antojo', halt: [], outcome: 'surfeado' });
    pc.food.meals.push({ id: 'pc1', at: base.createdAt, recipe: 'Lentejas', note: '' });
    const m = mergeAppData(base, pc, phone);
    expect(buildVillage(m).wins).toBe(4);
  });
});

describe('Recetario y plan de alimentación', () => {
  it('tiene 10 desayunos, 20 almuerzos y 15 snacks, todos veganos y en 30 minutos o menos', () => {
    const count = (c: string) => RECIPE_LIBRARY.filter((r) => r.cat === c).length;
    expect([count('desayuno'), count('almuerzo'), count('snack')]).toEqual([10, 20, 15]);
    for (const r of RECIPE_LIBRARY) {
      expect(r.minutes).toBeLessThanOrEqual(30);
      expect(r.ingredients.length).toBeGreaterThan(0);
      expect(r.steps.length).toBeGreaterThan(0);
    }
    const text = JSON.stringify(RECIPE_LIBRARY).toLowerCase();
    expect(text).not.toMatch(/(?<!sin |sabe a )huevo|pollo|carne de res|cerdo|queso(?! vegano)|leche de vaca|atún|pescado|miel|mantequilla(?! de maní)|chicharrón de cerdo/);
    expect(new Set(RECIPE_LIBRARY.map((r) => r.id)).size).toBe(45);
  });

  it('la edad cambia sola el 12 de abril', () => {
    expect(ageOn('1991-04-12', new Date(2026, 10, 30))).toBe(35);
    expect(ageOn('1991-04-12', new Date(2027, 3, 11))).toBe(35);
    expect(ageOn('1991-04-12', new Date(2027, 3, 12))).toBe(36);
  });

  it('metas para 1,67 m, 78 kg y 28 % de grasa', () => {
    const t = computeTargets(defaultProfile(), new Date(2026, 10, 30));
    expect(t.age).toBe(35);
    expect(t.leanKg).toBeCloseTo(56.2, 1);
    expect(t.kcal).toBeGreaterThanOrEqual(1650);
    expect(t.kcal).toBeLessThanOrEqual(1850);
    expect(t.protein).toBeGreaterThanOrEqual(105);
    expect(t.protein).toBeLessThanOrEqual(120);
    expect(t.weeksEstimate[0]).toBeGreaterThanOrEqual(15);
  });

  it('sugiere un día completo que cumple calorías y proteína', () => {
    const t = computeTargets(defaultProfile(), new Date(2026, 10, 30));
    const day = suggestDay(t, '2026-11-30');
    expect(day).not.toBeNull();
    expect(Math.abs(day!.kcal - t.kcal)).toBeLessThanOrEqual(90);
    expect(day!.protein).toBeGreaterThanOrEqual(t.protein - 15);
  });
});
