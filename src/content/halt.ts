import type { HaltKey } from '../types';

export interface HaltInfo {
  key: HaltKey;
  label: string;
  short: string;
  question: string;
  need: string;
  actions: string[];
}

export const HALT: HaltInfo[] = [
  {
    key: 'hambre',
    label: 'Hambre',
    short: 'Hambre o sed',
    question: '¿Cuándo comiste o tomaste agua por última vez?',
    need: 'Tu cuerpo necesita combustible',
    actions: ['Beber un vaso grande de agua', 'Comer algo con proteína', 'Prepararme un té o algo caliente'],
  },
  {
    key: 'enojo',
    label: 'Enojo',
    short: 'Enojo o frustración',
    question: '¿Algo te molestó o te frustró hoy?',
    need: 'Esa energía necesita salir',
    actions: ['Caminar rápido 5 minutos', 'Escribir sin filtro lo que me enoja', 'Hacer 20 flexiones o sentadillas'],
  },
  {
    key: 'soledad',
    label: 'Soledad',
    short: 'Soledad o desconexión',
    question: '¿Te sientes solo o desconectado?',
    need: 'Tu cerebro busca conexión real',
    actions: [
      'Enviar un mensaje a alguien de confianza',
      'Llamar a mi compañero de rendición de cuentas',
      'Ir a un lugar con gente',
    ],
  },
  {
    key: 'cansancio',
    label: 'Cansancio',
    short: 'Cansancio',
    question: '¿Dormiste poco o estás agotado?',
    need: 'Lo que necesitas es descanso',
    actions: ['Acostarme sin pantallas', 'Siesta de 20 minutos con alarma', 'Ducha tibia y a la cama'],
  },
  {
    key: 'aburrimiento',
    label: 'Aburrimiento',
    short: 'Aburrimiento',
    question: '¿Sientes vacío o falta de estímulo?',
    need: 'Tu cerebro TDAH pide estímulo sano',
    actions: ['20 saltos o sentadillas', 'Salir a caminar 10 minutos', 'Hacer algo con las manos 5 minutos'],
  },
  {
    key: 'sobreestimulacion',
    label: 'Sobreestimulación',
    short: 'Sobreestimulación',
    question: '¿Demasiadas pantallas, ruido o pendientes?',
    need: 'Tu sistema nervioso pide calma',
    actions: ['Apagar pantallas y bajar la luz', '5 minutos de silencio con ojos cerrados', 'Agua fría en la cara'],
  },
];

export const HALT_BY_KEY: Record<HaltKey, HaltInfo> = Object.fromEntries(HALT.map((h) => [h.key, h])) as Record<
  HaltKey,
  HaltInfo
>;

export const GENERAL_ACTIONS = [
  'Salir de la habitación ahora',
  'Dejar el dispositivo en otra habitación',
  'Lavarme la cara con agua fría',
];
