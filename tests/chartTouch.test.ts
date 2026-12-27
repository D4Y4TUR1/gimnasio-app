// Zonas táctiles de los gráficos de reportes (components/reports/chartTouch.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHART_KIT_PADDING_LEFT, zonasDeToque } from '../components/reports/chartTouch.ts';
import { getBarPercentage } from '../components/reports/xAxis.ts';

test('barras: franjas contiguas que cubren todo el área de datos', () => {
  const ancho = 364; // 300 px de datos después de los 64 del eje Y
  const zonas = zonasDeToque(4, ancho, 'barras');
  assert.deepEqual(zonas, [
    { left: 64, width: 75 },
    { left: 139, width: 75 },
    { left: 214, width: 75 },
    { left: 289, width: 75 },
  ]);
  const ultima = zonas[zonas.length - 1];
  assert.equal(ultima.left + ultima.width, ancho);
});

test('barras: cada barra de chart-kit cae dentro de su franja', () => {
  const ancho = 340;
  for (const cantidad of [1, 5, 12, 31]) {
    const anchoBarra = 32 * getBarPercentage(cantidad, ancho); // el ancho que usan los reportes
    const paso = (ancho - CHART_KIT_PADDING_LEFT) / cantidad;
    zonasDeToque(cantidad, ancho, 'barras').forEach((zona, i) => {
      const xBarra = CHART_KIT_PADDING_LEFT + i * paso + anchoBarra / 2; // como en BarChart.renderBars
      assert.ok(xBarra >= zona.left && xBarra + anchoBarra <= zona.left + zona.width + 1e-9, `${cantidad} barras, barra ${i}`);
    });
  }
});

test('línea: cada franja contiene su punto y las del medio están centradas', () => {
  const ancho = 364;
  const zonas = zonasDeToque(4, ancho, 'linea');
  const paso = 75;
  zonas.forEach((zona, i) => {
    const xPunto = CHART_KIT_PADDING_LEFT + i * paso; // como en LineChart.renderDots
    assert.ok(zona.left <= xPunto && xPunto <= zona.left + zona.width);
    if (i > 0 && i < zonas.length - 1) {
      assert.equal(zona.left + zona.width / 2, xPunto);
      assert.equal(zona.width, paso);
    }
  });
});

test('línea: las franjas son contiguas, no salen por la izquierda y llegan al borde derecho', () => {
  const ancho = 340;
  for (const cantidad of [1, 2, 7, 31]) {
    const zonas = zonasDeToque(cantidad, ancho, 'linea');
    assert.ok(zonas[0].left >= 0, `${cantidad} puntos`);
    for (let i = 1; i < zonas.length; i++) {
      assert.ok(Math.abs(zonas[i].left - (zonas[i - 1].left + zonas[i - 1].width)) < 1e-9, `${cantidad} puntos, franja ${i}`);
    }
    const ultima = zonas[zonas.length - 1];
    assert.ok(Math.abs(ultima.left + ultima.width - ancho) < 1e-9, `${cantidad} puntos`);
  }
});

test('sin datos no hay zonas', () => {
  assert.deepEqual(zonasDeToque(0, 300, 'barras'), []);
});
