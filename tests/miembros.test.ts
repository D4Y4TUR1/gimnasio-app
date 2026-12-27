// Validación de los documentos de miembros (utils/miembros.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  avisoBorrarMiembro,
  fechaInscripcionAnterior,
  inscripcionesRecientesPrimero,
  type Miembro,
  parseMiembros,
  toDateOrNull,
  vencimientoEditandoUltima,
} from '../utils/miembros.ts';

const ts = (date: Date) => ({ toDate: () => date }); // imita un Timestamp de Firestore
const doc = (id: string, data: Record<string, unknown>) => ({ id, data: () => data });

test('separa los miembros válidos de los incompletos, con el motivo', (t) => {
  t.mock.method(console, 'warn', () => {}); // el aviso de incompletos es esperado
  const { validos, incompletos } = parseMiembros([
    doc('a', { nombre: 'Ana', fechaVencimiento: ts(new Date(2026, 11, 1)), inscripciones: [{ fecha: ts(new Date(2026, 10, 1)), monto: 100 }] }),
    doc('b', { nombre: 'Beto', fechaVencimiento: ts(new Date(2026, 11, 5)) }),
    doc('c', { nombre: 'Carla', inscripciones: [] }),
    doc('d', { nombre: 'Dani', fechaVencimiento: ts(new Date(2026, 11, 9)), inscripciones: [{ fecha: ts(new Date(2026, 10, 2)) }, { monto: 50 }] }),
    doc('e', { fechaVencimiento: ts(new Date(2026, 11, 9)) }),
    doc('f', { nombre: 'Fede', fechaVencimiento: 'texto' }),
    doc('g', { nombre: '   ', fechaVencimiento: ts(new Date(2026, 11, 9)) }),
  ]);

  assert.deepEqual(validos.map((m) => m.id), ['a', 'b']);
  assert.ok(validos[0].fechaVencimiento instanceof Date);
  assert.ok(validos[0].inscripciones[0].fecha instanceof Date);
  assert.deepEqual(validos[1].inscripciones, [], 'sin campo inscripciones → arreglo vacío');

  assert.deepEqual(
    incompletos.map((m) => [m.id, m.motivo]),
    [
      ['c', 'sin fecha de vencimiento'],
      ['d', 'tiene una inscripción sin fecha'],
      ['e', 'sin nombre'],
      ['f', 'sin fecha de vencimiento'],
      ['g', 'sin nombre'],
    ],
  );
});

test('archivado: solo true cuenta como archivado (los documentos antiguos no tienen el campo)', () => {
  const vence = ts(new Date(2026, 11, 1));
  const { validos } = parseMiembros([
    doc('antiguo', { nombre: 'Sin campo', fechaVencimiento: vence }),
    doc('archivado', { nombre: 'Archivado', fechaVencimiento: vence, archivado: true }),
    doc('restaurado', { nombre: 'Restaurado', fechaVencimiento: vence, archivado: false }),
    doc('raro', { nombre: 'Valor raro', fechaVencimiento: vence, archivado: 'si' }),
  ]);
  assert.deepEqual(validos.map((m) => [m.id, m.archivado]), [
    ['antiguo', false],
    ['archivado', true],
    ['restaurado', false],
    ['raro', false],
  ]);
});

test('no avisa por consola si todos los miembros son válidos', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  parseMiembros([doc('a', { nombre: 'Ana', fechaVencimiento: ts(new Date(2026, 11, 1)) })]);
  assert.equal(warn.mock.callCount(), 0);
});

test('toDateOrNull acepta Date y Timestamp; lo demás es null', () => {
  const date = new Date(2026, 10, 24);
  assert.equal(toDateOrNull(date), date);
  assert.equal(toDateOrNull(ts(date))?.getTime(), date.getTime());
  for (const value of [null, undefined, 'x', 5, {}, new Date('x'), ts(new Date('x'))]) {
    assert.equal(toDateOrNull(value), null);
  }
});

test('inscripcionesRecientesPrimero ordena por fecha, no por posición en el arreglo', () => {
  const futura = { fecha: new Date(2026, 11, 20), planDescripcion: 'Registro con fecha futura' };
  const hoy = { fecha: new Date(2026, 10, 25), planDescripcion: 'Renovación de hoy' };
  const antigua = { fecha: new Date(2026, 9, 1), planDescripcion: 'Primera' };
  const original = [antigua, futura, hoy];
  assert.deepEqual(inscripcionesRecientesPrimero(original), [futura, hoy, antigua]);
  assert.deepEqual(original, [antigua, futura, hoy]); // no modifica el arreglo recibido
});

