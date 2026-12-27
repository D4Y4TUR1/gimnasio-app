// Temas del mes: además del modo claro u oscuro, cada mes tiene su propio tema (Navidad en
// diciembre, Fiestas Patrias en julio, Día de los Muertos en noviembre...). El tema cambia el color principal
// de la app y agrega adornos: un emoji junto al título, una franja de colores bajo el encabezado
// y una "lluvia" animada de emojis al abrir la app (components/ui/EfectoTema.tsx).

export type TemaMesId =
  | 'anio-nuevo' | 'san-valentin' | 'mes-mujer' | 'otono' | 'mes-mama' | 'dia-padre'
  | 'fiestas-patrias' | 'invierno' | 'primavera' | 'halloween' | 'dia-muertos' | 'navidad';

export type TemaMes = {
  id: TemaMesId;
  /** Mes en que se activa solo (0 = enero … 11 = diciembre). */
  mes: number;
  nombre: string;
  /** Adorno junto al título de cada pantalla. */
  emoji: string;
  /** Frase del menú lateral. */
  frase: string;
  /** Color principal (botones, filtros, enlaces) en modo claro y en modo oscuro. */
  primario: { claro: string; oscuro: string };
  /** Franja de colores bajo el encabezado: un segmento por color, todos del mismo ancho. */
  franja: string[];
  /** Emojis de la animación al abrir la app. */
  decoraciones: string[];
  /** La animación cae (nieve, hojas, confeti) o sube (corazones, burbujas). */
  efecto: 'caer' | 'subir';
};

const repetir = (colores: string[], veces: number) => Array.from({ length: veces }, () => colores).flat();

