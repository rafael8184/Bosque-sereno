export type SpeciesKey =
  | 'pino'
  | 'abedul'
  | 'roble'
  | 'cerezo'
  | 'arce'
  | 'sauce'
  | 'cipres'
  | 'jacaranda'
  | 'ceiba'
  | 'ancestral';

export type LandscapeKey =
  | 'pradera'
  | 'mariposas'
  | 'arroyo'
  | 'helechos'
  | 'sendero'
  | 'estanque'
  | 'montanas'
  | 'puente'
  | 'cascada'
  | 'aurora';

export interface Milestone {
  days: number;
  species: SpeciesKey;
  speciesName: string;
  element: LandscapeKey;
  elementName: string;
  message: string;
}

export const MILESTONES: Milestone[] = [
  {
    days: 1,
    species: 'pino',
    speciesName: 'Pino de la Esperanza',
    element: 'pradera',
    elementName: 'Pradera viva',
    message: 'El primer día es el más valiente. Tu bosque acaba de nacer.',
  },
  {
    days: 3,
    species: 'abedul',
    speciesName: 'Abedul Blanco',
    element: 'mariposas',
    elementName: 'Mariposas',
    message: 'Tres días: tu cerebro empieza a notar que hay otro camino.',
  },
  {
    days: 7,
    species: 'roble',
    speciesName: 'Roble Firme',
    element: 'arroyo',
    elementName: 'Arroyo cristalino',
    message: 'Una semana de libertad. Un arroyo empieza a correr por tu bosque.',
  },
  {
    days: 14,
    species: 'cerezo',
    speciesName: 'Cerezo en Flor',
    element: 'helechos',
    elementName: 'Helechos y hongos',
    message: 'Dos semanas. Lo nuevo empieza a echar raíces.',
  },
  {
    days: 21,
    species: 'arce',
    speciesName: 'Arce Rojo',
    element: 'sendero',
    elementName: 'Sendero de piedras',
    message: 'Veintiún días: ya hay un sendero propio en tu bosque.',
  },
  {
    days: 30,
    species: 'sauce',
    speciesName: 'Sauce Sereno',
    element: 'estanque',
    elementName: 'Estanque sereno',
    message: 'Un mes acumulado. El agua quieta refleja todo lo que has crecido.',
  },
  {
    days: 60,
    species: 'cipres',
    speciesName: 'Ciprés Guardián',
    element: 'montanas',
    elementName: 'Montañas nevadas',
    message: 'Sesenta días. Tu horizonte se amplía.',
  },
  {
    days: 90,
    species: 'jacaranda',
    speciesName: 'Jacaranda',
    element: 'puente',
    elementName: 'Puente de madera',
    message: 'Noventa días: un puente hacia una nueva forma de vivir.',
  },
  {
    days: 180,
    species: 'ceiba',
    speciesName: 'Ceiba Sagrada',
    element: 'cascada',
    elementName: 'Cascada',
    message: 'Medio año de libertad acumulada. Algo poderoso fluye en ti.',
  },
  {
    days: 365,
    species: 'ancestral',
    speciesName: 'Árbol Ancestral',
    element: 'aurora',
    elementName: 'Aurora del bosque',
    message: 'Un año de días libres. Tu bosque es ya un santuario.',
  },
];

export interface FaunaUnlock {
  surfs: number;
  key: 'aves' | 'luciernagas' | 'conejo' | 'ciervo' | 'zorro' | 'buho';
  name: string;
}

/** Fauna que llega al bosque al surfear impulsos en el modo SOS. */
export const FAUNA: FaunaUnlock[] = [
  { surfs: 2, key: 'aves', name: 'Aves cantoras' },
  { surfs: 4, key: 'luciernagas', name: 'Luciérnagas' },
  { surfs: 7, key: 'conejo', name: 'Conejo' },
  { surfs: 12, key: 'ciervo', name: 'Ciervo' },
  { surfs: 20, key: 'zorro', name: 'Zorro' },
  { surfs: 30, key: 'buho', name: 'Búho' },
];

export const SPECIES_NAME: Record<SpeciesKey, string> = Object.fromEntries(
  MILESTONES.map((m) => [m.species, m.speciesName]),
) as Record<SpeciesKey, string>;

export function unlockedMilestones(totalClean: number) {
  return MILESTONES.filter((m) => totalClean >= m.days);
}

export function nextMilestone(totalClean: number) {
  return MILESTONES.find((m) => m.days > totalClean) ?? null;
}

export function milestoneForDay(dayNumber: number) {
  return MILESTONES.find((m) => m.days === dayNumber) ?? null;
}
