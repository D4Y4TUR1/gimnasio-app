// Mensajes y enlaces de WhatsApp para contactar a los miembros.

import { NOMBRE_GIMNASIO } from './marca.ts';

const pad2 = (n: number) => String(n).padStart(2, '0');
const fechaCorta = (date: Date) => `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
const inicioDelDia = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** Número para wa.me: con el código de Perú (51) delante. */
export const numeroWhatsApp = (celular: string) => {
  const digitos = celular.replace(/\D/g, '');
  if (digitos.length === 11 && digitos.startsWith('51')) return digitos;
  return `51${digitos}`;
};

/**
 * Mensaje de vencimiento con el primer nombre del miembro: "vence hoy", "vence el …" o
 * "venció el …" según la fecha.
 */
export const mensajeVencimiento = (nombre: string, fechaVencimiento: Date, hoy = new Date()) => {
  const primerNombre = nombre.trim().split(/\s+/)[0] || nombre;
  const fecha = fechaCorta(fechaVencimiento);
  const diferencia = inicioDelDia(fechaVencimiento) - inicioDelDia(hoy);
  const estado = diferencia === 0
    ? `vence hoy (${fecha}). ¿Te ayudamos a renovarla?`
    : diferencia > 0
      ? `vence el ${fecha}. ¿Te ayudamos a renovarla?`
      : `venció el ${fecha}. ¡Te esperamos para renovarla!`;
  return `Hola ${primerNombre}, te saludamos de ${NOMBRE_GIMNASIO}. Tu membresía ${estado} 💪`;
};

/** Enlace que abre el chat con el mensaje ya escrito (el miembro decide si lo envía). */
export const urlWhatsApp = (celular: string, mensaje?: string) => {
  const base = `https://wa.me/${numeroWhatsApp(celular)}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
};
