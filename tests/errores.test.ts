// Reporte de errores (utils/errores.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { opcionesSentry } from '../utils/errores.ts';

test('Sentry queda apagado sin clave o en desarrollo', () => {
  assert.equal(opcionesSentry(undefined, false), null);
  assert.equal(opcionesSentry('', false), null);
  assert.equal(opcionesSentry('https://clave@sentry.io/1', true), null);
});

test('sin datos personales ni lo que se escribe en la consola', () => {
  const opciones = opcionesSentry('https://clave@sentry.io/1', false)!;
  assert.equal(opciones.sendDefaultPii, false);
  assert.equal(opciones.tracesSampleRate, 0);
  assert.equal(opciones.beforeBreadcrumb({ category: 'console' }), null);
  assert.deepEqual(opciones.beforeBreadcrumb({ category: 'navigation' }), { category: 'navigation' });
});

test('el entorno es el canal de la versión instalada', () => {
  assert.equal(opcionesSentry('https://clave@sentry.io/1', false)!.environment, 'preview');
  assert.equal(opcionesSentry('https://clave@sentry.io/1', false, 'production')!.environment, 'production');
});
