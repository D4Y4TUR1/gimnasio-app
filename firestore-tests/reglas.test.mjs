// Pruebas de ../firestore.rules en el emulador local de Firestore (proyecto "demo-",
// sin conexión al proyecto real). Ejecutar con: npm test (ver package.json).
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  runTransaction,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';

const vence = Timestamp.fromDate(new Date(2026, 11, 1, 23, 59, 59, 999));
const fecha = Timestamp.fromDate(new Date(2026, 10, 1));

let testEnv;
let anon;
let anonimo;
let coach;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-gimnasio',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8085 },
  });
  anon = testEnv.unauthenticatedContext().firestore();
  anonimo = testEnv.authenticatedContext('anon1', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
  coach = testEnv.authenticatedContext('coach1', { firebase: { sign_in_provider: 'password' } }).firestore();

  // Documentos con la forma que ya existe en producción (escritos sin pasar por las reglas).
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    // Miembro antiguo: edad y celular como texto, sin montoTotal, horaNotificacion ni archivado.
    await setDoc(doc(db, 'miembros/antiguo'), {
      nombre: 'Miembro Antiguo', edad: '30', celular: '987 654 321', fechaVencimiento: vence,
      montoUltimoPago: 100, inscripciones: [{ fecha, planDescripcion: 'Mensual', monto: 100 }],
    });
    // Miembro aún más antiguo, sin inscripciones.
    await setDoc(doc(db, 'miembros/sinInscripciones'), { nombre: 'Sin Inscripciones', fechaVencimiento: vence });
    await setDoc(doc(db, 'planes/mensual'), { descripcion: 'Mensual', precio: 100, meses: 1 });
    await setDoc(doc(db, 'push_tokens/admin_device'), { token: 'x' });
    await setDoc(doc(db, 'otra/o1'), { a: 1 });
  });
});

after(async () => {
  await testEnv?.cleanup();
});

describe('acceso', () => {
  test('sin sesión no se lee ni se escribe nada', async () => {
    await assertFails(getDocs(collection(anon, 'miembros')));
    await assertFails(getDocs(collection(anon, 'planes')));
    await assertFails(updateDoc(doc(anon, 'miembros/antiguo'), { celular: '999888777' }));
    await assertFails(deleteDoc(doc(anon, 'miembros/antiguo')));
  });
  test('una sesión anónima tampoco', async () => {
    await assertFails(getDocs(collection(anonimo, 'miembros')));
    await assertFails(setDoc(doc(anonimo, 'planes/p2'), { descripcion: 'x', precio: 1 }));
  });
  test('un coach lee miembros y planes', async () => {
    await assertSucceeds(getDocs(collection(coach, 'miembros')));
    await assertSucceeds(getDocs(collection(coach, 'planes')));
  });
  test('otras colecciones quedan cerradas, también para un coach', async () => {
    await assertFails(getDoc(doc(coach, 'push_tokens/admin_device')));
    await assertFails(setDoc(doc(coach, 'push_tokens/admin_device'), { token: 'y' }));
    await assertFails(getDoc(doc(coach, 'otra/o1')));
  });
});

describe('miembros: documentos existentes (no se deben bloquear)', () => {
  test('editar el celular de un miembro antiguo', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'miembros/antiguo'), { celular: '999 888 777', edad: '31' }));
  });
  test('guardar la hora del recordatorio', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'miembros/antiguo'), { horaNotificacion: '20:00' }));
  });
  test('renovar como la app: increment sin montoTotal previo y arrayUnion', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'miembros/antiguo'), {
      fechaVencimiento: vence,
      montoUltimoPago: 80,
      montoTotal: increment(80),
      inscripciones: arrayUnion({ fecha: Timestamp.now(), planDescripcion: 'Mensual', monto: 80 }),
    }));
  });
  test('archivar y restaurar un miembro sin inscripciones', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'miembros/sinInscripciones'), { archivado: true, archivadoEn: Timestamp.now() }));
    await assertSucceeds(updateDoc(doc(coach, 'miembros/sinInscripciones'), { archivado: false }));
  });
  test('editar la última inscripción reescribiendo la lista', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'miembros/antiguo'), {
      inscripciones: [{ fecha, planDescripcion: 'Trimestral', monto: 250 }],
      fechaVencimiento: vence,
      montoUltimoPago: 250,
      montoTotal: 250,
    }));
  });
});

