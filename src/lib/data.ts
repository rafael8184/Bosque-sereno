import type { AppData, BreathPatternKey, BreathSettings, CravingKind, FoodCraving, FoodModule, FrictionItem, HaltKey, NutritionProfile, Settings, StepJournal } from '../types';
import { FOOD_BARRIERS } from '../content/food';
import { FRICTION_DEFAULTS } from '../content/habits';
import { isValidKey, logicalTodayKey } from './dates';

export function uid(prefix = 'id'): string {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${rnd}`;
}

export const HALT_KEYS: HaltKey[] = ['hambre', 'enojo', 'soledad', 'cansancio', 'aburrimiento', 'sobreestimulacion'];

export function defaultSettings(): Settings {
  return {
    onboarded: false,
    name: '',
    theme: 'dark',
    sound: true,
    volume: 0.6,
    reducedMotion: false,
    hemisphere: 'norte',
    dayEndsAt: 0,
    pin: null,
    lastMilestoneCelebrated: 0,
    breath: defaultBreath(),
    waveSound: true,
    foodEnabled: false,
    surfScene: 'ola',
  };
}

export function defaultProfile(): NutritionProfile {
  return {
    sex: 'hombre',
    birthDate: '1991-04-12',
    heightCm: 167,
    weightKg: 78,
    bodyFat: 28,
    targetWeightKg: 68,
    targetBodyFat: 15,
    activity: 'ligera',
  };
}

const numIn = (v: unknown, min: number, max: number, def: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : def);

function normalizeProfile(v: unknown): NutritionProfile {
  const d = defaultProfile();
  if (!isObj(v)) return d;
  return {
    sex: v.sex === 'mujer' ? 'mujer' : 'hombre',
    birthDate: isValidKey(v.birthDate) ? v.birthDate : d.birthDate,
    heightCm: numIn(v.heightCm, 120, 230, d.heightCm),
    weightKg: numIn(v.weightKg, 35, 250, d.weightKg),
    bodyFat: numIn(v.bodyFat, 3, 60, d.bodyFat),
    targetWeightKg: numIn(v.targetWeightKg, 35, 250, d.targetWeightKg),
    targetBodyFat: numIn(v.targetBodyFat, 3, 60, d.targetBodyFat),
    activity: (['sedentaria', 'ligera', 'moderada', 'alta'].includes(str(v.activity)) ? v.activity : d.activity) as NutritionProfile['activity'],
    updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : undefined,
  };
}

export function defaultFood(): FoodModule {
  return {
    profile: defaultProfile(),
    cravings: [],
    meals: [],
    recipes: [],
    barriers: FOOD_BARRIERS.map((label, i) => ({ id: `fb_${i}`, label, done: false })),
  };
}

const CRAVING_KEYS: CravingKind[] = ['dulce', 'salado', 'frito', 'domicilio', 'bebida', 'picar'];

function normalizeFood(v: unknown): FoodModule {
  const d = defaultFood();
  if (!isObj(v)) return d;
  return {
    profile: normalizeProfile(v.profile),
    cravings: arr<Record<string, unknown>>(v.cravings)
      .filter(isObj)
      .map((c) => ({
        id: str(c.id, uid('fc')),
        at: str(c.at, new Date().toISOString()),
        craving: arr<string>(c.craving).filter((k): k is CravingKind => CRAVING_KEYS.includes(k as CravingKind)),
        hunger: c.hunger === 'fisica' || c.hunger === 'antojo' ? c.hunger : 'nose',
        halt: halts(c.halt),
        action: typeof c.action === 'string' ? c.action : undefined,
        outcome: (['surfeado', 'escuche', 'cedi', 'incompleto'].includes(str(c.outcome)) ? c.outcome : 'incompleto') as FoodCraving['outcome'],
      })),
    meals: arr<Record<string, unknown>>(v.meals)
      .filter(isObj)
      .map((m) => ({ id: str(m.id, uid('ml')), at: str(m.at, new Date().toISOString()), recipe: str(m.recipe), note: str(m.note) })),
    recipes: Array.isArray(v.recipes)
      ? arr<Record<string, unknown>>(v.recipes)
          .filter(isObj)
          .map((r) => ({
            id: str(r.id, uid('rc')),
            name: str(r.name),
            minutes: typeof r.minutes === 'number' ? r.minutes : 15,
            steps: arr<string>(r.steps).filter((x) => typeof x === 'string'),
            custom: Boolean(r.custom),
          }))
          // Las 7 recetas de ejemplo de la versión 1.3 ahora viven en el recetario
          .filter((r) => r.name && (r.custom || !/^rc_\d+$/.test(r.id)))
      : d.recipes,
    barriers: Array.isArray(v.barriers)
      ? arr<Record<string, unknown>>(v.barriers)
          .filter(isObj)
          .map((b) => ({ id: str(b.id, uid('fb')), label: str(b.label), done: Boolean(b.done), custom: Boolean(b.custom) }))
          .filter((b) => b.label)
      : d.barriers,
  };
}

export function defaultBreath(): BreathSettings {
  return {
    pattern: 'suspiro',
    custom: { inhala: 4, inhala2: 0, reten: 2, exhala: 6, pausa: 1 },
    minutes: 1,
    cues: true,
    sounds: { respiracion: true, latidos: false, om: false },
    phrases: true,
  };
}

const BREATH_KEYS: BreathPatternKey[] = ['suspiro', 'calma', 'coherente', 'cuadrada', 'relajante', 'personalizado'];
const clampN = (v: unknown, min: number, max: number, def: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v * 2) / 2)) : def;

function normalizeBreath(v: unknown): BreathSettings {
  const d = defaultBreath();
  if (!isObj(v)) return d;
  const c = isObj(v.custom) ? v.custom : {};
  return {
    pattern: BREATH_KEYS.includes(v.pattern as BreathPatternKey) ? (v.pattern as BreathPatternKey) : d.pattern,
    custom: {
      inhala: clampN(c.inhala, 1, 10, d.custom.inhala),
      inhala2: clampN(c.inhala2, 0, 3, d.custom.inhala2),
      reten: clampN(c.reten, 0, 15, d.custom.reten),
      exhala: clampN(c.exhala, 2, 15, d.custom.exhala),
      pausa: clampN(c.pausa, 0, 10, d.custom.pausa),
    },
    minutes: [0, 1, 2, 3, 5, 10].includes(v.minutes as number) ? (v.minutes as number) : d.minutes,
    cues: v.cues !== false,
    sounds: isObj(v.sounds)
      ? { respiracion: v.sounds.respiracion !== false, latidos: Boolean(v.sounds.latidos), om: Boolean(v.sounds.om) }
      : d.sounds,
    phrases: v.phrases !== false,
  };
}

export function defaultFriction(): FrictionItem[] {
  return FRICTION_DEFAULTS.map((f, i) => ({ id: `fr_${i}`, label: f.label, category: f.category, done: false }));
}

export function emptyStep(): StepJournal {
  return { status: 'pendiente', entries: [], draft: '' };
}

export function createInitialData(now: Date = new Date()): AppData {
  return {
    version: 1,
    createdAt: now.toISOString(),
    journeyStart: logicalTodayKey(0, now),
    settings: defaultSettings(),
    days: {},
    urges: [],
    relapses: [],
    plans: [],
    friction: defaultFriction(),
    triggers: [],
    thoughts: [],
    compass: { values: [], whys: [], letter: '' },
    steps: {},
    food: defaultFood(),
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const halts = (v: unknown): HaltKey[] => arr<string>(v).filter((h): h is HaltKey => HALT_KEYS.includes(h as HaltKey));

/**
 * Normaliza datos leídos del disco o importados de una copia, rellenando
 * cualquier campo ausente. Nunca lanza: si algo no es válido, se reemplaza
 * por un valor por defecto seguro.
 */
export function normalizeData(input: unknown): AppData {
  const base = createInitialData();
  if (!isObj(input)) return base;
  const s = isObj(input.settings) ? input.settings : {};
  const settings: Settings = {
    // Campos que esta versión no conoce (de versiones futuras) se conservan tal cual.
    ...(s as object),
    ...base.settings,
    onboarded: Boolean(s.onboarded),
    name: str(s.name).slice(0, 60),
    theme: s.theme === 'light' ? 'light' : 'dark',
    sound: s.sound !== false,
    volume: typeof s.volume === 'number' ? Math.min(1, Math.max(0, s.volume)) : base.settings.volume,
    reducedMotion: Boolean(s.reducedMotion),
    hemisphere: s.hemisphere === 'sur' ? 'sur' : 'norte',
    dayEndsAt: typeof s.dayEndsAt === 'number' && s.dayEndsAt >= 0 && s.dayEndsAt <= 5 ? Math.round(s.dayEndsAt) : 0,
    pin:
      isObj(s.pin) && typeof s.pin.salt === 'string' && typeof s.pin.hash === 'string'
        ? { salt: s.pin.salt, hash: s.pin.hash }
        : null,
    lastMilestoneCelebrated: typeof s.lastMilestoneCelebrated === 'number' ? s.lastMilestoneCelebrated : 0,
    lastConfirmedThrough: isValidKey(s.lastConfirmedThrough) ? s.lastConfirmedThrough : undefined,
    breath: normalizeBreath(s.breath),
    waveSound: s.waveSound !== false,
    foodEnabled: Boolean(s.foodEnabled),
    surfScene: s.surfScene === 'nubes' || s.surfScene === 'fogata' ? s.surfScene : 'ola',
  };

  const days: AppData['days'] = {};
  if (isObj(input.days)) {
    for (const [k, v] of Object.entries(input.days)) {
      if (!isValidKey(k) || !isObj(v)) continue;
      const rec: AppData['days'][string] = { date: k };
      if (isObj(v.morning)) {
        rec.morning = {
          at: str(v.morning.at, new Date().toISOString()),
          committed: Boolean(v.morning.committed),
          halt: halts(v.morning.halt),
          intention: str(v.morning.intention),
        };
      }
      if (isObj(v.evening)) {
        rec.evening = {
          at: str(v.evening.at, new Date().toISOString()),
          clean: v.evening.clean !== false,
          wentWell: str(v.evening.wentWell),
          trigger: str(v.evening.trigger),
          hadTrigger: Boolean(v.evening.hadTrigger),
          gratitude: str(v.evening.gratitude),
        };
      }
      if (v.confirmedClean) rec.confirmedClean = true;
      days[k] = rec;
    }
  }

  const steps: AppData['steps'] = {};
  if (isObj(input.steps)) {
    for (const [k, v] of Object.entries(input.steps)) {
      if (!isObj(v)) continue;
      steps[k] = {
        status: v.status === 'en-proceso' || v.status === 'integrado' ? v.status : 'pendiente',
        entries: arr<Record<string, unknown>>(v.entries)
          .filter(isObj)
          .map((e) => ({ id: str(e.id, uid('e')), at: str(e.at, new Date().toISOString()), text: str(e.text) })),
        draft: str(v.draft),
        updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : undefined,
      };
    }
  }

  const compass = isObj(input.compass) ? input.compass : {};

  return {
    ...(input as object),
    version: 1,
    createdAt: str(input.createdAt, base.createdAt),
    journeyStart: isValidKey(input.journeyStart) ? input.journeyStart : base.journeyStart,
    settings,
    days,
    urges: arr<Record<string, unknown>>(input.urges)
      .filter(isObj)
      .map((u) => ({
        id: str(u.id, uid('u')),
        at: str(u.at, new Date().toISOString()),
        halt: halts(u.halt),
        intensityBefore: typeof u.intensityBefore === 'number' ? u.intensityBefore : undefined,
        intensityAfter: typeof u.intensityAfter === 'number' ? u.intensityAfter : undefined,
        action: typeof u.action === 'string' ? u.action : undefined,
        outcome: u.outcome === 'caida' || u.outcome === 'incompleto' ? u.outcome : 'surfeado',
        waves: typeof u.waves === 'number' ? u.waves : 1,
      })),
    relapses: arr<Record<string, unknown>>(input.relapses)
      .filter((r) => isObj(r) && isValidKey(r.date))
      .map((r) => ({
        id: str(r.id, uid('r')),
        date: r.date as string,
        at: str(r.at, new Date().toISOString()),
        trigger: str(r.trigger),
        emotion: arr<string>(r.emotion).filter((x) => typeof x === 'string'),
        permissionThought: str(r.permissionThought),
        newBarrier: str(r.newBarrier),
        selfCompassionDone: Boolean(r.selfCompassionDone),
        protocolCompleted: Boolean(r.protocolCompleted),
        completedAt: typeof r.completedAt === 'string' ? r.completedAt : undefined,
      })),
    plans: arr<Record<string, unknown>>(input.plans)
      .filter(isObj)
      .map((p) => ({
        id: str(p.id, uid('p')),
        when: arr<string>(p.when).filter((x) => typeof x === 'string'),
        ifText: str(p.ifText),
        thenText: str(p.thenText),
        halt: halts(p.halt),
        active: p.active !== false,
        createdAt: str(p.createdAt, new Date().toISOString()),
        usedCount: typeof p.usedCount === 'number' ? p.usedCount : 0,
      })),
    friction: Array.isArray(input.friction)
      ? arr<Record<string, unknown>>(input.friction)
          .filter(isObj)
          .map((f) => ({
            id: str(f.id, uid('fr')),
            label: str(f.label),
            category: (['digital', 'fisico', 'social', 'rutina'].includes(str(f.category))
              ? f.category
              : 'rutina') as FrictionItem['category'],
            done: Boolean(f.done),
            custom: Boolean(f.custom),
            doneAt: typeof f.doneAt === 'string' ? f.doneAt : undefined,
          }))
          .filter((f) => f.label)
      : base.friction,
    triggers: arr<Record<string, unknown>>(input.triggers)
      .filter(isObj)
      .map((t) => ({
        id: str(t.id, uid('t')),
        at: str(t.at, new Date().toISOString()),
        place: str(t.place),
        device: str(t.device),
        halt: halts(t.halt),
        craving: str(t.craving),
        response: (['surfee', 'cedi', 'distraje', 'otro'].includes(str(t.response)) ? t.response : 'otro') as
          | 'surfee'
          | 'cedi'
          | 'distraje'
          | 'otro',
        note: str(t.note),
        source: (['laboratorio', 'noche', 'caida'].includes(str(t.source)) ? t.source : 'laboratorio') as
          | 'laboratorio'
          | 'noche'
          | 'caida',
      })),
    thoughts: arr<Record<string, unknown>>(input.thoughts)
      .filter(isObj)
      .map((t) => ({
        id: str(t.id, uid('th')),
        text: str(t.text),
        createdAt: str(t.createdAt, new Date().toISOString()),
        defusedCount: typeof t.defusedCount === 'number' ? t.defusedCount : 0,
      }))
      .filter((t) => t.text),
    compass: {
      values: arr<string>(compass.values).filter((x) => typeof x === 'string'),
      whys: arr<string>(compass.whys).filter((x) => typeof x === 'string' && x.trim()),
      letter: str(compass.letter),
    },
    steps,
    food: normalizeFood(input.food),
  };
}
