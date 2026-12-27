// Validación de los formularios de miembros y planes.

export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: string };

const ok = <T>(valor: T): Resultado<T> => ({ ok: true, valor });
const fallo = <T>(error: string): Resultado<T> => ({ ok: false, error });

export const EDAD_MINIMA = 5;
export const EDAD_MAXIMA = 100;

/** Edad opcional; si se escribe, un entero entre 5 y 100. Se guarda como texto, como antes. */
export const validarEdad = (texto: string): Resultado<string> => {
  const t = texto.trim();
  if (t === '') return ok('');
  if (!/^\d{1,3}$/.test(t)) return fallo('La edad debe ser un número entero.');
  const edad = Number(t);
  if (edad < EDAD_MINIMA || edad > EDAD_MAXIMA) {
    return fallo(`La edad debe estar entre ${EDAD_MINIMA} y ${EDAD_MAXIMA} años.`);
  }
  return ok(String(edad));
};

/**
 * Celular peruano opcional. Acepta espacios, guiones y el prefijo +51 / 51, y lo guarda
 * como 9 dígitos que empiezan con 9 (WhatsApp agrega el 51 al abrir el chat).
 */
export const validarCelular = (texto: string): Resultado<string> => {
  const sinSeparadores = texto.trim().replace(/[\s\-().]/g, '');
  if (sinSeparadores === '') return ok('');
  let digitos = sinSeparadores.replace(/^\+/, '');
  if (!/^\d+$/.test(digitos)) return fallo('El celular solo puede tener números.');
  if (digitos.length === 11 && digitos.startsWith('51')) digitos = digitos.slice(2);
  if (digitos.length !== 9 || !digitos.startsWith('9')) {
    return fallo('El celular debe tener 9 dígitos y empezar con 9 (por ejemplo 987 654 321).');
  }
  return ok(digitos);
};

/** Precio de un plan: número mayor que 0, con hasta 2 decimales (acepta coma decimal). */
export const validarPrecio = (texto: string): Resultado<number> => {
  const t = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return fallo('El precio debe ser un número, por ejemplo 80 o 79.90.');
  const precio = Number(t);
  if (precio <= 0) return fallo('El precio debe ser mayor que 0.');
  return ok(precio);
};

export const DURACION_MAXIMA = { meses: 24, dias: 365 } as const;

/** Duración de un plan: entero mayor que 0, hasta 24 meses o 365 días. */
export const validarDuracion = (texto: string, tipo: 'meses' | 'dias'): Resultado<number> => {
  const t = texto.trim();
  if (!/^\d+$/.test(t)) return fallo('La duración debe ser un número entero.');
  const duracion = Number(t);
  if (duracion <= 0) return fallo('La duración debe ser mayor que 0.');
  if (duracion > DURACION_MAXIMA[tipo]) {
    return fallo(`La duración no puede superar ${DURACION_MAXIMA[tipo]} ${tipo === 'meses' ? 'meses' : 'días'}.`);
  }
  return ok(duracion);
};

/** Nombre para comparar: sin acentos, en minúsculas y con espacios simples. */
export const normalizarNombre = (nombre: string) =>
  nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Otro miembro con el mismo nombre (sin contar `excluirId`, el que se está editando). */
export const buscarNombreRepetido = <T extends { id: string; nombre: string }>(
  nombre: string,
  miembros: T[],
  excluirId?: string,
): T | undefined => {
  const buscado = normalizarNombre(nombre);
  return miembros.find((m) => m.id !== excluirId && normalizarNombre(m.nombre) === buscado);
};
