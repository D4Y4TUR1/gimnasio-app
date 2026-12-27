// Escrituras en Firestore de miembros y planes. La lógica de fechas y montos vive en
// utils/membresias.ts (con pruebas); aquí solo se arma lo que se guarda.
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  increment,
  runTransaction,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { diaVencimientoDe, type Miembro, vencimientoEditandoUltima } from '../utils/miembros';
import {
  type Plan,
  resultadoRegistro,
  resultadoRenovacion,
  sumarMontos,
} from '../utils/membresias';

type DatosPersonales = { nombre: string; edad: string; celular: string };

export const registrarMiembro = async (datos: DatosPersonales, fechaInscripcion: Date, plan: Plan) => {
  const { vence, dia } = resultadoRegistro(fechaInscripcion, plan);
  await addDoc(collection(db, 'miembros'), {
    nombre: datos.nombre,
    edad: datos.edad,
    celular: datos.celular,
    fechaVencimiento: Timestamp.fromDate(vence),
    // Día original de vencimiento: las renovaciones por meses vuelven a él aunque un mes corto lo adelante
    diaVencimiento: dia,
    montoUltimoPago: plan.precio,
    montoTotal: plan.precio,
    inscripciones: [{
      fecha: Timestamp.fromDate(fechaInscripcion),
      planDescripcion: plan.descripcion,
      monto: plan.precio,
    }],
  });
};

/**
 * Renueva la membresía. El total pagado se suma con increment() en el servidor: así no se
 * pierde un pago si dos coaches renuevan a la vez, ni se guarda NaN si faltaba el total.
 */
export const renovarMembresia = async (miembro: Miembro, plan: Plan, hoy = new Date()) => {
  const diaAnterior = diaVencimientoDe(miembro);
  const { vence, dia } = resultadoRenovacion(miembro.fechaVencimiento, plan, hoy, diaAnterior);
  await updateDoc(doc(db, 'miembros', miembro.id), {
    fechaVencimiento: Timestamp.fromDate(vence),
    diaVencimiento: dia,
    montoUltimoPago: plan.precio,
    montoTotal: increment(plan.precio),
    inscripciones: arrayUnion({
      fecha: Timestamp.fromDate(hoy),
      planDescripcion: plan.descripcion,
      monto: plan.precio,
      // Para poder editar esta renovación después sin perder los días que quedaban
      vencimientoAnterior: Timestamp.fromDate(miembro.fechaVencimiento),
      diaVencimientoAnterior: diaAnterior,
    }),
  });
};

/**
 * Actualiza los datos personales. Si se pasa `ultimaInscripcion` (porque se cambió su fecha o
 * su plan), también corrige esa inscripción y recalcula el vencimiento y los montos; si no,
 * no toca fechas ni montos (así editar solo el celular no altera una renovación anticipada).
 */
export const actualizarMiembro = async (
  miembro: Miembro,
  datos: DatosPersonales,
  ultimaInscripcion?: { fecha: Date; plan: Plan },
  planes: Plan[] = [],
) => {
  const cambios: Record<string, unknown> = {
    nombre: datos.nombre,
    edad: datos.edad,
    celular: datos.celular,
  };

  if (ultimaInscripcion) {
    const { fecha, plan } = ultimaInscripcion;
    // Si era una renovación anticipada, el plan se sigue sumando al vencimiento que había antes
    // (no empieza en la fecha de pago): así no se pierden los días que le quedaban.
    const { anterior, vence, dia } = vencimientoEditandoUltima(miembro, fecha, plan, planes);
    // Copia ordenada de la más antigua a la más reciente; no se modifica el estado compartido.
    const inscripciones = [...miembro.inscripciones]
      .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
      .map((insc, i, lista) => (i === lista.length - 1
        ? {
          ...insc, fecha, planDescripcion: plan.descripcion, monto: plan.precio,
          ...(anterior ? { vencimientoAnterior: Timestamp.fromDate(anterior.vence), diaVencimientoAnterior: anterior.dia } : {}),
        }
        : insc));

    cambios.inscripciones = inscripciones.map((insc) => ({ ...insc, fecha: Timestamp.fromDate(insc.fecha) }));
    cambios.fechaVencimiento = Timestamp.fromDate(vence);
    cambios.diaVencimiento = dia;
    cambios.montoUltimoPago = plan.precio;
    // Se reescriben todas las inscripciones, así que el total se recalcula a partir de ellas.
    cambios.montoTotal = sumarMontos(inscripciones);
  }

  await updateDoc(doc(db, 'miembros', miembro.id), cambios);
};

/**
 * Archiva al miembro en lugar de borrarlo: deja de aparecer en la lista y de recibir
 * recordatorios, pero su historial de pagos se conserva y sigue contando en Reportes.
 */
export const archivarMiembro = async (miembroId: string) => {
  await updateDoc(doc(db, 'miembros', miembroId), { archivado: true, archivadoEn: Timestamp.now() });
};

export const restaurarMiembro = async (miembroId: string) => {
  await updateDoc(doc(db, 'miembros', miembroId), { archivado: false });
};

/**
 * Borra para siempre a un miembro archivado, con su historial de pagos (que deja de contar en
 * Reportes). Solo se borran los archivados: la transacción lee el documento del servidor, por si
 * otro coach lo restauró mientras tanto, y las reglas de Firestore rechazan borrar uno activo.
 * Necesita conexión.
 */
export const borrarMiembroArchivado = async (miembroId: string) => {
  const ref = doc(db, 'miembros', miembroId);
  await runTransaction(db, async (transaccion) => {
    const actual = await transaccion.get(ref);
    if (!actual.exists()) return; // ya no existe: no hay nada que borrar
    if (actual.data().archivado !== true) throw new Error('Solo se pueden borrar miembros archivados.');
    transaccion.delete(ref);
  });
};

export const crearPlan = async (descripcion: string, precio: number, tipo: 'meses' | 'dias', duracion: number) => {
  await addDoc(collection(db, 'planes'), {
    descripcion,
    precio,
    [tipo]: duracion,
    createdAt: Timestamp.now(),
  });
};

export const borrarPlan = async (planId: string) => {
  await deleteDoc(doc(db, 'planes', planId));
};