test('inscripcionesRecientesPrimero: con la misma fecha, la agregada después va primero', () => {
  const fecha = new Date(2026, 10, 25, 10, 0);
  const primera = { fecha, planDescripcion: 'A' };
  const segunda = { fecha: new Date(fecha), planDescripcion: 'B' };
  assert.deepEqual(inscripcionesRecientesPrimero([primera, segunda]), [segunda, primera]);
  assert.deepEqual(inscripcionesRecientesPrimero([]), []);
});

test('avisoBorrarMiembro: dice cuántos pagos se pierden de Reportes y que no se puede deshacer', () => {
  const insc = (dia: number) => ({ fecha: new Date(2026, 10, dia), planDescripcion: 'Mensual', monto: 100 });
  assert.equal(
    avisoBorrarMiembro({ nombre: 'Ana', inscripciones: [insc(1), insc(2), insc(3)] }),
    'Se borrará a Ana para siempre. Sus 3 pagos dejarán de contar en Reportes y en los ingresos. Esto no se puede deshacer.',
  );
  assert.match(avisoBorrarMiembro({ nombre: 'Beto', inscripciones: [insc(1)] }), /Su pago dejará de contar en Reportes/);
  assert.match(avisoBorrarMiembro({ nombre: 'Carla', inscripciones: [] }), /No tiene pagos registrados\. Esto no se puede deshacer\.$/);
});

test('editar la última inscripción: usa el vencimiento anterior guardado o rehace el historial', () => {
  const fin = (y: number, m: number, d: number) => new Date(y, m - 1, d, 23, 59, 59, 999);
  const fmt = (d: Date | null) => (d ? `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}` : null);
  const planes = [
    { id: 'm', descripcion: 'Mensual', precio: 100, meses: 1 },
    { id: 'd', descripcion: '30 días', precio: 90, dias: 30 },
  ];
  const miembro = (inscripciones: Miembro['inscripciones'], vence: Date): Miembro =>
    ({ id: 'x', nombre: 'Ana', archivado: false, fechaVencimiento: vence, inscripciones });
  const registro = { fecha: new Date(2026, 10, 1), planDescripcion: 'Mensual', monto: 100 }; // vence 01/12

  // Renovación nueva, guardada como Timestamp y fuera de orden en el arreglo: renovó 30 días el 25/11
  const conDato = miembro([
    { fecha: new Date(2026, 10, 25), planDescripcion: '30 días', monto: 90, vencimientoAnterior: ts(fin(2026, 12, 1)) },
    registro,
  ], fin(2026, 12, 31));
  const editado = vencimientoEditandoUltima(conDato, new Date(2026, 10, 28), { dias: 30 }, planes);
  assert.equal(fmt(editado.anterior!.vence), '1/12/2026');
  assert.equal(fmt(editado.vence), '31/12/2026', 'mover el pago no le quita los días que quedaban');

  // Renovación de antes (sin el dato), con un precio que ya cambió: se busca por la descripción
  const sinDato = miembro([registro, { fecha: new Date(2026, 10, 25), planDescripcion: '30 días', monto: 80 }], fin(2026, 12, 31));
  assert.equal(fmt(vencimientoEditandoUltima(sinDato, new Date(2026, 10, 25), { meses: 1 }, planes).vence), '1/1/2027');

  // Si el plan ya no existe, se calcula desde la fecha, como antes
  const planViejo = miembro([registro, { fecha: new Date(2026, 10, 25), planDescripcion: 'Viejo', monto: 50 }], fin(2026, 12, 31));
  assert.equal(vencimientoEditandoUltima(planViejo, new Date(2026, 10, 25), { dias: 30 }, planes).anterior, null);

  // La fecha de la inscripción previa (límite para mover la última)
  assert.equal(fmt(fechaInscripcionAnterior(conDato)), '1/11/2026');
  assert.equal(fechaInscripcionAnterior(miembro([registro], fin(2026, 12, 1))), null);
});
