/** Frases de defusión cognitiva y surf del impulso (ACT + MBRP). */
export const DEFUSION_PHRASES = [
  'Los impulsos son como olas: suben, llegan a la cresta y bajan. Siempre bajan.',
  'Estoy notando el pensamiento de que necesito mirar. Es un pensamiento, no una orden.',
  'No tengo que luchar contra esta sensación ni obedecerla. Solo observarla.',
  '¿Dónde sientes el impulso en el cuerpo? Obsérvalo con curiosidad, como un científico.',
  'Gracias, mente. Sé que intentas aliviarme. Hoy elijo otra cosa.',
  'Esta sensación es incómoda, pero no es peligrosa. Puedo hacerle espacio.',
  'El deseo es tu cerebro anticipando dopamina. Es una predicción, no una necesidad.',
  'Respira hacia la sensación. Déjala estar ahí, sin alimentarla.',
  'Solo por los próximos 15 minutos. Nada más que eso.',
  'Observa: ¿la intensidad sube, baja o cambia de lugar?',
  'Cada ola que surfeas debilita el camino viejo y abre uno nuevo.',
  'Tu cerebro está aprendiendo que puede sentir esto y seguir libre.',
];

export interface TrapThought {
  text: string;
  story: string; // nombre de la "historia" de la mente
  answer: string;
}

/** Pensamientos trampa frecuentes ("pensamientos permiso"). */
export const TRAP_THOUGHTS: TrapThought[] = [
  {
    text: 'Solo voy a mirar un segundo',
    story: 'la historia del "solo un segundo"',
    answer: 'Conozco esta historia y sé cómo suele terminar. Un segundo es la puerta, no el destino.',
  },
  {
    text: 'Hoy tuve un día terrible, me lo merezco',
    story: 'la historia del merecimiento',
    answer: 'Lo que de verdad merezco después de un día duro es descanso y cuidado real.',
  },
  {
    text: 'Ya lo arruiné, da igual',
    story: 'la historia del todo o nada',
    answer: 'Un tropiezo no borra el camino. Mi bosque sigue en pie.',
  },
  {
    text: 'Nadie se va a enterar',
    story: 'la historia del secreto',
    answer: 'Yo me entero. Y el secreto es justo lo que alimenta este ciclo.',
  },
  {
    text: 'Es la última vez',
    story: 'la historia de la última vez',
    answer: 'La última vez puede ser la anterior. Hoy puede ser el primer día distinto.',
  },
  {
    text: 'No puedo dormir sin esto',
    story: 'la historia de "no puedo"',
    answer: 'Mi cuerpo puede aprender otra forma de calmarse. Ya lo está aprendiendo.',
  },
  {
    text: 'Solo voy a revisar redes un rato',
    story: 'la historia del "solo un rato"',
    answer: 'Noto que estoy buscando estímulo. ¿Qué necesito de verdad ahora?',
  },
  {
    text: 'Estoy demasiado estresado para resistir',
    story: 'la historia de la ola imposible',
    answer: 'No tengo que resistir para siempre. Solo surfear esta ola, unos minutos.',
  },
];

export function defuse(thought: string) {
  const t = thought
    .trim()
    .replace(/[.。]+$/, '')
    .replace(/^["«“]+|["»”]+$/g, '')
    .trim();
  return {
    noticing: `Estoy teniendo el pensamiento de que «${t}».`,
    mind: `Mi mente me está diciendo: «${t}». Gracias, mente.`,
    distance: `Es solo un pensamiento pasando, como una nube. No tengo que obedecerlo.`,
  };
}

export const VALUE_OPTIONS = [
  'Presencia',
  'Familia',
  'Amor y pareja',
  'Integridad',
  'Salud',
  'Libertad',
  'Autorrespeto',
  'Paz interior',
  'Honestidad',
  'Creatividad',
  'Espiritualidad',
  'Amistad',
  'Propósito',
  'Aprendizaje',
  'Ser un buen ejemplo',
  'Disciplina amable',
  'Naturaleza',
  'Servicio',
];

export const SELF_COMPASSION = [
  'Este es un momento difícil.',
  'Las caídas son parte de la recuperación de cualquier ser humano.',
  'Que pueda tratarme con la misma amabilidad que tendría con un buen amigo.',
];
