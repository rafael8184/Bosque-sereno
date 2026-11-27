import type { FrictionItem } from '../types';

export const INTENTION_SUGGESTIONS = [
  'Dejar el celular fuera del cuarto al dormir',
  'Caminar 10 minutos',
  'Escribirle a alguien que quiero',
  'Tomar agua cada vez que me levante',
  'Pausa sin pantalla cada 90 minutos',
  'Apagar pantallas a las 10 PM',
  'Hacer el cierre nocturno',
  'Usar la laptop solo en espacios comunes',
];

export const WENT_WELL_SUGGESTIONS = [
  'Respeté mis barreras',
  'Pedí ayuda',
  'Me moví / hice ejercicio',
  'Dormí mejor',
  'Estuve presente con alguien',
  'Surfeé un impulso',
];

export const GRATITUDE_SUGGESTIONS = ['Mi salud', 'Una persona', 'Un momento de calma', 'Haber llegado hasta aquí', 'Algo pequeño de hoy'];

/** Fragmentos para construir la condición "Si…" */
export const IF_OPTIONS = {
  hora: ['Después de las 10 PM', 'Al despertar', 'De madrugada', 'En la tarde libre', 'Fin de semana'],
  lugar: ['En la cama', 'En el baño', 'En el escritorio', 'En el sofá', 'Solo en casa'],
  dispositivo: ['Con el celular', 'Con la laptop', 'Con la tablet', 'En redes sociales'],
};

export const THEN_SUGGESTIONS = [
  'Cierro la laptop, dejo el celular afuera y me acuesto a leer',
  'Salgo de la habitación y tomo un vaso de agua',
  'Abro el modo SOS y surfeo la ola',
  'Le escribo a mi compañero de rendición de cuentas',
  'Hago 20 sentadillas y me lavo la cara',
  'Pongo el celular a cargar en la cocina',
];

export const PLACE_OPTIONS = ['Dormitorio', 'Baño', 'Escritorio', 'Sofá / sala', 'Trabajo', 'Fuera de casa'];
export const DEVICE_OPTIONS = ['Celular', 'Laptop / PC', 'Tablet', 'TV'];
export const CRAVING_OPTIONS = ['Alivio del estrés', 'Escapar', 'Estimulación', 'Conexión', 'Dormir', 'Costumbre'];
export const EMOTION_EXTRA = ['Ansiedad', 'Tristeza', 'Estrés', 'Vergüenza', 'Euforia', 'Vacío'];

export const TRIGGER_TIMES = [
  { label: 'Mañana', hour: 9 },
  { label: 'Mediodía', hour: 13 },
  { label: 'Tarde', hour: 17 },
  { label: 'Noche', hour: 22 },
  { label: 'Madrugada', hour: 2 },
];

type FrictionSeed = Pick<FrictionItem, 'label' | 'category'>;

export const FRICTION_DEFAULTS: FrictionSeed[] = [
  { category: 'digital', label: 'DNS con filtro en el router o equipo (p. ej. CleanBrowsing u OpenDNS FamilyShield)' },
  { category: 'digital', label: 'Bloqueador de contenido en navegador y celular' },
  { category: 'digital', label: 'Modo escala de grises en el celular por la noche' },
  { category: 'digital', label: 'Navegación privada / incógnito desactivada o limitada' },
  { category: 'digital', label: 'Quitar apps y cuentas que funcionan como puerta de entrada' },
  { category: 'digital', label: 'Dejar de seguir cuentas que me disparan' },
  { category: 'fisico', label: 'Cargar el celular fuera del dormitorio' },
  { category: 'fisico', label: 'Sin pantallas en la cama ni en el baño' },
  { category: 'fisico', label: 'Laptop solo en espacios compartidos o con la puerta abierta' },
  { category: 'fisico', label: 'Despertador analógico (no usar el celular)' },
  { category: 'social', label: 'Tener un compañero de rendición de cuentas' },
  { category: 'social', label: 'Asistir a un grupo de apoyo (presencial o en línea)' },
  { category: 'rutina', label: 'Hora fija para apagar pantallas' },
  { category: 'rutina', label: 'Plan Si–Entonces para mi hora de mayor riesgo' },
  { category: 'rutina', label: 'Movimiento físico diario (aunque sean 10 minutos)' },
];

export const FRICTION_CATEGORY_LABEL: Record<FrictionItem['category'], string> = {
  digital: 'Digital',
  fisico: 'Físico',
  social: 'Apoyo',
  rutina: 'Rutina',
};

export const BARRIER_SUGGESTIONS = [
  'Cargar el celular fuera del dormitorio',
  'Instalar un bloqueador hoy',
  'Laptop solo con la puerta abierta',
  'Apagar el wifi a las 11 PM',
  'Avisarle a alguien de confianza',
  'No llevar el celular al baño',
];

export const PERMISSION_SUGGESTIONS = [
  'Solo voy a mirar un segundo',
  'Me lo merezco',
  'Ya da igual',
  'Nadie se va a enterar',
  'Es la última vez',
  'No pensé, fue automático',
];
