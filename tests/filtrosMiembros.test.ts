// Filtro y búsqueda de la lista de miembros (utils/filtrosMiembros.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIAS_POR_VENCER_PREDETERMINADO, etiquetaDias, filtrarMiembros, leerDiasPorVencer } from '../utils/filtrosMiembros.ts';

const venc = (y: number, m: number, d: number) => new Date(y, m - 1, d, 23, 59, 59, 999);
const ahora = new Date(2026, 10, 25, 10, 0); // 25/11/2026

const miembros = [
  { id: 'vencido', nombre: 'Ana Pérez', fechaVencimiento: venc(2026, 11, 24), inscripciones: [{ fecha: new Date(2026, 9, 25) }] },
  { id: 'hoy', nombre: 'Beto Ruiz', fechaVencimiento: venc(2026, 11, 25), inscripciones: [{ fecha: new Date(2026, 9, 26) }] },
  { id: 'en-7', nombre: 'Carla Díaz', fechaVencimiento: venc(2026, 12, 2), inscripciones: [{ fecha: new Date(2026, 10, 3) }] },
  { id: 'en-8', nombre: 'Dani Soto', fechaVencimiento: venc(2026, 12, 3), inscripciones: [{ fecha: new Date(2026, 10, 4) }] },
];
const ids = (lista: { id: string }[]) => lista.map((m) => m.id);

test('Todos: sin filtrar', () => {
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Todos', '', 7, ahora)), ['vencido', 'hoy', 'en-7', 'en-8']);
});

test('Activos: incluye los que vencen hoy', () => {
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Activos', '', 7, ahora)), ['hoy', 'en-7', 'en-8']);
});

test('Vencidos', () => {
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Vencidos', '', 7, ahora)), ['vencido']);
});

test('Por Vencer: desde hoy hasta dentro de N días', () => {
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Por Vencer', '', 7, ahora)), ['hoy', 'en-7']);
});

test('Por Vencer con otros rangos: solo hoy, 8 días', () => {
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Por Vencer', '', 0, ahora)), ['hoy']);
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Por Vencer', '', 8, ahora)), ['hoy', 'en-7', 'en-8']);
});

test('leerDiasPorVencer acepta enteros de 0 a 365; si no, 7', () => {
  assert.equal(leerDiasPorVencer('0'), 0);
  assert.equal(leerDiasPorVencer('15'), 15);
  assert.equal(leerDiasPorVencer(' 30 '), 30);
  assert.equal(leerDiasPorVencer('365'), 365);
  for (const invalido of [null, '', 'abc', '-3', '2.5', '366', '1000']) {
    assert.equal(leerDiasPorVencer(invalido), DIAS_POR_VENCER_PREDETERMINADO, String(invalido));
  }
});

test('etiquetaDias', () => {
  assert.equal(etiquetaDias(0), 'Hoy');
  assert.equal(etiquetaDias(1), 'Hasta mañana');
  assert.equal(etiquetaDias(15), '15 días');
});

test('búsqueda por nombre sin distinguir mayúsculas', () => {
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Todos', '  carla ', 7, ahora)), ['en-7']);
});

test('búsqueda por fecha de vencimiento o de inscripción', () => {
  const fechaVenc = venc(2026, 12, 2).toLocaleDateString('es-PE');
  const fechaInsc = new Date(2026, 9, 25).toLocaleDateString('es-PE');
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Todos', fechaVenc, 7, ahora)), ['en-7']);
  assert.deepEqual(ids(filtrarMiembros(miembros, 'Todos', fechaInsc, 7, ahora)), ['vencido']);
});
