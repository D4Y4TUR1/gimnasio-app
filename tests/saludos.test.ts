// Saludos de fechas especiales (utils/saludos.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { saludoDelDia } from '../utils/saludos.ts';

const dia = (anio: number, mes: number, d: number, hora = 9) => new Date(anio, mes - 1, d, hora);

const FECHAS = [
  { id: 'anio-nuevo', mes: 1, desde: 1, hasta: 3 },
  { id: 'fiestas-patrias', mes: 7, desde: 28, hasta: 30 },
  { id: 'navidad', mes: 12, desde: 24, hasta: 26 },
] as const;

for (const { id, mes, desde, hasta } of FECHAS) {
  test(`${id}: se muestra del ${desde} al ${hasta} y no antes ni después`, () => {
    for (let d = desde; d <= hasta; d++) {
      const saludo = saludoDelDia(dia(2026, mes, d));
      assert.equal(saludo?.id, id);
      assert.equal(saludo?.clave, `${id}-2026`);
      assert.ok(saludo!.titulo && saludo!.mensaje && saludo!.decoraciones.length > 0);
    }
    assert.equal(saludoDelDia(dia(2026, mes, desde - 1)), null);
    assert.equal(saludoDelDia(dia(2026, mes, hasta + 1)), null);
  });
}

test('vale desde la medianoche hasta el final del día', () => {
  assert.equal(saludoDelDia(dia(2027, 1, 1, 0))?.id, 'anio-nuevo');
  assert.equal(saludoDelDia(dia(2026, 12, 26, 23))?.id, 'navidad');
});

test('el mensaje de Año Nuevo nombra el año que empieza', () => {
  assert.match(saludoDelDia(dia(2027, 1, 1))!.mensaje, /2027/);
});

test('un día común no tiene saludo', () => {
  assert.equal(saludoDelDia(dia(2026, 11, 25)), null);
});
