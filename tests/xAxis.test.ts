// Etiquetas del eje X de los gráficos (components/reports/xAxis.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getBarPercentage,
  getDotRadius,
  getMaxLabelChars,
  thinLabels,
  truncateLabel,
} from '../components/reports/xAxis.ts';

const CHART_WIDTH = 340; // pantalla de 360px menos márgenes

test('thinLabels: si caben, se muestran todas', () => {
  const labels = ['01/11', '02/11', '03/11'];
  assert.deepEqual(thinLabels(labels, CHART_WIDTH), labels);
});

test('thinLabels: con muchas, se muestra una cada N y las demás quedan vacías', () => {
  const labels = Array.from({ length: 31 }, (_, i) => `${i + 1}`);
  const shown = thinLabels(labels, CHART_WIDTH);
  assert.equal(shown.length, 31, 'se mantiene un lugar por punto');
  assert.equal(shown[0], '1');
  assert.equal(shown[1], '');
  assert.equal(shown[2], '3');
});

test('getMaxLabelChars: "nov 2026" (8 caracteres) cabe en los gráficos de 280px', () => {
  assert.ok(getMaxLabelChars(280) >= 8);
});

test('truncateLabel recorta con "…" solo si hace falta', () => {
  assert.equal(truncateLabel('Mensual', 11), 'Mensual');
  assert.equal(truncateLabel('Interdiario mensual', 11), 'Interdiari…');
  assert.equal(truncateLabel('Interdiario mensual', 11).length, 11);
});

test('getBarPercentage: las barras nunca superan el 60% de su espacio ni el ancho base', () => {
  for (const count of [1, 5, 12, 31]) {
    const barWidth = 32 * getBarPercentage(count, CHART_WIDTH);
    const slot = (CHART_WIDTH - 64) / count;
    assert.ok(barWidth <= 32);
    assert.ok(barWidth <= slot * 0.6 + 1e-9, `${count} barras: ${barWidth}px en ${slot}px`);
  }
});

test('getDotRadius se achica con muchos puntos (entre 2 y 6)', () => {
  assert.equal(getDotRadius(5, CHART_WIDTH), 6);
  assert.ok(getDotRadius(31, CHART_WIDTH) < 6);
  assert.ok(getDotRadius(500, CHART_WIDTH) >= 2);
});
