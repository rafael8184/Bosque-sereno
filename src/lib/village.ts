import type { AppData } from '../types';
import { nextVillageStage, VILLAGE_STAGES, type VillageKey, type VillageStage } from '../content/food';

export interface VillageModel {
  /** Victorias: antojos surfeados + hambre real escuchada con comida casera + comidas caseras */
  wins: number;
  surfed: number;
  listened: number;
  meals: number;
  unlocked: Set<VillageKey>;
  next: VillageStage | null;
  /** Cultivos del huerto: uno por comida casera (hasta llenar el huerto) */
  crops: number;
  /** Personas y chozas extra cuando la aldea pasa de la etapa final */
  extraPeople: number;
  extraHuts: number;
  lastStage: VillageStage | null;
}

export function buildVillage(data: AppData): VillageModel {
  const surfed = data.food.cravings.filter((c) => c.outcome === 'surfeado').length;
  const listened = data.food.cravings.filter((c) => c.outcome === 'escuche').length;
  const meals = data.food.meals.length;
  const wins = surfed + listened + meals;
  const reached = VILLAGE_STAGES.filter((s) => s.wins <= wins);
  const beyond = Math.max(0, wins - 130);
  return {
    wins,
    surfed,
    listened,
    meals,
    unlocked: new Set(reached.map((s) => s.key)),
    next: nextVillageStage(wins),
    crops: Math.min(18, meals),
    extraPeople: Math.min(6, Math.floor(beyond / 20)),
    extraHuts: Math.min(3, Math.floor(beyond / 45)),
    lastStage: reached[reached.length - 1] ?? null,
  };
}
