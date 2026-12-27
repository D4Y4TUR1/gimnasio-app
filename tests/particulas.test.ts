// Emojis de la animación de los temas (utils/particulas.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearParticulas, generadorConSemilla, semillaDeTexto } from '../utils/particulas.ts';

test('el generador con semilla repite la misma secuencia y da números en [0, 1)', () => {
  const a = generadorConSemilla(42);
  const b = generadorConSemilla(42);
  const secuencia = Array.from({ length: 100 }, () => a());
  assert.deepEqual(secuencia, Array.from({ length: 100 }, () => b()));
  secuencia.forEach((n) => assert.ok(n >= 0 && n < 1));
  assert.notDeepEqual(secuencia.slice(0, 5), Array.from({ length: 5 }, generadorConSemilla(43)));
});

test('crearParticulas: misma semilla, misma lluvia; dentro de la pantalla y de los rangos', () => {
  const decoraciones = ['❄️', '⭐', '🎁'];
  const lluvia = crearParticulas(7, 16, 360, decoraciones);
  assert.deepEqual(lluvia, crearParticulas(7, 16, 360, decoraciones));
  assert.equal(lluvia.length, 16);
  lluvia.forEach((p, i) => {
    assert.equal(p.emoji, decoraciones[i % decoraciones.length]); // se reparten todos los emojis
    assert.ok(p.tamano >= 18 && p.tamano <= 32);
    assert.ok(p.x >= 0 && p.x + p.tamano <= 360);
    assert.ok(p.retraso >= 0 && p.retraso <= 1800);
    assert.ok(p.duracion >= 3500 && p.duracion <= 6000);
    assert.ok(Math.abs(p.deriva) <= 40 && Math.abs(p.giro) <= 180);
  });
});

test('semillaDeTexto: textos del mismo largo dan semillas distintas; el mismo texto, la misma', () => {
  assert.equal('cumpleanos-2026'.length, 'anio-nuevo-2026'.length);
  assert.notEqual(semillaDeTexto('cumpleanos-2026'), semillaDeTexto('anio-nuevo-2026'));
  assert.equal(semillaDeTexto('navidad-2026'), semillaDeTexto('navidad-2026'));
  assert.ok(Number.isInteger(semillaDeTexto('')) && semillaDeTexto('x') >= 0);
});

test('crearParticulas sin decoraciones no crea nada', () => {
  assert.deepEqual(crearParticulas(1, 10, 360, []), []);
});
