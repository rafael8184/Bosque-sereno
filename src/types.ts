export type DateKey = string; // 'YYYY-MM-DD' en hora local

export type HaltKey = 'hambre' | 'enojo' | 'soledad' | 'cansancio' | 'aburrimiento' | 'sobreestimulacion';

export type Theme = 'dark' | 'light';
export type Hemisphere = 'norte' | 'sur';

export interface Settings {
  onboarded: boolean;
  name: string;
  theme: Theme;
  sound: boolean;
  volume: number; // 0..1
  reducedMotion: boolean;
  hemisphere: Hemisphere;
  /** Hora (0-5) a la que "termina" el día lógico. 0 = medianoche. */
  dayEndsAt: number;
  pin?: { salt: string; hash: string } | null;
  /** Último hito (en días acumulados) que ya se celebró. */
  lastMilestoneCelebrated: number;
  /** Último día en que el usuario confirmó días pasados. */
  lastConfirmedThrough?: DateKey;
  /** Respiración guiada preferida. */
  breath: BreathSettings;
  /** Sonido de olas durante el surf del impulso. */
  waveSound: boolean;
  /** Módulo "Mi Aldea" (antojos de comida y cocinar en casa). */
  foodEnabled: boolean;
  /** Escena del surf del impulso */
  surfScene: 'ola' | 'nubes' | 'fogata';
}

export type BreathPatternKey = 'suspiro' | 'calma' | 'coherente' | 'cuadrada' | 'relajante' | 'personalizado';

export interface BreathCustom {
  inhala: number;
  inhala2: number;
  reten: number;
  exhala: number;
  pausa: number;
}

export interface BreathSettings {
  pattern: BreathPatternKey;
  custom: BreathCustom;
  /** Minutos de respiración (0 = sin límite) */
  minutes: number;
  /** Tonos suaves que marcan cada fase */
  cues: boolean;
  /** Sonidos que se pueden mezclar */
  sounds: { respiracion: boolean; latidos: boolean; om: boolean };
  /** Frases bajo el círculo */
  phrases: boolean;
}

export interface MorningCheck {
  at: string; // ISO
  committed: boolean;
  halt: HaltKey[];
  intention: string;
}

export interface EveningCheck {
  at: string;
  clean: boolean;
  wentWell: string;
  trigger: string;
  hadTrigger: boolean;
  gratitude: string;
}

export interface DayRecord {
  date: DateKey;
  morning?: MorningCheck;
  evening?: EveningCheck;
  /** El usuario confirmó explícitamente este día como limpio. */
  confirmedClean?: boolean;
}

export type UrgeOutcome = 'surfeado' | 'caida' | 'incompleto';

export interface UrgeEvent {
  id: string;
  at: string; // ISO
  halt: HaltKey[];
  intensityBefore?: number; // 1..10
  intensityAfter?: number;
  action?: string;
  outcome: UrgeOutcome;
  waves: number; // olas de 3 min completadas
}

export interface RelapseEvent {
  id: string;
  date: DateKey; // día de la caída
  at: string; // ISO de registro
  trigger: string;
  emotion: string[];
  permissionThought: string;
  newBarrier: string;
  selfCompassionDone: boolean;
  protocolCompleted: boolean;
  completedAt?: string;
}

export interface IfThenPlan {
  id: string;
  when: string[]; // fragmentos de la condición (hora, lugar, dispositivo, emoción)
  ifText: string; // texto libre adicional
  thenText: string;
  halt: HaltKey[];
  active: boolean;
  createdAt: string;
  usedCount: number;
}

export interface FrictionItem {
  id: string;
  label: string;
  category: 'digital' | 'fisico' | 'social' | 'rutina';
  done: boolean;
  custom?: boolean;
  doneAt?: string;
}

export interface TriggerLog {
  id: string;
  at: string;
  place: string;
  device: string;
  halt: HaltKey[];
  craving: string; // qué se buscaba (recompensa)
  response: 'surfee' | 'cedi' | 'distraje' | 'otro';
  note: string;
  source: 'laboratorio' | 'noche' | 'caida';
}

export interface ThoughtTrap {
  id: string;
  text: string;
  createdAt: string;
  defusedCount: number;
}

export type StepStatus = 'pendiente' | 'en-proceso' | 'integrado';

export interface StepJournal {
  status: StepStatus;
  entries: { id: string; at: string; text: string }[];
  draft: string;
  updatedAt?: string;
}

export interface Compass {
  values: string[]; // valores elegidos
  whys: string[]; // razones personales
  letter: string; // carta a mí mismo en crisis
}

export interface AppData {
  version: 1;
  createdAt: string;
  journeyStart: DateKey;
  settings: Settings;
  days: Record<DateKey, DayRecord>;
  urges: UrgeEvent[];
  relapses: RelapseEvent[];
  plans: IfThenPlan[];
  friction: FrictionItem[];
  triggers: TriggerLog[];
  thoughts: ThoughtTrap[];
  compass: Compass;
  steps: Record<string, StepJournal>;
  food: FoodModule;
}

export type CravingKind = 'dulce' | 'salado' | 'frito' | 'domicilio' | 'bebida' | 'picar';

export interface FoodCraving {
  id: string;
  at: string;
  craving: CravingKind[];
  /** ¿Hambre física o antojo? */
  hunger: 'fisica' | 'antojo' | 'nose';
  halt: HaltKey[];
  action?: string;
  /** surfeado = pasó el antojo · escuche = era hambre real y comí algo casero · cedi = lo compré (sin juicio) */
  outcome: 'surfeado' | 'escuche' | 'cedi' | 'incompleto';
}

export interface MealLog {
  id: string;
  at: string;
  recipe: string;
  note: string;
}

export interface Recipe {
  id: string;
  name: string;
  minutes: number;
  steps: string[];
  custom?: boolean;
}

export interface NutritionProfile {
  sex: 'hombre' | 'mujer';
  /** La edad se calcula sola a partir de esta fecha */
  birthDate: DateKey;
  heightCm: number;
  weightKg: number;
  bodyFat: number;
  targetWeightKg: number;
  targetBodyFat: number;
  activity: 'sedentaria' | 'ligera' | 'moderada' | 'alta';
  updatedAt?: string;
}

export interface FoodModule {
  profile: NutritionProfile;
  cravings: FoodCraving[];
  meals: MealLog[];
  recipes: Recipe[];
  barriers: { id: string; label: string; done: boolean; custom?: boolean }[];
}
