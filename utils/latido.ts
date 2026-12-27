// Ritmo del latido del logo en la pantalla de carga y la vibración que lo acompaña.

/** Un latido dura 600 ms (unos 100 por minuto). */
export const MS_LATIDO = 600;

/**
 * Momentos del latido en que el logo se agranda ("pum-pum"), en ms desde su comienzo (0,06 y 0,36
 * del latido), y cuánto dura cada golpe de vibración.
 */
export const GOLPES_LATIDO = [36, 216] as const;
export const MS_GOLPE = 35;

/**
 * Un latido para `Vibration.vibrate(patron, true)` en Android, que lo repite sin fin desde el
 * comienzo: espera hasta el primer golpe, vibra, espera, vibra, espera hasta el próximo latido y una
 * vibración de 0 ms al final, para que el largo sea par y cada vuelta empiece otra vez esperando.
 * Suma MS_LATIDO: si empieza a la vez que el logo, los golpes caen cuando el logo se agranda.
 */
export const PATRON_LATIDO = [
  GOLPES_LATIDO[0],
  MS_GOLPE,
  GOLPES_LATIDO[1] - GOLPES_LATIDO[0] - MS_GOLPE,
  MS_GOLPE,
  MS_LATIDO - GOLPES_LATIDO[1] - MS_GOLPE,
  0,
];

/** Cuánto falta para que empiece el próximo latido del logo, que ya lleva `desfaseMs` latiendo. */
export const esperaHastaElLatido = (desfaseMs: number): number =>
  (MS_LATIDO - (((desfaseMs % MS_LATIDO) + MS_LATIDO) % MS_LATIDO)) % MS_LATIDO;
