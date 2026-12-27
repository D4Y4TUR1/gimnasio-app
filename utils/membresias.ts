// Reglas de vencimiento de las membresías y cálculo de montos.
//
// La fecha de vencimiento se guarda como el ÚLTIMO día válido, a las 23:59:59.999.
// - Registro (y su edición) y renovación de una membresía vencida: el día de inicio cuenta como
//   día 1. Un plan de 30 días que empieza el 01/11 vence el 30/11;
//   un plan de 1 mes que empieza el 01/11 vence el 01/12 (mismo día del mes siguiente).
// - Renovación anticipada (membresía todavía activa): el plan se suma a continuación del
//   vencimiento actual. Por días: los días nuevos empiezan al día siguiente, así que se suman
//   completos. Por meses: el día original de vencimiento del miembro (`diaVencimiento`), N meses
//   después; si ese mes no lo tiene, su último día. Así un mes corto no lo corre para siempre:
//   día 29 → 28/02 → 29/03; día 30 → 28/02 (o 29/02 en año bisiesto) → 30/03; día 31 → 30/04
//   → 31/05.
// - Editar la última inscripción: si era una renovación, se calcula como renovación sobre el
//   vencimiento que había antes (anticipada o vencida, según la fecha nueva); si era el registro,
//   empieza en la fecha.
// - El día original es el del inicio del período (registro o renovación ya vencida) con planes
//   por meses, o el del nuevo vencimiento con planes por días.
// - Meses a fin de mes: si el mes destino es más corto, se usa su último día
//   (31/01 + 1 mes → 28/02; antes saltaba al 03/03).

/** Duración de un plan: en meses o en días. */
export type PlanDuracion = { meses?: number; dias?: number };

/** Plan tal como se guarda en la colección "planes". */
export type Plan = PlanDuracion & { id: string; descripcion: string; precio: number };

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const endOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Mismo día `months` meses después; si ese mes es más corto, su último día. */
export const addMonthsClamped = (date: Date, months: number): Date => {
  const lastDayOfTarget = new Date(date.getFullYear(), date.getMonth() + months + 1, 0).getDate();
  return new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), lastDayOfTarget));
};

/** La membresía sigue activa si su último día válido es hoy o después. */
export const estaActiva = (fechaVencimiento: Date, hoy = new Date()) =>
  startOfDay(fechaVencimiento) >= startOfDay(hoy);

/**
 * Vencimiento de una membresía que empieza en `inicio` (registro, su edición o renovación de una
 * membresía vencida). El día de inicio cuenta como día 1.
 */
export const calcularVencimiento = (inicio: Date, plan: PlanDuracion): Date => {
  let fin = startOfDay(inicio);
  if (plan.meses) fin = addMonthsClamped(fin, plan.meses);
  if (plan.dias) fin = addDays(fin, plan.dias - 1);
  return endOfDay(fin);
};

const esUltimoDiaDelMes = (date: Date) => addDays(date, 1).getDate() === 1;

const ultimoDiaDelMes = (year: number, month: number) => new Date(year, month + 1, 0);

/**
 * Nuevo vencimiento al renovar. Si la membresía sigue activa, el plan se suma a continuación
 * del vencimiento actual; si ya venció, empieza hoy. Con planes por meses, cae en `diaVencimiento`
 * (el día original del miembro) o, si ese mes es más corto, en su último día. Sin el día original
 * (cálculos de antes), un vencimiento a fin de mes sigue a fin de mes y si no, el mismo día.
 */
export const calcularVencimientoRenovacion = (
  vencimientoActual: Date,
  plan: PlanDuracion,
  hoy = new Date(),
  diaVencimiento?: number,
): Date => {
  if (!estaActiva(vencimientoActual, hoy)) return calcularVencimiento(hoy, plan);
  let fin = startOfDay(vencimientoActual);
  if (plan.meses) {
    const dia = diaVencimiento ?? (esUltimoDiaDelMes(fin) ? 31 : fin.getDate());
    const ultimo = ultimoDiaDelMes(fin.getFullYear(), fin.getMonth() + plan.meses);
    fin = new Date(ultimo.getFullYear(), ultimo.getMonth(), Math.min(dia, ultimo.getDate()));
  }
  if (plan.dias) fin = addDays(fin, plan.dias);
  return endOfDay(fin);
};

/** Vencimiento y día original de vencimiento que quedan al registrar o renovar. */
export type Vencimiento = { vence: Date; dia: number };

/** Al registrar (o empezar de nuevo): por meses, el día original es el del inicio. */
export const resultadoRegistro = (inicio: Date, plan: PlanDuracion): Vencimiento => {
  const vence = calcularVencimiento(inicio, plan);
  return { vence, dia: plan.dias ? vence.getDate() : inicio.getDate() };
};

