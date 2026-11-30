import { useStore } from '../store';
import { useReward, type RewardOptions } from '../components/Rewards';
import { VILLAGE_STAGES } from '../content/food';
import { buildVillage } from '../lib/village';
import { uid } from '../lib/data';
import type { FoodCraving } from '../types';

/** Registrar victorias de comida y celebrar cuando la aldea alcanza una nueva etapa. */
export function useVillageActions() {
  const { data, update } = useStore();
  const reward = useReward();

  const celebrate = (before: number, base: RewardOptions) => {
    const stage = VILLAGE_STAGES.filter((s) => s.wins > before && s.wins <= before + 1).pop();
    reward(
      stage
        ? { title: `Tu aldea crece: ${stage.name}`, subtitle: stage.message, icon: 'sparkle', sound: 'milestone', particles: 'sparkles' }
        : base,
    );
  };

  const logCraving = (c: Omit<FoodCraving, 'id' | 'at'>) => {
    const before = buildVillage(data).wins;
    update((d) => void d.food.cravings.push({ ...c, id: uid('fc'), at: new Date().toISOString() }));
    if (c.outcome === 'surfeado') {
      celebrate(before, { title: 'Superaste el antojo', subtitle: 'Tu aldea suma una victoria.', icon: 'sparkle', sound: 'surf', particles: 'sparkles' });
    } else if (c.outcome === 'escuche') {
      celebrate(before, { title: 'Escuchaste a tu cuerpo', subtitle: 'Comer algo casero cuando hay hambre real también es una victoria.', icon: 'leaf', sound: 'commit', particles: 'leaves' });
    } else if (c.outcome === 'cedi') {
      reward({ title: 'Gracias por registrarlo', subtitle: 'Comer no es un fracaso. Tu aldea sigue aquí, intacta.', icon: 'leaf', sound: 'tap', particles: 'none' });
    }
  };

  const logMeal = (recipe: string, note = '') => {
    const before = buildVillage(data).wins;
    update((d) => void d.food.meals.push({ id: uid('ml'), at: new Date().toISOString(), recipe, note }));
    celebrate(before, { title: 'Cocinaste en casa', subtitle: 'Un nuevo cultivo brota en el huerto de tu aldea.', icon: 'leaf', sound: 'water', particles: 'leaves' });
  };

  return { logCraving, logMeal };
}
