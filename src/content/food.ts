/**
 * Módulo "Mi Aldea": antojos de comida chatarra y cocinar en casa (100 % vegano).
 * Modelo de MODERACIÓN, no de abstinencia: aquí no hay rachas ni caídas,
 * solo cosas que suman. Comer nunca es un fracaso.
 */

export type CravingKind = 'dulce' | 'salado' | 'frito' | 'domicilio' | 'bebida' | 'picar';

export const CRAVINGS: { key: CravingKind; label: string; hint: string }[] = [
  { key: 'domicilio', label: 'Pedir a domicilio', hint: 'la app ya está abierta' },
  { key: 'dulce', label: 'Algo dulce', hint: 'galletas, chocolate, pan dulce' },
  { key: 'salado', label: 'Algo salado', hint: 'papitas, snacks de bolsa' },
  { key: 'frito', label: 'Comida rápida / frita', hint: 'hamburguesa, papas, pizza' },
  { key: 'bebida', label: 'Refresco / bebida azucarada', hint: '' },
  { key: 'picar', label: 'Picar sin parar', hint: 'abrir la alacena una y otra vez' },
];

/** Señales para distinguir el hambre física del antojo emocional. */
export const HUNGER_CHECK = {
  fisica: [
    'Llegó poco a poco',
    'Me comería casi cualquier cosa (incluso algo sencillo)',
    'Hace más de 3–4 horas que no como',
    'Lo siento en el estómago',
  ],
  antojo: [
    'Llegó de golpe',
    'Quiero algo muy concreto',
    'Comí hace poco',
    'Lo siento en la boca o en la cabeza (aburrimiento, estrés, cansancio)',
  ],
};

export const FOOD_PHRASES = [
  'Un antojo es una ola: sube, llega a la cresta y baja. Dura minutos, no horas.',
  'No tienes que ganarle al antojo para siempre. Solo a este, unos minutos.',
  'Tu cerebro TDAH busca dopamina rápida. Puedes dársela de otra forma.',
  'Estoy notando el pensamiento de que «me lo merezco». Lo que merezco de verdad es sentirme bien después.',
  '¿Qué siento ahora: hambre, cansancio, aburrimiento o estrés? Nombrarlo le quita fuerza.',
  'La comida casera es una forma de cuidarme, no un castigo.',
  'Comer algo sencillo de casa ahora es una victoria, no un consuelo.',
  'El antojo promete placer inmediato; la cocina, energía que dura.',
  'Cada antojo que surfeas hace crecer tu aldea.',
  'Puedo elegir una versión vegana y casera de lo que se me antoja.',
  'Bebe agua y espera dos minutos: muchas veces la sed se disfraza de antojo.',
  'Cocinar no tiene que ser perfecto. Basta con empezar dos minutos.',
];

/** Acciones sustitutas veganas y rápidas, según lo que se antoja. */
export const FOOD_ACTIONS: Record<CravingKind | 'general', string[]> = {
  domicilio: ['Cerrar la app y dejar el celular en otra habitación', 'Preparar mi receta de 10 minutos', 'Comer algo de mi "reserva rápida"'],
  dulce: ['Fruta con crema de cacahuate', 'Dátiles con un poco de cacao', 'Un té o café con canela'],
  salado: ['Palomitas caseras con sal y levadura nutricional', 'Garbanzos tostados', 'Pan integral con hummus'],
  frito: ['Papas al horno o en freidora de aire', 'Tacos rápidos de frijoles', 'Hamburguesa casera de lentejas (congelada)'],
  bebida: ['Agua con gas y limón', 'Agua fría con hielo y fruta', 'Té helado sin azúcar'],
  picar: ['Servir una porción en un plato y salir de la cocina', 'Lavarme los dientes', 'Caminar 5 minutos'],
  general: ['Beber un vaso grande de agua', 'Salir de la cocina 5 minutos', 'Escribirle a alguien'],
};

export interface RecipeSeed {
  name: string;
  minutes: number;
  steps: string[];
}

