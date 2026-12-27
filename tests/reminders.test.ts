// Recordatorios locales de vencimiento (utils/reminders.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  getPendingReminders,
  getReminderDate,
  getUpcomingReminders,
  leerDiasRecordatorios,
  MAX_SCHEDULED_REMINDERS,
  recordatoriosHasta,
} from '../utils/reminders.ts';

// La app guarda el vencimiento como el último día válido a las 23:59:59.999.
const venc = (y: number, m: number, d: number) => new Date(y, m - 1, d, 23, 59, 59, 999);
const now = new Date(2026, 10, 24, 10, 0); // martes 24/11/2026 10:00

describe('getReminderDate: el día anterior al vencimiento, a la hora del miembro', () => {
  test('hora del miembro', () => {
    assert.equal(getReminderDate(venc(2026, 11, 26), '18:30').getTime(), new Date(2026, 10, 25, 18, 30).getTime());
  });
  test('sin hora → 08:00', () => {
    assert.equal(getReminderDate(venc(2026, 12, 1)).getTime(), new Date(2026, 10, 30, 8, 0).getTime());
  });
  test('hora inválida → 08:00 (y cruza de año)', () => {
    assert.equal(getReminderDate(venc(2027, 1, 1), 'xx').getTime(), new Date(2026, 11, 31, 8, 0).getTime());
  });
});

const miembros = [
  { id: 'hoy', nombre: 'Vence hoy', fechaVencimiento: venc(2026, 11, 24) }, // su aviso fue ayer
  { id: 'manana-8', nombre: 'Vence mañana 08:00', fechaVencimiento: venc(2026, 11, 25) }, // hoy 08:00, ya pasó
  { id: 'manana-20', nombre: 'Vence mañana 20:00', fechaVencimiento: venc(2026, 11, 25), horaNotificacion: '20:00' },
  { id: '5-dias', nombre: 'Vence en 5 días', fechaVencimiento: venc(2026, 11, 29) },
  { id: '20-dias', nombre: 'Vence en 20 días', fechaVencimiento: venc(2026, 12, 14) },
  { id: 'vencido', nombre: 'Vencido', fechaVencimiento: venc(2026, 10, 1) },
  { id: 'sin-fecha', nombre: 'Sin fecha', fechaVencimiento: null },
];

test('pendientes: solo avisos futuros, del más próximo al más lejano', () => {
  assert.deepEqual(getPendingReminders(miembros, now).map((r) => r.miembro.id), ['manana-20', '5-dias', '20-dias']);
});

test('próximos 7 días: incluye el aviso de hoy aunque ya se haya enviado', () => {
  assert.deepEqual(getUpcomingReminders(miembros, 7, now).map((r) => r.miembro.id), ['manana-8', 'manana-20', '5-dias']);
});

test('filtro de rango: solo hoy (1 día) o 30 días', () => {
  assert.deepEqual(getUpcomingReminders(miembros, 1, now).map((r) => r.miembro.id), ['manana-8', 'manana-20']);
  assert.deepEqual(getUpcomingReminders(miembros, 30, now).map((r) => r.miembro.id), ['manana-8', 'manana-20', '5-dias', '20-dias']);
});

test('leerDiasRecordatorios acepta solo las opciones del filtro', () => {
  assert.equal(leerDiasRecordatorios('0'), 0);
  assert.equal(leerDiasRecordatorios('30'), 30);
  for (const invalido of [null, '', '1', '2', '45', 'abc']) assert.equal(leerDiasRecordatorios(invalido), 7, String(invalido));
});

test('recordatoriosHasta incluye el último día, como el filtro "Por Vencer"', () => {
  // El aviso de "Vence en 5 días" se envía dentro de 4 días.
  assert.deepEqual(recordatoriosHasta(miembros, 0, now).map((r) => r.miembro.id), ['manana-8', 'manana-20']);
  assert.ok(!recordatoriosHasta(miembros, 3, now).some((r) => r.miembro.id === '5-dias'));
  assert.ok(recordatoriosHasta(miembros, 4, now).some((r) => r.miembro.id === '5-dias'));
});

test(`con muchos miembros se programan los ${MAX_SCHEDULED_REMINDERS} más próximos, en orden`, () => {
  const many = Array.from({ length: 150 }, (_, i) => ({
    id: String(i),
    nombre: `M${i}`,
    fechaVencimiento: venc(2026, 12, 1 + (i % 28)),
  }));
  const scheduled = getPendingReminders(many, now).slice(0, MAX_SCHEDULED_REMINDERS);
  assert.equal(scheduled.length, MAX_SCHEDULED_REMINDERS);
  for (let i = 1; i < scheduled.length; i++) {
    assert.ok(scheduled[i - 1].date <= scheduled[i].date);
  }
});