describe('miembros: forma de los datos nuevos', () => {
  const miembroDeLaApp = {
    nombre: 'Nuevo Miembro', edad: '25', celular: '987654321', fechaVencimiento: vence,
    montoUltimoPago: 100, montoTotal: 100, inscripciones: [{ fecha, planDescripcion: 'Mensual', monto: 100 }],
  };
  test('crear un miembro como lo hace la app', async () => {
    await assertSucceeds(setDoc(doc(coach, 'miembros/nuevo'), miembroDeLaApp));
  });
  test('sin nombre, con nombre vacío o solo espacios: rechazado', async () => {
    const { nombre: _omitido, ...sinNombre } = miembroDeLaApp;
    await assertFails(setDoc(doc(coach, 'miembros/x1'), sinNombre));
    await assertFails(setDoc(doc(coach, 'miembros/x2'), { ...miembroDeLaApp, nombre: '' }));
    await assertFails(setDoc(doc(coach, 'miembros/x3'), { ...miembroDeLaApp, nombre: '   ' }));
  });
  test('fecha de vencimiento que no es fecha: rechazado', async () => {
    await assertFails(setDoc(doc(coach, 'miembros/x4'), { ...miembroDeLaApp, fechaVencimiento: '01/12/2026' }));
    const { fechaVencimiento: _omitida, ...sinFecha } = miembroDeLaApp;
    await assertFails(setDoc(doc(coach, 'miembros/x5'), sinFecha));
  });
  test('inscripciones que no son una lista: rechazado', async () => {
    await assertFails(setDoc(doc(coach, 'miembros/x6'), { ...miembroDeLaApp, inscripciones: 'Mensual' }));
  });
  test('archivado que no es booleano: rechazado', async () => {
    await assertFails(updateDoc(doc(coach, 'miembros/nuevo'), { archivado: 'si' }));
  });
  test('una actualización no puede dejar el nombre vacío', async () => {
    await assertFails(updateDoc(doc(coach, 'miembros/nuevo'), { nombre: ' ' }));
  });
  test('un miembro activo no se puede borrar, ni uno antiguo sin el campo archivado', async () => {
    await assertSucceeds(setDoc(doc(coach, 'miembros/activo'), { ...miembroDeLaApp, archivado: false }));
    await assertFails(deleteDoc(doc(coach, 'miembros/activo')));
    await assertFails(deleteDoc(doc(coach, 'miembros/antiguo')));
  });
  test('un coach puede borrar un miembro archivado (como la app, en una transacción)', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'miembros/nuevo'), { archivado: true, archivadoEn: Timestamp.now() }));
    await assertSucceeds(runTransaction(coach, async (transaccion) => {
      const ref = doc(coach, 'miembros/nuevo');
      const actual = await transaccion.get(ref);
      if (actual.data()?.archivado !== true) throw new Error('no está archivado');
      transaccion.delete(ref);
    }));
  });
});

describe('planes', () => {
  test('crear un plan como lo hace la app', async () => {
    await assertSucceeds(setDoc(doc(coach, 'planes/nuevo'), { descripcion: 'Interdiario', precio: 79.9, dias: 30, createdAt: Timestamp.now() }));
  });
  test('editar el precio de un plan existente', async () => {
    await assertSucceeds(updateDoc(doc(coach, 'planes/mensual'), { precio: 120 }));
  });
  test('precio que no es número o descripción vacía: rechazado', async () => {
    await assertFails(setDoc(doc(coach, 'planes/x1'), { descripcion: 'Mensual', precio: '100', meses: 1 }));
    await assertFails(setDoc(doc(coach, 'planes/x2'), { descripcion: ' ', precio: 100, meses: 1 }));
  });
  test('borrar un plan', async () => {
    await assertSucceeds(deleteDoc(doc(coach, 'planes/nuevo')));
  });
});