/** Recetas veganas rápidas y de pocos pasos, pensadas para días sin energía. */
export const RECIPE_SEEDS: RecipeSeed[] = [
  {
    name: 'Tacos rápidos de frijoles',
    minutes: 10,
    steps: ['Calentar tortillas', 'Calentar frijoles de lata con comino', 'Añadir aguacate, cebolla y salsa'],
  },
  {
    name: 'Pasta con garbanzos y espinaca',
    minutes: 15,
    steps: ['Poner agua a hervir y cocer la pasta', 'Saltear ajo, garbanzos y espinaca', 'Mezclar con aceite de oliva y limón'],
  },
  {
    name: 'Bowl de arroz, tofu y verduras',
    minutes: 15,
    steps: ['Calentar arroz ya cocido', 'Dorar tofu en cubos con salsa de soya', 'Añadir verduras congeladas salteadas'],
  },
  {
    name: 'Tostadas de hummus y tomate',
    minutes: 5,
    steps: ['Tostar pan integral', 'Untar hummus', 'Añadir tomate, sal y pimienta'],
  },
  {
    name: 'Lentejas exprés',
    minutes: 20,
    steps: ['Sofreír cebolla y zanahoria', 'Añadir lentejas de bote y tomate triturado', 'Cocer 10 minutos con comino y pimentón'],
  },
  {
    name: 'Avena salada o dulce',
    minutes: 7,
    steps: ['Cocer avena con bebida vegetal', 'Añadir fruta y crema de cacahuate (o verduras y levadura nutricional)'],
  },
  {
    name: 'Sopa de verduras de 1 olla',
    minutes: 25,
    steps: ['Cortar las verduras que haya', 'Hervir con caldo vegetal', 'Triturar o servir en trozos'],
  },
];

export const FOOD_BARRIERS: string[] = [
  'Borrar o esconder las apps de comida a domicilio',
  'Quitar la tarjeta guardada en las apps de domicilio',
  'No comprar con hambre (comer algo antes de ir al súper)',
  'Lista de la compra hecha antes de salir',
  'Tener una "reserva rápida": hummus, fruta, frijoles de lata, pan integral',
  'Cocinar doble y congelar porciones',
  'Dejar a la vista la fruta y guardar los snacks',
  'Una tarde fija a la semana para preparar comida',
];

/** Pasos mínimos para vencer la pereza de cocinar (activación conductual + TDAH). */
export const COOK_STARTERS = [
  'Solo pon música o un pódcast que te guste',
  'Solo saca una olla o una sartén',
  'Solo lava una verdura',
  'Solo pon agua a hervir',
];

/** Elementos de la civilización vegana que se desbloquean con cada victoria. */
export type VillageKey =
  | 'fogata'
  | 'humano1'
  | 'piedras'
  | 'herramientas'
  | 'choza1'
  | 'cesta'
  | 'huerto'
  | 'humano2'
  | 'olla'
  | 'frutales'
  | 'pozo'
  | 'granero'
  | 'humano3'
  | 'choza2'
  | 'molino'
  | 'telar'
  | 'mesa'
  | 'farolillos';

export interface VillageStage {
  wins: number;
  key: VillageKey;
  name: string;
  message: string;
}

export const VILLAGE_STAGES: VillageStage[] = [
  { wins: 1, key: 'fogata', name: 'Fogata', message: 'Encendiste el primer fuego. Todo empieza aquí.' },
  { wins: 2, key: 'humano1', name: 'Primera persona', message: 'Alguien se sienta junto al fuego: eres tú cuidándote.' },
  { wins: 3, key: 'piedras', name: 'Círculo de piedras', message: 'Un lugar donde volver cada día.' },
  { wins: 5, key: 'herramientas', name: 'Herramientas de piedra', message: 'Un cuchillo de piedra y un mortero para preparar alimentos.' },
  { wins: 7, key: 'choza1', name: 'Primera choza', message: 'Tu aldea ya tiene refugio.' },
  { wins: 10, key: 'cesta', name: 'Cesta de recolección', message: 'Frutas, semillas y hojas: alimento de la tierra.' },
  { wins: 13, key: 'huerto', name: 'Huerto', message: 'Calabazas, maíz y frijoles: las tres hermanas.' },
  { wins: 16, key: 'humano2', name: 'Segunda persona', message: 'Cuidarte también atrae compañía.' },
  { wins: 20, key: 'olla', name: 'Olla de barro', message: 'Sobre el fuego hierven legumbres: cocina de verdad.' },
  { wins: 25, key: 'frutales', name: 'Frutales y bayas', message: 'Árboles que alimentan sin pedir nada.' },
  { wins: 30, key: 'pozo', name: 'Pozo de agua', message: 'Agua limpia para cocinar y beber.' },
  { wins: 38, key: 'granero', name: 'Granero de semillas', message: 'Reservas para los días difíciles.' },
  { wins: 46, key: 'humano3', name: 'Tercera persona', message: 'Ya es una pequeña comunidad.' },
  { wins: 55, key: 'choza2', name: 'Segunda choza', message: 'La aldea crece.' },
  { wins: 65, key: 'molino', name: 'Molino de piedra', message: 'Harina de tus propios granos.' },
  { wins: 80, key: 'telar', name: 'Telar', message: 'Fibras de lino y algodón: creatividad.' },
  { wins: 100, key: 'mesa', name: 'Mesa compartida', message: 'Cien victorias: una mesa larga para compartir comida casera.' },
  { wins: 130, key: 'farolillos', name: 'Farolillos', message: 'Tu aldea brilla de noche.' },
];

export function nextVillageStage(wins: number) {
  return VILLAGE_STAGES.find((s) => s.wins > wins) ?? null;
}
