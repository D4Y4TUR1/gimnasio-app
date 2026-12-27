// Paginación de la lista de miembros (utils/paginacion.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leerPorPagina, paginar, POR_PAGINA_PREDETERMINADO } from '../utils/paginacion.ts';

const numeros = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

test('paginar devuelve la página pedida con su rango "desde-hasta"', () => {
  const pagina = paginar(numeros(47), 2, 20);
  assert.deepEqual(pagina.items, numeros(40).slice(20));
  assert.equal(pagina.pagina, 2);
  assert.equal(pagina.totalPaginas, 3);
  assert.equal(pagina.desde, 21);
  assert.equal(pagina.hasta, 40);
  assert.equal(pagina.total, 47);

  const ultima = paginar(numeros(47), 3, 20);
  assert.deepEqual(ultima.items, [41, 42, 43, 44, 45, 46, 47]);
  assert.equal(ultima.desde, 41);
  assert.equal(ultima.hasta, 47);
});

test('paginar ajusta una página que ya no existe a la última (o a la primera)', () => {
  // Se archivó al único miembro de la página 3: queda la 2.
  const pagina = paginar(numeros(40), 3, 20);
  assert.equal(pagina.pagina, 2);
  assert.deepEqual(pagina.items, numeros(40).slice(20));
  assert.equal(paginar(numeros(5), 0, 10).pagina, 1);
  assert.equal(paginar(numeros(5), -3, 10).pagina, 1);
  assert.equal(paginar(numeros(5), Number.NaN, 10).pagina, 1);
});

test('paginar con "todos" muestra la lista completa en una sola página', () => {
  const pagina = paginar(numeros(73), 4, 'todos');
  assert.equal(pagina.items.length, 73);
  assert.equal(pagina.pagina, 1);
  assert.equal(pagina.totalPaginas, 1);
  assert.equal(pagina.desde, 1);
  assert.equal(pagina.hasta, 73);
});

test('paginar una lista vacía: una página, sin rango', () => {
  for (const porPagina of [10, 'todos'] as const) {
    const pagina = paginar([], 1, porPagina);
    assert.deepEqual(pagina.items, []);
    assert.equal(pagina.totalPaginas, 1);
    assert.equal(pagina.desde, 0);
    assert.equal(pagina.hasta, 0);
  }
});

test('leerPorPagina acepta solo las opciones del selector', () => {
  assert.equal(leerPorPagina('10'), 10);
  assert.equal(leerPorPagina('50'), 50);
  assert.equal(leerPorPagina('todos'), 'todos');
  assert.equal(leerPorPagina(null), POR_PAGINA_PREDETERMINADO);
  assert.equal(leerPorPagina('7'), POR_PAGINA_PREDETERMINADO);
  assert.equal(leerPorPagina('abc'), POR_PAGINA_PREDETERMINADO);
});