/**
 * Al renovar: si seguía activa, el plan se suma a continuación y por meses se conserva el día
 * original; si ya había vencido, empieza de nuevo ese día (como un registro).
 */
export const resultadoRenovacion = (vencimientoActual: Date, plan: PlanDuracion, hoy: Date, diaVencimiento: number): Vencimiento => {
  if (!estaActiva(vencimientoActual, hoy)) return resultadoRegistro(hoy, plan);
  const vence = calcularVencimientoRenovacion(vencimientoActual, plan, hoy, diaVencimiento);
  return { vence, dia: plan.dias ? vence.getDate() : diaVencimiento };
};

/**
 * Día original de vencimiento de los miembros de antes (que no lo tienen guardado): el de su
 * vencimiento. Si cae a fin de mes (el cálculo de antes los llevaba a fin de mes después de un mes
 * corto) y se registraron un día 28 o después, el del registro: registrado el 30 → 31/03 → día 30;
 * registrado el 31 → 28/02 → día 31.
 */
export const inferirDiaVencimiento = (vencimiento: Date, fechaRegistro?: Date): number => {
  if (!esUltimoDiaDelMes(vencimiento)) return vencimiento.getDate();
  return fechaRegistro && fechaRegistro.getDate() >= 28 ? fechaRegistro.getDate() : vencimiento.getDate();
};

/** true si dos fechas caen el mismo día (sin importar la hora). */
export const mismoDia = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/** Lo que hace falta de cada inscripción para rehacer el historial de vencimientos. */
export type InscripcionHistorial = { fecha: Date; vencimientoAnterior?: Date | null; diaVencimientoAnterior?: number | null };

/**
 * Vencimiento (y día original) que tenía la membresía justo antes de la última inscripción (las
 * inscripciones, de la más antigua a la más reciente). null si la última es el registro (la
 * primera) o si no se puede saber.
 * - Las renovaciones nuevas lo guardan (`vencimientoAnterior`, `diaVencimientoAnterior`).
 * - Las de antes no: se rehace el historial con la duración del plan de cada inscripción
 *   (`duracionDe`), y solo se usa si termina exactamente en el vencimiento guardado. (Con planes
 *   por meses que terminan a fin de mes, dos vencimientos anteriores distintos pueden dar el mismo
 *   final; es raro y a lo sumo corre un día. Las renovaciones nuevas no dependen de esto.)
 */
export const vencimientoAntesDeLaUltima = <T extends InscripcionHistorial>(
  inscripciones: T[],
  duracionDe: (inscripcion: T) => PlanDuracion | undefined,
  vencimientoGuardado: Date,
): Vencimiento | null => {
  if (inscripciones.length < 2) return null;
  const ultima = inscripciones[inscripciones.length - 1];
  const conDia = (vence: Date): Vencimiento =>
    ({ vence, dia: ultima.diaVencimientoAnterior ?? inferirDiaVencimiento(vence, inscripciones[0].fecha) });
  if (ultima.vencimientoAnterior) return conDia(ultima.vencimientoAnterior);
  let vence: Date | null = null;
  for (const [i, inscripcion] of inscripciones.entries()) {
    const plan = duracionDe(inscripcion);
    if (!plan) return null;
    if (i === inscripciones.length - 1) {
      return vence && mismoDia(calcularVencimientoRenovacion(vence, plan, inscripcion.fecha), vencimientoGuardado) ? conDia(vence) : null;
    }
    vence = vence ? calcularVencimientoRenovacion(vence, plan, inscripcion.fecha) : calcularVencimiento(inscripcion.fecha, plan);
  }
  return null;
};

/**
 * Nuevo vencimiento al cambiar la fecha o el plan de la última inscripción. Si era una renovación
 * (se conoce el vencimiento anterior), se calcula como renovación con la fecha nueva: si la
 * membresía seguía activa ese día, el plan se suma a continuación (renovación anticipada, sin
 * perder los días que quedaban); si ya había vencido, empieza ese día. Si era el registro, empieza
 * en la fecha.
 */
export const vencimientoAlEditarUltima = (anterior: Vencimiento | null, fecha: Date, plan: PlanDuracion): Vencimiento =>
  (anterior ? resultadoRenovacion(anterior.vence, plan, fecha, anterior.dia) : resultadoRegistro(fecha, plan));

/** Suma de los montos de las inscripciones; un monto faltante o no numérico cuenta como 0. */
export const sumarMontos = (inscripciones: { monto?: unknown }[]) =>
  inscripciones.reduce((total, insc) => total + (Number(insc.monto) || 0), 0);