/** Un tema por mes, en orden de enero a diciembre. */
export const TEMAS_MES: readonly TemaMes[] = [
  {
    id: 'anio-nuevo', mes: 0, nombre: 'Año Nuevo y verano', emoji: '🎉',
    frase: '¡Año nuevo, metas nuevas! A darlo todo este verano ☀️',
    primario: { claro: '#0277bd', oscuro: '#2196f3' },
    franja: repetir(['#f44336', '#ffeb3b', '#4caf50', '#2196f3', '#9c27b0'], 4),
    decoraciones: ['🎉', '🎊', '✨', '☀️'], efecto: 'caer',
  },
  {
    id: 'san-valentin', mes: 1, nombre: 'San Valentín', emoji: '💘',
    frase: 'Mes del amor… ¡y del amor propio! 💪',
    primario: { claro: '#d81b60', oscuro: '#ec407a' },
    franja: repetir(['#d81b60', '#f8bbd0'], 10),
    decoraciones: ['❤️', '💕', '💖', '💗'], efecto: 'subir',
  },
  {
    id: 'mes-mujer', mes: 2, nombre: 'Mes de la Mujer', emoji: '💜',
    frase: 'Mujeres fuertes, mujeres que entrenan 💜',
    primario: { claro: '#6a1b9a', oscuro: '#ab47bc' },
    franja: repetir(['#6a1b9a', '#ce93d8'], 10),
    decoraciones: ['💜', '🌷', '✨', '💪'], efecto: 'subir',
  },
  {
    id: 'otono', mes: 3, nombre: 'Otoño', emoji: '🍂',
    frase: 'Cambia la estación, no la constancia 🍂',
    primario: { claro: '#8d4b1e', oscuro: '#c77b3f' },
    franja: repetir(['#8d4b1e', '#ff8f00', '#bf360c'], 7),
    decoraciones: ['🍂', '🍁', '🍃'], efecto: 'caer',
  },
  {
    id: 'mes-mama', mes: 4, nombre: 'Mes de Mamá', emoji: '💐',
    frase: 'Mamás que cargan bolsas, hijos… ¡y ahora también pesas! 💐💪',
    primario: { claro: '#ad1457', oscuro: '#e05a8a' },
    franja: repetir(['#ad1457', '#f8bbd0', '#81c784'], 7),
    decoraciones: ['💐', '🌸', '🌷', '💖'], efecto: 'caer',
  },
  {
    id: 'dia-padre', mes: 5, nombre: 'Día del Padre', emoji: '👔',
    frase: 'Para los papás que entrenan para ser unos papacitos 😎💪',
    primario: { claro: '#00838f', oscuro: '#0097a7' },
    franja: repetir(['#00838f', '#0d47a1'], 10),
    decoraciones: ['👔', '💙', '🏆', '💪'], efecto: 'subir',
  },
  {
    id: 'fiestas-patrias', mes: 6, nombre: 'Fiestas Patrias', emoji: '🇵🇪',
    frase: '¡Arriba Perú… y arriba esas pesas! Que el anticucho no te gane 🇵🇪',
    primario: { claro: '#c62828', oscuro: '#e53935' },
    // Las tres bandas de la bandera del Perú.
    franja: ['#d91023', '#ffffff', '#d91023'],
    decoraciones: ['🇵🇪', '🎉', '❤️', '🤍'], efecto: 'caer',
  },
  {
    // Agosto es el mes más frío en Lima.
    id: 'invierno', mes: 7, nombre: 'Invierno', emoji: '🥶',
    frase: '¿Frío? Unas sentadillas y se te quita 🔥',
    primario: { claro: '#455a64', oscuro: '#78909c' },
    franja: repetir(['#455a64', '#81d4fa', '#eceff1'], 7),
    decoraciones: ['❄️', '🧣', '🥶', '☕'], efecto: 'caer',
  },
  {
    id: 'primavera', mes: 8, nombre: 'Primavera', emoji: '🌸',
    frase: 'Florece cada día un poco más fuerte 🌸',
    primario: { claro: '#4f7f2a', oscuro: '#689f38' },
    franja: repetir(['#f06292', '#ffd54f', '#81c784'], 7),
    decoraciones: ['🌸', '🌼', '🦋', '🌷'], efecto: 'subir',
  },
  {
    id: 'halloween', mes: 9, nombre: 'Halloween', emoji: '🎃',
    frase: 'Lo único que asusta es saltarse el entrenamiento 🎃',
    primario: { claro: '#c75000', oscuro: '#e65100' },
    franja: repetir(['#e65100', '#212121'], 10),
    decoraciones: ['🎃', '🦇', '👻', '🕸️'], efecto: 'caer',
  },
  {
    id: 'dia-muertos', mes: 10, nombre: 'Día de los Muertos', emoji: '💀',
    frase: 'Aquí lo único que se muere son las excusas 💀',
    primario: { claro: '#283593', oscuro: '#5c6bc0' },
    // Colores del papel picado.
    franja: repetir(['#e91e63', '#ff9800', '#9c27b0', '#00bcd4', '#ffeb3b'], 4),
    decoraciones: ['💀', '🕯️', '🌼', '🌺'], efecto: 'caer',
  },
  {
    id: 'navidad', mes: 11, nombre: 'Navidad', emoji: '🎄',
    frase: 'Entrena con espíritu navideño… que el panetón no se quema solo 🎅',
    primario: { claro: '#2e7d32', oscuro: '#43a047' },
    franja: repetir(['#c62828', '#2e7d32'], 10),
    decoraciones: ['❄️', '⭐', '🎁', '❄️', '🎄'], efecto: 'caer',
  },
];

/** "auto": el tema del mes actual; "ninguno": solo modo claro/oscuro; o un tema fijo. */
export type PreferenciaTemaMes = 'auto' | 'ninguno' | TemaMesId;

export const PREFERENCIA_TEMA_PREDETERMINADA: PreferenciaTemaMes = 'auto';

/** Lo guardado en AsyncStorage; si no es válido, "auto". */
export const leerPreferenciaTemaMes = (texto: string | null): PreferenciaTemaMes => {
  if (texto === 'auto' || texto === 'ninguno') return texto;
  return TEMAS_MES.find((tema) => tema.id === texto)?.id ?? PREFERENCIA_TEMA_PREDETERMINADA;
};

export const temaDelMes = (fecha: Date): TemaMes => TEMAS_MES[fecha.getMonth()];

/** Tema que corresponde mostrar según la preferencia y la fecha (null = ninguno). */
export const resolverTemaMes = (preferencia: PreferenciaTemaMes, fecha: Date): TemaMes | null => {
  if (preferencia === 'ninguno') return null;
  if (preferencia === 'auto') return temaDelMes(fecha);
  return TEMAS_MES.find((tema) => tema.id === preferencia) ?? temaDelMes(fecha);
};
