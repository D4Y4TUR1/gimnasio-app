// Saludos de fechas especiales. Se muestran una vez al abrir la app en esas fechas (y se pueden
// volver a ver con el 🎁 del encabezado). Los textos se editan aquí.

export type SaludoId = 'anio-nuevo' | 'fiestas-patrias' | 'navidad';

export type Saludo = {
  id: SaludoId;
  /** Identifica el saludo de ese año ("navidad-2026"): se muestra solo una vez por año. */
  clave: string;
  emoji: string;
  titulo: string;
  mensaje: string;
  /** Emojis de la animación de la tarjeta. */
  decoraciones: string[];
  efecto: 'caer' | 'subir';
};

type FechaEspecial = {
  id: SaludoId;
  mes: number; // 0 = enero
  /** Días del mes en que se muestra (por si ese día no se abre la app, p. ej. un feriado). */
  desde: number;
  hasta: number;
  contenido: (anio: number) => Omit<Saludo, 'id' | 'clave'>;
};

const FECHAS_ESPECIALES: FechaEspecial[] = [
  {
    id: 'anio-nuevo', mes: 0, desde: 1, hasta: 3,
    contenido: (anio) => ({
      emoji: '🎆',
      titulo: '¡Feliz Año Nuevo!',
      mensaje: `Que este ${anio} llegue lleno de salud, metas cumplidas y muchos nuevos miembros. ¡A darlo todo! 💪`,
      decoraciones: ['🎆', '🎉', '🥂', '✨'],
      efecto: 'caer',
    }),
  },
  {
    id: 'fiestas-patrias', mes: 6, desde: 28, hasta: 30,
    contenido: () => ({
      emoji: '🇵🇪',
      titulo: '¡Felices Fiestas Patrias!',
      mensaje: '¡Viva el Perú! Que estos días de fiesta te den descanso y energía para seguir entrenando con todo. 🇵🇪',
      decoraciones: ['🇵🇪', '🎉', '❤️', '🤍'],
      efecto: 'caer',
    }),
  },
  {
    id: 'navidad', mes: 11, desde: 24, hasta: 26,
    contenido: () => ({
      emoji: '🎄',
      titulo: '¡Feliz Navidad!',
      mensaje: 'Que estas fiestas estén llenas de paz, salud y alegría. ¡Gracias por ser parte del gimnasio! 🎁',
      decoraciones: ['🎄', '❄️', '🎁', '⭐'],
      efecto: 'caer',
    }),
  },
];

/** Saludo de ese día, o null si no es una fecha especial. */
export const saludoDelDia = (fecha: Date): Saludo | null => {
  const especial = FECHAS_ESPECIALES.find((f) => (
    f.mes === fecha.getMonth() && fecha.getDate() >= f.desde && fecha.getDate() <= f.hasta
  ));
  if (!especial) return null;
  const anio = fecha.getFullYear();
  return { id: especial.id, clave: `${especial.id}-${anio}`, ...especial.contenido(anio) };
};
