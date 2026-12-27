// Lectura segura de los documentos de la colección "miembros".
//
// Un miembro sin nombre, sin fecha de vencimiento o con alguna inscripción sin fecha
// se aparta como "incompleto": no se muestra ni se usa en cálculos. Así el resto del
// código puede asumir que las fechas son válidas. Los incompletos nunca se descartan
// ni se reescriben desde la app (editar reescribe el arreglo completo de inscripciones),
// por lo que no se pierde ningún dato: se corrigen desde la consola de Firebase.

import {
  inferirDiaVencimiento,
  type Plan,
  type PlanDuracion,
  vencimientoAlEditarUltima,
  vencimientoAntesDeLaUltima,
} from './membresias.ts';

type DocLike = { id: string; data: () => Record<string, any> };

export type Inscripcion = {
  fecha: Date;
  monto?: number;
  planDescripcion?: string;
  [campo: string]: any;
};

export type Miembro = {
  id: string;
  nombre: string;
  fechaVencimiento: Date;
  inscripciones: Inscripcion[];
  horaNotificacion?: string;
  /** Archivado en lugar de borrado: no se muestra en la lista ni recibe recordatorios. */
  archivado: boolean;
  [campo: string]: any;
};

export type MiembroIncompleto = { id: string; nombre: string; motivo: string };

/** Convierte un Timestamp de Firestore (o una fecha) en Date; null si no es una fecha válida. */
export const toDateOrNull = (value: unknown): Date | null => {
  const date = value instanceof Date
    ? value
    : value && typeof (value as { toDate?: unknown }).toDate === 'function'
      ? (value as { toDate: () => unknown }).toDate()
      : null;
  return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
};

const parseMiembro = (doc: DocLike): { miembro: Miembro } | { incompleto: MiembroIncompleto } => {
  const data = doc.data();
  const tieneNombre = typeof data.nombre === 'string' && data.nombre.trim() !== '';
  const nombre = tieneNombre ? data.nombre : `(sin nombre, id ${doc.id})`;
  const incompleto = (motivo: string) => ({ incompleto: { id: doc.id, nombre, motivo } });

  if (!tieneNombre) return incompleto('sin nombre');

  const fechaVencimiento = toDateOrNull(data.fechaVencimiento);
  if (!fechaVencimiento) return incompleto('sin fecha de vencimiento');

  const inscripciones: Inscripcion[] = [];
  for (const insc of Array.isArray(data.inscripciones) ? data.inscripciones : []) {
    const fecha = toDateOrNull(insc?.fecha);
    if (!fecha) return incompleto('tiene una inscripción sin fecha');
    inscripciones.push({ ...insc, fecha });
  }

  // Los documentos antiguos no tienen el campo "archivado": cuentan como no archivados.
  const archivado = data.archivado === true;
  return { miembro: { ...data, id: doc.id, nombre, fechaVencimiento, inscripciones, archivado } };
};

/** Separa los miembros válidos de los que tienen datos incompletos. */
export const parseMiembros = (docs: DocLike[]) => {
  const validos: Miembro[] = [];
  const incompletos: MiembroIncompleto[] = [];
  for (const doc of docs) {
    const result = parseMiembro(doc);
    if ('miembro' in result) validos.push(result.miembro);
    else incompletos.push(result.incompleto);
  }
  if (incompletos.length > 0) {
    console.warn('Miembros con datos incompletos (no se muestran):', incompletos);
  }
  return { validos, incompletos };
};

/**
 * Inscripciones de la más reciente a la más antigua, según su fecha. Con la misma fecha, la que
 * se agregó después va primero, igual que en `actualizarMiembro` (que edita la última por fecha).
 * Así la tarjeta muestra como "último plan" la misma inscripción que abre el modal de edición,
 * aunque el arreglo no esté en orden (p. ej. un registro con fecha futura y luego una renovación).
 */
export const inscripcionesRecientesPrimero = <T extends { fecha: Date }>(inscripciones: T[]): T[] =>
  inscripciones
    .map((insc, indice) => ({ insc, indice }))
    .sort((a, b) => b.insc.fecha.getTime() - a.insc.fecha.getTime() || b.indice - a.indice)
    .map(({ insc }) => insc);

/**
 * Fecha de la inscripción anterior a la última (null si solo está el registro). La última no se
 * puede mover antes que ella: el orden cambiaría y la otra pasaría a ser la última, con un
 * vencimiento anterior que no cuenta el pago movido.
 */
export const fechaInscripcionAnterior = (miembro: Pick<Miembro, 'inscripciones'>): Date | null => {
  const ordenadas = [...miembro.inscripciones].sort((a, b) => a.fecha.getTime() - b.fecha.getTime());
  return ordenadas.length >= 2 ? ordenadas[ordenadas.length - 2].fecha : null;
};

/**
 * Al cambiar la fecha o el plan de la última inscripción: el vencimiento (y día original) que había
 * antes de ella (null si es el registro o no se puede saber), y el nuevo vencimiento y día original. Para las renovaciones de antes, que no
 * guardaban el vencimiento anterior, la duración de cada plan se busca en `planes` por su
 * descripción (y precio, si coincide).
 */
export const vencimientoEditandoUltima = (miembro: Miembro, fecha: Date, plan: PlanDuracion, planes: Plan[]) => {
  const ordenadas = [...miembro.inscripciones]
    .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
    .map((insc) => ({
      ...insc,
      vencimientoAnterior: toDateOrNull(insc.vencimientoAnterior),
      diaVencimientoAnterior: typeof insc.diaVencimientoAnterior === 'number' ? insc.diaVencimientoAnterior : null,
    }));
  const duracionDe = (insc: Inscripcion) =>
    planes.find((p) => p.descripcion === insc.planDescripcion && p.precio === insc.monto)
    ?? planes.find((p) => p.descripcion === insc.planDescripcion);
  const anterior = vencimientoAntesDeLaUltima(ordenadas, duracionDe, miembro.fechaVencimiento);
  return { anterior, ...vencimientoAlEditarUltima(anterior, fecha, plan) };
};

/**
 * Día original de vencimiento del miembro: el guardado o, en los de antes, el que se deduce de su
 * vencimiento y su registro.
 */
export const diaVencimientoDe = (miembro: Pick<Miembro, 'fechaVencimiento' | 'inscripciones'> & { diaVencimiento?: unknown }) => {
  if (typeof miembro.diaVencimiento === 'number') return miembro.diaVencimiento;
  const registro = [...miembro.inscripciones].sort((a, b) => a.fecha.getTime() - b.fecha.getTime())[0];
  return inferirDiaVencimiento(miembro.fechaVencimiento, registro?.fecha);
};

/**
 * Texto para confirmar el borrado de un miembro archivado: dice cuántos pagos se pierden de
 * Reportes y que no se puede deshacer.
 */
export const avisoBorrarMiembro = (miembro: Pick<Miembro, 'nombre' | 'inscripciones'>) => {
  const pagos = miembro.inscripciones.length;
  const historial = pagos === 0
    ? 'No tiene pagos registrados.'
    : `${pagos === 1 ? 'Su pago dejará' : `Sus ${pagos} pagos dejarán`} de contar en Reportes y en los ingresos.`;
  return `Se borrará a ${miembro.nombre} para siempre. ${historial} Esto no se puede deshacer.`;
};
