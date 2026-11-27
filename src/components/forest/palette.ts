import type { Season } from '../../lib/dates';
import type { SpeciesKey } from '../../content/milestones';

export interface Foliage {
  main: string;
  light: string;
  dark: string;
  accent?: string;
}

const F = (main: string, light: string, dark: string, accent?: string): Foliage => ({ main, light, dark, accent });

const TABLE: Record<SpeciesKey, Record<Season, Foliage>> = {
  pino: {
    primavera: F('#2f6f4b', '#418c60', '#225238'),
    verano: F('#2a6545', '#3a8058', '#1f4c35'),
    otono: F('#2c6446', '#3b7d57', '#204a35'),
    invierno: F('#2c5f47', '#3a7659', '#1f4637'),
  },
  cipres: {
    primavera: F('#2b5d44', '#3a7a58', '#1f4535'),
    verano: F('#285840', '#367352', '#1d4231'),
    otono: F('#2a5a43', '#387554', '#1e4433'),
    invierno: F('#2a5545', '#376e57', '#1e4035'),
  },
  abedul: {
    primavera: F('#9fd06a', '#bde38a', '#7fae4f'),
    verano: F('#7fb547', '#9acb62', '#5f9135'),
    otono: F('#f0c04a', '#f8d775', '#c99a2e'),
    invierno: F('#d5dfd2', '#eef3ec', '#b4c2b4'),
  },
  roble: {
    primavera: F('#71b158', '#8fca72', '#548f41'),
    verano: F('#4f8f40', '#66a855', '#3b7031'),
    otono: F('#c97a32', '#dd9a4e', '#a05c22'),
    invierno: F('#bccabf', '#d9e3da', '#9aaa9e'),
  },
  cerezo: {
    primavera: F('#f5b5cd', '#fbd3e2', '#e08aab', '#ffffff'),
    verano: F('#5f9f4d', '#79b964', '#487e3a'),
    otono: F('#e06f3a', '#f08f58', '#b8532a'),
    invierno: F('#e4d7dd', '#f3ebee', '#c6b4bc'),
  },
  arce: {
    primavera: F('#8cc26b', '#a8d68a', '#6ea152'),
    verano: F('#5e9b48', '#78b55f', '#477c37'),
    otono: F('#d2452f', '#e86a4c', '#a8321f'),
    invierno: F('#cfbab6', '#e5d6d3', '#ae9792'),
  },
  sauce: {
    primavera: F('#a9d06f', '#c4e392', '#88b052'),
    verano: F('#86b552', '#a0cc6b', '#6a953e'),
    otono: F('#cdb94f', '#e0cf73', '#a99637'),
    invierno: F('#c8d4c1', '#e1e9dc', '#a8b7a1'),
  },
  jacaranda: {
    primavera: F('#9c80d8', '#b9a3e8', '#7c62b8', '#e4d9ff'),
    verano: F('#7f9f58', '#99b971', '#637f42', '#a98fdc'),
    otono: F('#b39b56', '#c9b371', '#8f7b40'),
    invierno: F('#c8c1d8', '#e0dbea', '#a69fb9'),
  },
  ceiba: {
    primavera: F('#7cb55d', '#97cc78', '#5f9446'),
    verano: F('#5b9546', '#75af5d', '#457935'),
    otono: F('#a9a245', '#c2bb60', '#878231'),
    invierno: F('#bccab7', '#d7e2d3', '#9cac97'),
  },
  ancestral: {
    primavera: F('#5fbf86', '#8fdcab', '#3f9665', '#ffe08a'),
    verano: F('#52b07a', '#80d1a0', '#368a5b', '#ffe08a'),
    otono: F('#d6a63d', '#ebc767', '#ab7f26', '#fff1b8'),
    invierno: F('#9fd3c0', '#c7ebde', '#77ad9a', '#ffffff'),
  },
};

export function foliage(species: SpeciesKey, season: Season): Foliage {
  return TABLE[species][season];
}

export const EVERGREEN: SpeciesKey[] = ['pino', 'cipres'];

export interface GroundPalette {
  far: string;
  mid: string;
  near: string;
  front: string;
  tuft: string;
  hillFar: string;
  hillNear: string;
  mountain: string;
}

export const GROUND: Record<Season, GroundPalette> = {
  primavera: {
    far: '#8fbf7a',
    mid: '#79b064',
    near: '#67a055',
    front: '#5a924b',
    tuft: '#4c823f',
    hillFar: '#9cc3b0',
    hillNear: '#86b679',
    mountain: '#8aa5b8',
  },
  verano: {
    far: '#7fab62',
    mid: '#6a9c51',
    near: '#5b8e45',
    front: '#4e803b',
    tuft: '#426f31',
    hillFar: '#8fb3a1',
    hillNear: '#74a35f',
    mountain: '#7f9cb3',
  },
  otono: {
    far: '#aaa461',
    mid: '#99934f',
    near: '#8a8344',
    front: '#7b7439',
    tuft: '#6b6430',
    hillFar: '#b0ab8a',
    hillNear: '#a5995a',
    mountain: '#8f97ad',
  },
  invierno: {
    far: '#e3ebef',
    mid: '#d6e2e8',
    near: '#cbd9e0',
    front: '#c0d1d9',
    tuft: '#a9bec8',
    hillFar: '#d5e0e8',
    hillNear: '#c8d7df',
    mountain: '#a5b5c8',
  },
};

export const SKY = {
  amanecer: ['#3c4a7d', '#c98a86', '#f6cf98'],
  dia: ['#5fa8dc', '#9fd0ec', '#e2f1ea'],
  atardecer: ['#2e3b6c', '#c06a6c', '#f2b067'],
  noche: ['#060c1b', '#101c36', '#1f2f49'],
} as const;

export const PHASE_TINT = {
  amanecer: { color: '#ffb380', opacity: 0.12 },
  dia: { color: '#ffffff', opacity: 0 },
  atardecer: { color: '#ff8a5c', opacity: 0.16 },
  noche: { color: '#0a1638', opacity: 0.52 },
} as const;
