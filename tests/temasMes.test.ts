// Temas del mes (utils/temasMes.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLORES_CLAROS, COLORES_OSCUROS } from '../utils/paletas.ts';
import { leerPreferenciaTemaMes, resolverTemaMes, temaDelMes, TEMAS_MES } from '../utils/temasMes.ts';

// Contraste WCAG entre dos colores #rrggbb.
const luminancia = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
};
const HEX = /^#[0-9a-f]{6}$/i;

test('hay un tema por mes, en orden y con identificadores distintos', () => {
  assert.equal(TEMAS_MES.length, 12);
  TEMAS_MES.forEach((tema, i) => assert.equal(tema.mes, i));
  assert.equal(new Set(TEMAS_MES.map((tema) => tema.id)).size, 12);
});

test('cada mes activa su tema (diciembre Navidad, julio Fiestas Patrias, octubre Halloween, febrero San Valentín)', () => {
  assert.equal(temaDelMes(new Date(2026, 11, 1)).id, 'navidad');
  assert.equal(temaDelMes(new Date(2026, 11, 31, 23, 59)).id, 'navidad');
  assert.equal(temaDelMes(new Date(2027, 0, 1)).id, 'anio-nuevo');
  assert.equal(temaDelMes(new Date(2026, 6, 28)).id, 'fiestas-patrias');
  assert.equal(temaDelMes(new Date(2026, 9, 31)).id, 'halloween');
  assert.equal(temaDelMes(new Date(2026, 1, 14)).id, 'san-valentin');
  assert.equal(temaDelMes(new Date(2026, 5, 21)).id, 'dia-padre');
  assert.equal(temaDelMes(new Date(2026, 10, 2)).id, 'dia-muertos');
  assert.equal(temaDelMes(new Date(2026, 7, 15)).id, 'invierno');
});

test('la preferencia decide el tema: automático, ninguno o uno fijo', () => {
  const noviembre = new Date(2026, 10, 25);
  assert.equal(resolverTemaMes('auto', noviembre)?.id, 'dia-muertos');
  assert.equal(resolverTemaMes('ninguno', noviembre), null);
  assert.equal(resolverTemaMes('navidad', noviembre)?.id, 'navidad');
});

test('leerPreferenciaTemaMes acepta solo valores conocidos', () => {
  assert.equal(leerPreferenciaTemaMes('auto'), 'auto');
  assert.equal(leerPreferenciaTemaMes('ninguno'), 'ninguno');
  assert.equal(leerPreferenciaTemaMes('halloween'), 'halloween');
  assert.equal(leerPreferenciaTemaMes(null), 'auto');
  assert.equal(leerPreferenciaTemaMes('carnaval'), 'auto');
});

test('el color principal se lee bien con texto blanco y sobre las tarjetas, en ambos modos', () => {
  for (const tema of TEMAS_MES) {
    const { claro, oscuro } = tema.primario;
    assert.match(claro, HEX, tema.id);
    assert.match(oscuro, HEX, tema.id);
    // Modo claro: botones con texto blanco y enlaces sobre tarjetas blancas.
    assert.ok(contraste(claro, '#ffffff') >= 4.5, `${tema.id} claro: ${contraste(claro, '#ffffff').toFixed(2)}`);
    // Modo oscuro: botones con texto blanco y enlaces sobre tarjetas oscuras (#1e1e1e).
    assert.ok(contraste(oscuro, '#ffffff') >= 3, `${tema.id} oscuro vs blanco: ${contraste(oscuro, '#ffffff').toFixed(2)}`);
    assert.ok(contraste(oscuro, '#1e1e1e') >= 3, `${tema.id} oscuro vs tarjeta: ${contraste(oscuro, '#1e1e1e').toFixed(2)}`);
  }
});

test('el color principal base (tema "Ninguno") también se lee con texto blanco en ambos modos', () => {
  assert.ok(contraste(COLORES_CLAROS.primary, '#ffffff') >= 4.5);
  assert.ok(contraste(COLORES_OSCUROS.primary, '#ffffff') >= 3);
  assert.ok(contraste(COLORES_OSCUROS.primary, COLORES_OSCUROS.card) >= 3);
});

test('cada tema tiene adornos: emoji, frase, franja de colores y decoraciones', () => {
  for (const tema of TEMAS_MES) {
    assert.ok(tema.emoji.length > 0 && tema.frase.length > 0, tema.id);
    assert.ok(tema.franja.length >= 3, tema.id);
    tema.franja.forEach((color) => assert.match(color, HEX, tema.id));
    assert.ok(tema.decoraciones.length >= 3, tema.id);
  }
});
