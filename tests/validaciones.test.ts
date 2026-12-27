// Validación de formularios (utils/validaciones.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buscarNombreRepetido,
  normalizarNombre,
  validarCelular,
  validarDuracion,
  validarEdad,
  validarPrecio,
} from '../utils/validaciones.ts';

const valor = <T>(r: { ok: boolean; valor?: T; error?: string }) => (r.ok ? r.valor : `ERROR: ${r.error}`);

describe('validarEdad', () => {
  test('opcional: vacío es válido', () => assert.equal(valor(validarEdad('  ')), ''));
  test('entero entre 5 y 100', () => {
    assert.equal(valor(validarEdad(' 25 ')), '25');
    assert.equal(valor(validarEdad('05')), '5');
  });
  test('rechaza texto, decimales y fuera de rango', () => {
    for (const t of ['abc', '25.5', '-3', '4', '101', '1000']) {
      assert.equal(validarEdad(t).ok, false, t);
    }
  });
});

describe('validarCelular', () => {
  test('opcional: vacío es válido', () => assert.equal(valor(validarCelular('')), ''));
  test('normaliza a 9 dígitos', () => {
    for (const t of ['987654321', '987 654 321', '987-654-321', '+51 987 654 321', '51987654321', '(+51) 987654321']) {
      assert.equal(valor(validarCelular(t)), '987654321', t);
    }
  });
  test('rechaza fijos, longitudes incorrectas y letras', () => {
    for (const t of ['014567890', '98765432', '9876543210', '+1 555 123 4567', '98765432a']) {
      assert.equal(validarCelular(t).ok, false, t);
    }
  });
});

describe('validarPrecio', () => {
  test('acepta enteros, punto y coma decimal', () => {
    assert.equal(valor(validarPrecio('80')), 80);
    assert.equal(valor(validarPrecio('79.90')), 79.9);
    assert.equal(valor(validarPrecio(' 79,5 ')), 79.5);
  });
  test('rechaza cero, negativos, texto y más de 2 decimales', () => {
    for (const t of ['0', '0.00', '-10', 'abc', '', '10.999', '1e3']) {
      assert.equal(validarPrecio(t).ok, false, t);
    }
  });
});

describe('validarDuracion', () => {
  test('enteros positivos dentro del máximo', () => {
    assert.equal(valor(validarDuracion('3', 'meses')), 3);
    assert.equal(valor(validarDuracion('30', 'dias')), 30);
    assert.equal(valor(validarDuracion('24', 'meses')), 24);
    assert.equal(valor(validarDuracion('365', 'dias')), 365);
  });
  test('rechaza cero, decimales y excesos', () => {
    assert.equal(validarDuracion('0', 'dias').ok, false);
    assert.equal(validarDuracion('1.5', 'meses').ok, false);
    assert.equal(validarDuracion('25', 'meses').ok, false);
    assert.equal(validarDuracion('366', 'dias').ok, false);
  });
});

test('normalizarNombre ignora acentos, mayúsculas y espacios', () => {
  assert.equal(normalizarNombre('  José   PÉREZ '), 'jose perez');
});

test('buscarNombreRepetido excluye al miembro que se edita', () => {
  const miembros = [{ id: 'a', nombre: 'José Pérez' }, { id: 'b', nombre: 'Ana Ruiz' }];
  assert.equal(buscarNombreRepetido('jose perez', miembros)?.id, 'a');
  assert.equal(buscarNombreRepetido('José Pérez', miembros, 'a'), undefined);
  assert.equal(buscarNombreRepetido('Carla', miembros), undefined);
});
