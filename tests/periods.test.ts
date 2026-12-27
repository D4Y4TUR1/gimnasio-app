// Agrupación por períodos de los reportes (components/reports/periods.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildPeriods,
  countDays,
  getGranularity,
  granularityTitle,
  monthsAgo,
  periodKey,
  type Granularity,
} from '../components/reports/periods.ts';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const endOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
const fmt = (date: Date) => `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;

describe('getGranularity', () => {
  const cases: [string, Date, Date, Granularity][] = [
    ['1 día', day(2026, 11, 24), day(2026, 11, 24), 'day'],
    ['31 días', day(2025, 12, 1), day(2025, 12, 31), 'day'],
    ['32 días', day(2025, 12, 1), day(2026, 1, 1), 'week'],
    ['183 días (6 meses)', day(2026, 5, 26), day(2026, 11, 24), 'week'],
    ['184 días', day(2026, 5, 25), day(2026, 11, 24), 'month'],
    ['2 años', day(2024, 11, 25), day(2026, 11, 24), 'month'],
    ['3 años', day(2023, 11, 25), day(2026, 11, 24), 'quarter'],
    ['10 años', day(2016, 11, 25), day(2026, 11, 24), 'year'],
  ];
  for (const [name, start, end, expected] of cases) {
    test(`${name} → ${expected}`, () => {
      assert.equal(getGranularity(start, endOfDay(end)), expected);
    });
  }
});

describe('buildPeriods', () => {
  test('nunca hay más de 31 puntos', () => {
    for (const [start, end] of [
      [day(2026, 11, 1), day(2026, 11, 30)],
      [day(2026, 5, 26), day(2026, 11, 24)],
      [day(2024, 11, 25), day(2026, 11, 24)],
      [day(2016, 11, 25), day(2026, 11, 24)],
    ]) {
      const periods = buildPeriods(start, endOfDay(end), getGranularity(start, endOfDay(end)));
      assert.ok(periods.length <= 31, `${periods.length} puntos para ${fmt(start)}-${fmt(end)}`);
    }
  });

  test('cada día del rango cae en un período (no se pierde ninguna inscripción)', () => {
    for (const [start, end] of [
      [day(2026, 11, 18), day(2026, 11, 24)],
      [day(2026, 8, 24), day(2026, 11, 24)],
      [day(2026, 1, 1), day(2026, 11, 24)],
      [day(2023, 11, 25), day(2026, 11, 24)],
    ]) {
      const g = getGranularity(start, endOfDay(end));
      const keys = new Set(buildPeriods(start, endOfDay(end), g).map((p) => p.key));
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        assert.ok(keys.has(periodKey(d, g)), `el ${fmt(d)} no cae en ningún período (${g})`);
      }
    }
  });

  test('incluye los períodos sin datos (eje X continuo)', () => {
    const periods = buildPeriods(day(2026, 11, 18), endOfDay(day(2026, 11, 24)), 'day');
    assert.deepEqual(periods.map((p) => p.label), ['18/11', '19/11', '20/11', '21/11', '22/11', '23/11', '24/11']);
  });

  test('la primera semana se rotula con el primer día del rango, no con el lunes anterior', () => {
    // El 26/05/2026 es martes: su semana empieza el lunes 25/05.
    const periods = buildPeriods(day(2026, 5, 26), endOfDay(day(2026, 6, 10)), 'week');
    assert.deepEqual(periods.map((p) => p.label), ['26/05', '01/06', '08/06']);
  });

  test('etiquetas mensuales, trimestrales y anuales', () => {
    assert.equal(buildPeriods(day(2026, 11, 1), endOfDay(day(2026, 11, 2)), 'month')[0].label, 'nov 2026');
    assert.equal(buildPeriods(day(2026, 11, 1), endOfDay(day(2026, 11, 2)), 'quarter')[0].label, 'T4 2026');
    assert.equal(buildPeriods(day(2026, 11, 1), endOfDay(day(2026, 11, 2)), 'year')[0].label, '2026');
  });

  test('el detalle describe el período completo, con los días que entran del rango', () => {
    const detalles = (start: Date, end: Date, g: Granularity) =>
      buildPeriods(start, endOfDay(end), g).map((p) => p.detail);
    // El 26/05/2026 es martes.
    assert.deepEqual(detalles(day(2026, 5, 26), day(2026, 5, 27), 'day'), ['Martes 26/05/2026', 'Miércoles 27/05/2026']);
    // Semanas de lunes a domingo, recortadas al rango en los extremos.
    assert.deepEqual(detalles(day(2026, 5, 26), day(2026, 6, 10), 'week'), [
      'Semana del 26/05 al 31/05/2026',
      'Semana del 01/06 al 07/06/2026',
      'Semana del 08/06 al 10/06/2026',
    ]);
    assert.deepEqual(detalles(day(2026, 10, 15), day(2026, 12, 31), 'month'), [
      'Octubre 2026, del 15/10 al 31/10/2026',
      'Noviembre 2026',
      'Diciembre 2026',
    ]);
    assert.deepEqual(detalles(day(2026, 10, 1), day(2026, 12, 31), 'quarter'), ['T4 2026 (oct – dic)']);
    assert.deepEqual(detalles(day(2026, 3, 1), day(2026, 11, 25), 'year'), ['2026, del 01/03 al 25/11/2026']);
    assert.deepEqual(detalles(day(2025, 12, 30), day(2026, 1, 2), 'year'), [
      '2025, del 30/12 al 31/12/2025',
      '2026, del 01/01 al 02/01/2026',
    ]);
    // Una semana que cruza de año muestra los dos años (el 29/12/2025 es lunes).
    assert.deepEqual(detalles(day(2025, 12, 29), day(2026, 1, 4), 'week'), ['Semana del 29/12/2025 al 04/01/2026']);
  });

  test('rango invertido: no hay períodos', () => {
    assert.deepEqual(buildPeriods(day(2026, 11, 24), endOfDay(day(2026, 11, 1)), 'day'), []);
  });
});

describe('monthsAgo', () => {
  const cases: [Date, Date][] = [
    [day(2026, 5, 31), day(2026, 2, 28)], // febrero corto
    [day(2028, 5, 31), day(2028, 2, 29)], // año bisiesto
    [day(2026, 12, 31), day(2026, 9, 30)],
    [day(2026, 1, 15), day(2025, 10, 15)], // cambio de año
    [day(2026, 11, 25), day(2026, 8, 25)],
  ];
  for (const [from, expected] of cases) {
    test(`3 meses antes del ${fmt(from)} → ${fmt(expected)}`, () => {
      assert.equal(monthsAgo(from, 3).getTime(), expected.getTime());
    });
  }
});

test('countDays cuenta el primer y el último día', () => {
  assert.equal(countDays(day(2026, 11, 24), day(2026, 11, 24)), 1);
  assert.equal(countDays(day(2025, 12, 1), day(2025, 12, 31)), 31);
});

test('granularityTitle concuerda en género', () => {
  assert.equal(granularityTitle('day', 'm'), 'Diarios');
  assert.equal(granularityTitle('day', 'f'), 'Diarias');
  assert.equal(granularityTitle('week', 'f'), 'Semanales');
});
