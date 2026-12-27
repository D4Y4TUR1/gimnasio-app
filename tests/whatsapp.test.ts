// Mensajes y enlaces de WhatsApp (utils/whatsapp.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mensajeVencimiento, numeroWhatsApp, urlWhatsApp } from '../utils/whatsapp.ts';

const hoy = new Date(2026, 10, 25, 10, 0); // 25/11/2026

test('numeroWhatsApp agrega el 51 solo si falta', () => {
  assert.equal(numeroWhatsApp('987654321'), '51987654321');
  assert.equal(numeroWhatsApp('987 654 321'), '51987654321');
  assert.equal(numeroWhatsApp('+51 987 654 321'), '51987654321');
  assert.equal(numeroWhatsApp('51987654321'), '51987654321');
});

test('mensaje según la fecha de vencimiento, con el primer nombre', () => {
  assert.equal(
    mensajeVencimiento('Ana Pérez', new Date(2026, 10, 25, 23, 59), hoy),
    'Hola Ana, te saludamos de Gimnasio Demo. Tu membresía vence hoy (25/11/2026). ¿Te ayudamos a renovarla? 💪',
  );
  assert.equal(
    mensajeVencimiento('Beto', new Date(2026, 11, 2, 23, 59), hoy),
    'Hola Beto, te saludamos de Gimnasio Demo. Tu membresía vence el 02/12/2026. ¿Te ayudamos a renovarla? 💪',
  );
  assert.equal(
    mensajeVencimiento('  Carla  Díaz ', new Date(2026, 10, 20, 23, 59), hoy),
    'Hola Carla, te saludamos de Gimnasio Demo. Tu membresía venció el 20/11/2026. ¡Te esperamos para renovarla! 💪',
  );
});

test('urlWhatsApp codifica el mensaje', () => {
  assert.equal(urlWhatsApp('987654321'), 'https://wa.me/51987654321');
  const url = urlWhatsApp('987654321', 'Hola Ana, ¿todo bien? 💪');
  assert.ok(url.startsWith('https://wa.me/51987654321?text='));
  assert.equal(decodeURIComponent(url.split('?text=')[1]), 'Hola Ana, ¿todo bien? 💪');
});
