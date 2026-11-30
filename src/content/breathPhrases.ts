/**
 * Frases que aparecen suavemente bajo el círculo de respiración.
 * Inspiradas en: ACT (aceptación y compromiso), DBT (terapia dialéctica: aceptación radical,
 * tolerancia al malestar), Logoterapia (sentido, Viktor Frankl), CFT (terapia centrada en la
 * compasión), MBRP (mindfulness para prevenir recaídas) y psicología positiva (gratitud).
 * Redacción original, en primera persona, para leer mientras se respira.
 */
export interface BreathPhrase {
  text: string;
  source: 'ACT' | 'DBT' | 'Logoterapia' | 'CFT' | 'Mindfulness' | 'Gratitud';
}

export const BREATH_PHRASES: BreathPhrase[] = [
  // Gratitud
  { text: 'Agradezco este aliento que entra sin que yo se lo pida.', source: 'Gratitud' },
  { text: 'Agradezco a mi cuerpo, que sigue cuidándome incluso ahora.', source: 'Gratitud' },
  { text: 'Agradezco haber elegido detenerme en lugar de reaccionar.', source: 'Gratitud' },
  { text: 'Agradezco las personas que me esperan al otro lado de esta ola.', source: 'Gratitud' },
  { text: 'Agradezco este momento de pausa: es un regalo que me hago.', source: 'Gratitud' },
  { text: 'Agradezco cada día libre que ya viví. Siguen siendo míos.', source: 'Gratitud' },
  // ACT
  { text: 'Hago espacio para lo que siento. No necesito que se vaya para estar bien.', source: 'ACT' },
  { text: 'Soy el cielo; el impulso es solo una nube que pasa.', source: 'ACT' },
  { text: 'Noto el pensamiento… y elijo hacia dónde camino.', source: 'ACT' },
  { text: 'Puedo sentir esto y, aun así, actuar según lo que valoro.', source: 'ACT' },
  { text: 'Este malestar es el precio de una vida que me importa.', source: 'ACT' },
  { text: 'Vuelvo al presente: los pies en el suelo, el aire en el pecho.', source: 'ACT' },
  { text: 'Mi mente habla; yo escucho sin obedecer.', source: 'ACT' },
  // DBT
  { text: 'Acepto radicalmente este momento tal como es. Desde aquí, elijo.', source: 'DBT' },
  { text: 'Puedo tolerar esto. Ya he tolerado cosas más difíciles.', source: 'DBT' },
  { text: 'Esto también va a pasar. Todo lo que sube, baja.', source: 'DBT' },
  { text: 'Hago lo opuesto a lo que pide el impulso: me suavizo, me quedo.', source: 'DBT' },
  { text: 'Mente sabia: la emoción y la razón, juntas, respirando.', source: 'DBT' },
  { text: 'Un momento a la vez. Solo este momento.', source: 'DBT' },
  // Logoterapia
  { text: 'Entre el impulso y mi respuesta hay un espacio. En ese espacio está mi libertad.', source: 'Logoterapia' },
  { text: '¿Para quién quiero estar entero hoy?', source: 'Logoterapia' },
  { text: 'Mi vida tiene un sentido que vale más que este alivio de un minuto.', source: 'Logoterapia' },
  { text: 'Aun aquí puedo elegir mi actitud. Esa elección es mía.', source: 'Logoterapia' },
  { text: 'Quien tiene un porqué puede soportar casi cualquier cómo.', source: 'Logoterapia' },
  { text: 'Este momento difícil también puede tener sentido: me está haciendo libre.', source: 'Logoterapia' },
  // CFT
  { text: 'Me hablo como le hablaría a alguien que quiero.', source: 'CFT' },
  { text: 'Que pueda ser amable conmigo en este momento.', source: 'CFT' },
  { text: 'No elegí tener este cerebro, pero sí elijo cuidarlo.', source: 'CFT' },
  { text: 'Mi parte sabia y cálida está aquí, acompañándome.', source: 'CFT' },
  { text: 'Merezco calma, no castigo.', source: 'CFT' },
  { text: 'Muchas personas sienten esto ahora mismo. No estoy solo.', source: 'CFT' },
  // Mindfulness (MBRP)
  { text: 'Observo la sensación: dónde está, cómo cambia, cómo se suaviza.', source: 'Mindfulness' },
  { text: 'Inhalo calma. Exhalo prisa.', source: 'Mindfulness' },
  { text: 'Solo esta respiración. Y luego, la siguiente.', source: 'Mindfulness' },
  { text: 'El aire entra fresco y sale tibio. Estoy aquí.', source: 'Mindfulness' },
  { text: 'No tengo que hacer nada más que respirar.', source: 'Mindfulness' },
];
