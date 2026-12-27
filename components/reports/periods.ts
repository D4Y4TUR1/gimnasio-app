// Agrupación de los gráficos de reportes por período (día, semana, mes, trimestre o año).
// La agrupación se elige según el largo del rango para que el eje X no tenga demasiados puntos,
// y se generan todos los períodos del rango (también los que no tienen datos) para que
// el eje X represente el tiempo de forma continua.

export type Granularity = 'day' | 'week' | 'month' | 'quarter' | 'year';

export type Period = {
  key: string;
  /** Etiqueta corta del eje X: "05/11", "nov 2026", "T4 2026" o "2026". */
  label: string;
  /** Descripción completa para el detalle al tocar el gráfico: "Semana del 03/11 al 09/11/2026". */
  detail: string;
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DAY_MS = 24 * 60 * 60 * 1000;

const pad2 = (n: number) => String(n).padStart(2, '0');

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const isSameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/**
 * Mismo día N meses atrás. Si ese mes es más corto, se usa su último día
 * (31/05 → 28/02); new Date() sin ajustar saltaría al 03/03.
 */
export const monthsAgo = (date: Date, months: number) => {
  const lastDayOfTarget = new Date(date.getFullYear(), date.getMonth() - months + 1, 0).getDate();
  return new Date(date.getFullYear(), date.getMonth() - months, Math.min(date.getDate(), lastDayOfTarget));
};

/** Días calendario del rango, contando el primero y el último. */
export const countDays = (start: Date, end: Date) =>
  Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / DAY_MS) + 1;

/** Elige la agrupación para que el gráfico tenga como máximo unos 25-31 puntos. */
export const getGranularity = (start: Date, end: Date): Granularity => {
  const days = countDays(start, end);
  if (days <= 31) return 'day'; // hasta 31 puntos
  if (days <= 183) return 'week'; // hasta 27 semanas (6 meses)
  if (days <= 731) return 'month'; // hasta 25 meses (2 años)
  if (days <= 6 * 366) return 'quarter'; // hasta 25 trimestres (6 años)
  return 'year';
};

/** Título del gráfico según la agrupación ("Ingresos Diarios", "Inscripciones Diarias", ...). */
export const granularityTitle = (granularity: Granularity, gender: 'm' | 'f') => {
  switch (granularity) {
    case 'day': return gender === 'f' ? 'Diarias' : 'Diarios';
    case 'week': return 'Semanales';
    case 'month': return 'Mensuales';
    case 'quarter': return 'Trimestrales';
    case 'year': return 'Anuales';
  }
};

/** Inicio del período que contiene la fecha (las semanas empiezan el lunes). */
const periodStart = (date: Date, granularity: Granularity): Date => {
  const d = startOfDay(date);
  switch (granularity) {
    case 'day': return d;
    case 'week': return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    case 'month': return new Date(d.getFullYear(), d.getMonth(), 1);
    case 'quarter': return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
    case 'year': return new Date(d.getFullYear(), 0, 1);
  }
};

const nextPeriod = (start: Date, granularity: Granularity): Date => {
  switch (granularity) {
    case 'day': return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    case 'week': return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    case 'month': return new Date(start.getFullYear(), start.getMonth() + 1, 1);
    case 'quarter': return new Date(start.getFullYear(), start.getMonth() + 3, 1);
    case 'year': return new Date(start.getFullYear() + 1, 0, 1);
  }
};

/** Clave del período que contiene la fecha (AAAA-MM-DD de su inicio). */
export const periodKey = (date: Date, granularity: Granularity): string => {
  const p = periodStart(date, granularity);
  return `${p.getFullYear()}-${pad2(p.getMonth() + 1)}-${pad2(p.getDate())}`;
};

const periodLabel = (start: Date, granularity: Granularity, rangeStart: Date): string => {
  switch (granularity) {
    case 'day':
      return `${pad2(start.getDate())}/${pad2(start.getMonth() + 1)}`;
    case 'week': {
      // La primera semana puede empezar antes del rango: se rotula con el primer día del rango.
      const from = start < rangeStart ? rangeStart : start;
      return `${pad2(from.getDate())}/${pad2(from.getMonth() + 1)}`;
    }
    case 'month':
      return `${MESES[start.getMonth()]} ${start.getFullYear()}`;
    case 'quarter':
      return `T${Math.floor(start.getMonth() / 3) + 1} ${start.getFullYear()}`;
    case 'year':
      return String(start.getFullYear());
  }
};

const fechaCorta = (date: Date) => `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
const fechaLarga = (date: Date) => `${fechaCorta(date)}/${date.getFullYear()}`;

/** "03/11 al 09/11/2026"; con los dos años si cruza de año ("29/12/2025 al 04/01/2026"). */
const rangoFechas = (desde: Date, hasta: Date) =>
  desde.getFullYear() === hasta.getFullYear()
    ? `${fechaCorta(desde)} al ${fechaLarga(hasta)}`
    : `${fechaLarga(desde)} al ${fechaLarga(hasta)}`;

/**
 * Descripción completa del período. Si el rango elegido corta el período (p. ej. empieza a mitad
 * de mes), se indican los días que sí entran.
 */
const periodDetail = (start: Date, granularity: Granularity, rangeStart: Date, rangeEnd: Date): string => {
  const next = nextPeriod(start, granularity);
  const lastDay = new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1);
  const desde = start < rangeStart ? rangeStart : start;
  const hasta = lastDay > rangeEnd ? rangeEnd : lastDay;
  const parcial = desde > start || hasta < lastDay;
  const conRango = (base: string) => (parcial ? `${base}, del ${rangoFechas(desde, hasta)}` : base);
  switch (granularity) {
    case 'day':
      return `${DIAS[start.getDay()]} ${fechaLarga(start)}`;
    case 'week':
      return `Semana del ${rangoFechas(desde, hasta)}`;
    case 'month':
      return conRango(`${MESES_LARGOS[start.getMonth()]} ${start.getFullYear()}`);
    case 'quarter': {
      const primerMes = start.getMonth();
      return conRango(`T${Math.floor(primerMes / 3) + 1} ${start.getFullYear()} (${MESES[primerMes]} – ${MESES[primerMes + 2]})`);
    }
    case 'year':
      return conRango(String(start.getFullYear()));
  }
};

/** Todos los períodos entre start y end, en orden, incluidos los que no tienen datos. */
export const buildPeriods = (start: Date, end: Date, granularity: Granularity): Period[] => {
  const periods: Period[] = [];
  const rangeStart = startOfDay(start);
  const rangeEnd = startOfDay(end);
  for (let p = periodStart(start, granularity); p <= end; p = nextPeriod(p, granularity)) {
    periods.push({
      key: periodKey(p, granularity),
      label: periodLabel(p, granularity, rangeStart),
      detail: periodDetail(p, granularity, rangeStart, rangeEnd),
    });
  }
  return periods;
};
