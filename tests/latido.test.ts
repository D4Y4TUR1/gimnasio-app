// Vibración del latido del logo (utils/latido.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esperaHastaElLatido, GOLPES_LATIDO, MS_GOLPE, MS_LATIDO, PATRON_LATIDO } from '../utils/latido.ts';

/** Momentos (ms desde el comienzo de la vuelta) en que vibra, según el patrón espera/vibra. */
const golpes = (patron: number[]) => {
  const momentos: number[] = [];
  let ahora = 0;
  patron.forEach((ms, i) => {
    if (i % 2 === 1 && ms > 0) momentos.push(ahora);
    ahora += ms;
  });
  return momentos;
};

test('el latido se repite sin fin: largo par, suma un latido y vibra cuando el logo se agranda', () => {
  assert.equal(PATRON_LATIDO.length % 2, 0, 'cada vuelta empieza otra vez esperando');
  assert.equal(PATRON_LATIDO.reduce((a, b) => a + b, 0), MS_LATIDO);
  assert.deepEqual(golpes(PATRON_LATIDO), [...GOLPES_LATIDO]);
  assert.ok(PATRON_LATIDO.every((ms, i) => (i % 2 === 1 ? ms === MS_GOLPE || ms === 0 : ms >= 0)));
  // El primer golpe llega enseguida (aunque la carga dure menos de un segundo)
  assert.ok(PATRON_LATIDO[0] < 100);
});

test('al volver a la app, espera al comienzo del próximo latido', () => {
  assert.equal(esperaHastaElLatido(0), 0);
  assert.equal(esperaHastaElLatido(100), 500);
  assert.equal(esperaHastaElLatido(MS_LATIDO + 450), 150);
});
