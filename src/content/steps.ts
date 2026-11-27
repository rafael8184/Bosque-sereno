export interface StepContent {
  n: number;
  name: string;
  principle: string;
  phrase: string;
  meaning: string;
  adhd: string;
  practice: string;
  questions: string[];
}

/**
 * Los 12 Pasos, redactados de forma original y adaptados a la recuperación
 * de la conducta compulsiva con la pornografía. "Poder Superior" se entiende
 * de forma amplia: Dios, la vida, la comunidad, la naturaleza o los propios valores.
 */
export const STEPS: StepContent[] = [
  {
    n: 1,
    name: 'Reconocer',
    principle: 'Honestidad',
    phrase:
      'Reconozco que, con mis propias fuerzas, perdí el control sobre la pornografía y que esto ha vuelto mi vida difícil de manejar.',
    meaning:
      'Este paso rompe la negación y la ilusión de control ("puedo dejarlo cuando quiera"). Reconocer el patrón no es debilidad: son datos. Ocultar y justificar consume mucha energía y alimenta la vergüenza, que a su vez empuja a consumir más.',
    adhd:
      'El cerebro con TDAH busca dopamina rápida y le cuesta frenar. No es falta de carácter: es un sistema de recompensa que necesita apoyos externos.',
    practice:
      'Escribe tres momentos concretos en los que intentaste parar solo con fuerza de voluntad y qué pasó. Sin juicio, como un científico que observa.',
    questions: [
      '¿Qué me ha costado este hábito (tiempo, energía, relaciones, autoestima)?',
      '¿Qué frases me digo para minimizarlo?',
      '¿Qué siento en el cuerpo al escribir "perdí el control"?',
    ],
  },
  {
    n: 2,
    name: 'Esperanza',
    principle: 'Esperanza',
    phrase:
      'Llego a creer que algo más grande que mi impulso —un Poder Superior, mis valores, la comunidad o la vida misma— puede devolverme la claridad.',
    meaning:
      'La recuperación es posible: los circuitos de recompensa se recalibran con semanas y meses de práctica (neuroplasticidad). Este paso trata de recuperar la esperanza y la autoeficacia. El "Poder Superior" puede ser lo que tenga sentido para ti.',
    adhd:
      'Las metas lejanas paralizan. La esperanza aquí es concreta: hoy, y quizás solo la próxima hora.',
    practice:
      'Escribe qué o quién representa para ti esa fuerza mayor: una persona que admiras, una idea, un lugar, tu "yo" del futuro.',
    questions: [
      '¿En qué momentos de mi vida he logrado cambiar algo difícil?',
      '¿Qué me da sentido más allá del placer inmediato?',
      '¿Quién podría acompañarme en este camino?',
    ],
  },
  {
    n: 3,
    name: 'Decidir',
    principle: 'Entrega',
    phrase: 'Decido poner mi voluntad y mi vida al cuidado de esa fuerza mayor y de mis valores, un día a la vez.',
    meaning:
      'Es pasar de la lucha contra el impulso a la dirección valiosa (compromiso en ACT). Soltar el control no es rendirse a la adicción: es dejar de pelear solo y elegir cada mañana hacia dónde caminar.',
    adhd: 'Una decisión diaria, pequeña y repetida, funciona mejor que una gran promesa. El ritual matutino es este paso en acción.',
    practice: 'Escribe tu propia frase de decisión, corta, para repetirla cada mañana.',
    questions: [
      '¿Qué significa para mí "soltar el control"?',
      '¿Qué me da miedo de entregar este hábito?',
      '¿Cómo sería un día guiado por mis valores?',
    ],
  },
  {
    n: 4,
    name: 'Inventario',
    principle: 'Valentía',
    phrase: 'Hago un inventario honesto y sin miedo de mí mismo: mis heridas, mis patrones y también mis fortalezas.',
    meaning:
      'Es un análisis profundo de qué alimenta la conducta: resentimientos, miedos, heridas y disparadores históricos. En terapia cognitivo-conductual se parece a entender "el mapa" del problema. Incluir fortalezas evita caer en la espiral de vergüenza.',
    adhd: 'No hace falta hacerlo todo de una vez. Tres renglones hoy cuentan. Vuelve cuando quieras.',
    practice: 'Haz tres listas cortas: Resentimientos · Miedos · Fortalezas. Empieza con tres de cada una.',
    questions: [
      '¿Qué situaciones de mi historia se repiten antes de consumir?',
      '¿Qué miedos estoy intentando anestesiar?',
      '¿Qué fortalezas me han sostenido hasta hoy?',
    ],
  },
  {
    n: 5,
    name: 'Compartir',
    principle: 'Integridad',
    phrase: 'Admito ante mí mismo, ante mi Poder Superior y ante otra persona de confianza la naturaleza exacta de mis errores.',
    meaning:
      'El secreto alimenta la vergüenza y la vergüenza alimenta la adicción. Contarlo en un espacio seguro (terapeuta, padrino, grupo) reduce su carga emocional y crea conexión, el antídoto natural del aislamiento.',
    adhd: 'Elige a la persona y el momento con anticipación. Una fecha concreta evita la postergación.',
    practice: 'Identifica a una persona segura. Escribe qué te gustaría contarle y cuándo podrías hacerlo.',
    questions: ['¿Quién es una persona segura para mí?', '¿Qué es lo que más me cuesta decir en voz alta?', '¿Qué creo que pasaría si lo compartiera?'],
  },
  {
    n: 6,
    name: 'Disposición',
    principle: 'Apertura',
    phrase: 'Estoy dispuesto a dejar ir los patrones de carácter que alimentan mi adicción.',
    meaning:
      'Disposición es abrirse a la incomodidad del cambio. Patrones como aislarse, evadir, la impaciencia o el perfeccionismo suelen preparar el terreno para el consumo. No se trata de odiarlos sino de verlos con claridad.',
    adhd: 'Trabaja un solo patrón a la vez. Ponle un nombre simpático para reconocerlo rápido ("el ermitaño", "el apurado").',
    practice: 'Elige un patrón y escribe cómo te ha servido (qué te protege) y cómo te lastima.',
    questions: ['¿Qué patrón aparece justo antes de un impulso?', '¿Qué gano al mantenerlo?', '¿Qué ganaría al soltarlo?'],
  },
  {
    n: 7,
    name: 'Humildad',
    principle: 'Humildad',
    phrase: 'Con humildad, pido ayuda para transformar esos patrones, aceptando que soy un ser humano en proceso.',
    meaning:
      'Humildad no es autodesprecio: es aceptar los propios límites con amabilidad. La investigación sobre autocompasión muestra que tratarse con amabilidad reduce las recaídas mucho más que la autocrítica dura.',
    adhd: 'Tu cerebro ya recibe mucha crítica. La amabilidad no es "ser blando": es lo que permite volver a intentarlo.',
    practice: 'Escribe una frase de autocompasión para tus días difíciles, como se la dirías a un amigo.',
    questions: ['¿Cómo me hablo cuando fallo?', '¿Cómo le hablaría a un amigo en mi lugar?', '¿Qué ayuda concreta puedo pedir esta semana?'],
  },
  {
    n: 8,
    name: 'Lista de daños',
    principle: 'Responsabilidad',
    phrase: 'Hago una lista de las personas a quienes he dañado —incluyéndome a mí— y me dispongo a reparar.',
    meaning:
      'Responsabilidad sin culpa tóxica. Esta conducta suele afectar la intimidad, la confianza, el tiempo y la presencia con los demás. Incluirte en la lista es clave: también te has quitado descanso, autoestima y oportunidades.',
    adhd: 'Haz la lista por áreas (pareja, familia, trabajo, yo) para no abrumarte.',
    practice: 'Escribe las personas o áreas afectadas y, en una línea, cómo se vieron afectadas.',
    questions: ['¿A quién he afectado, aunque no lo sepa?', '¿Cómo me he afectado a mí mismo?', '¿Qué me impide estar dispuesto a reparar?'],
  },
  {
    n: 9,
    name: 'Reparar',
    principle: 'Amor en acción',
    phrase: 'Reparo directamente el daño causado siempre que sea posible, excepto cuando hacerlo dañaría a otros.',
    meaning:
      'Reparar restaura la coherencia con tus valores. Las "reparaciones vivas" —cambiar la conducta de forma sostenida— valen tanto como las palabras. Antes de revelaciones delicadas (por ejemplo, a la pareja) conviene consultarlo con un terapeuta o padrino.',
    adhd: 'Empieza por una reparación pequeña y concreta, con fecha.',
    practice: 'Elige una reparación pequeña (incluida una contigo: dormir bien, retomar un pasatiempo) y escribe cuándo la harás.',
    questions: ['¿Qué reparación pequeña puedo hacer esta semana?', '¿Qué reparación viva estoy haciendo ya?', '¿Con quién debo consultarlo antes?'],
  },
  {
    n: 10,
    name: 'Inventario diario',
    principle: 'Perseverancia',
    phrase: 'Continúo haciendo mi inventario personal y, cuando me equivoco, lo admito rápidamente.',
    meaning:
      'El automonitoreo diario es una de las herramientas con más evidencia para cambiar hábitos. Es justo el cierre nocturno de esta app: breve, honesto y sin culpa. Admitir rápido evita que un error se convierta en una espiral.',
    adhd: 'Dos minutos cada noche. Si lo olvidas, no pasa nada: retómalo mañana.',
    practice: 'Haz el cierre nocturno hoy. Si puedes, siete noches seguidas (o las que puedas).',
    questions: ['¿Qué hice bien hoy?', '¿Dónde actué en piloto automático?', '¿Qué quiero hacer distinto mañana?'],
  },
  {
    n: 11,
    name: 'Conexión',
    principle: 'Conciencia',
    phrase: 'Busco, mediante la oración, la meditación o el mindfulness, mejorar mi contacto consciente con lo que me da sentido.',
    meaning:
      'La prevención de recaídas basada en mindfulness (MBRP) reduce la reactividad ante los impulsos y mejora la regulación de la atención, algo especialmente útil con TDAH. Cinco minutos al día son suficientes para empezar.',
    adhd: 'Medita en movimiento si quedarte quieto te cuesta: caminar despacio prestando atención también cuenta.',
    practice: 'Haz 5 minutos de respiración, oración o caminata consciente hoy. Anota cómo te sentiste.',
    questions: ['¿Cuándo me siento más conectado y en paz?', '¿Qué práctica breve podría sostener?', '¿Qué noto en mí después de practicar?'],
  },
  {
    n: 12,
    name: 'Servicio',
    principle: 'Servicio',
    phrase:
      'Habiendo despertado gracias a estos pasos, llevo este mensaje a otros y practico estos principios en todos los aspectos de mi vida.',
    meaning:
      'Ayudar a otros fortalece la propia recuperación (el llamado principio del "ayudante"). La recuperación deja de ser algo que haces y pasa a ser parte de quién eres.',
    adhd: 'El servicio también puede ser pequeño: un mensaje de ánimo, compartir en un grupo, escuchar.',
    practice: 'Piensa en una forma concreta de servir esta semana y escríbela.',
    questions: ['¿Cómo puedo apoyar a alguien que está empezando?', '¿Qué principio quiero llevar a mi trabajo y a mi familia?', '¿Quién soy ahora, comparado con el día 1?'],
  },
];

export const SUPPORT_GROUPS =
  'Existen grupos de 12 pasos específicos para esta adicción, como Sexólicos Anónimos (SA), Adictos al Sexo Anónimos (SAA) o Adictos al Sexo y al Amor Anónimos (SLAA), con reuniones en español presenciales y en línea.';
