// Emojis de la animación de los temas y saludos (components/ui/LluviaEmojis.tsx).
// Las posiciones, tamaños y tiempos salen de un generador con semilla: con la misma semilla
// siempre se obtiene la misma lluvia (se puede probar y no depende de Math.random al dibujar).

export type Particula = {
  emoji: string;
  /** Posición horizontal (px desde la izquierda). */
  x: number;
  /** Tamaño del emoji (px). */
  tamano: number;
  /** Espera antes de aparecer (ms). */
  retraso: number;
  /** Cuánto tarda en cruzar la pantalla (ms). */
  duracion: number;
  /** Desvío lateral a mitad de camino (px, a la izquierda si es negativo). */
  deriva: number;
  /** Giro total (grados). */
  giro: number;
};

/** Generador pseudoaleatorio mulberry32: números en [0, 1) a partir de una semilla entera. */
export const generadorConSemilla = (semilla: number) => {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Número entero a partir de un texto (hash FNV-1a): textos distintos, semillas distintas. */
export const semillaDeTexto = (texto: string) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
};

export const crearParticulas = (
  semilla: number,
  cantidad: number,
  anchoPantalla: number,
  decoraciones: readonly string[],
): Particula[] => {
  if (decoraciones.length === 0) return [];
  const azar = generadorConSemilla(semilla);
  const entre = (min: number, max: number) => min + azar() * (max - min);
  return Array.from({ length: cantidad }, (_, i) => {
    const tamano = Math.round(entre(18, 32));
    return {
      emoji: decoraciones[i % decoraciones.length],
      x: Math.round(entre(0, Math.max(0, anchoPantalla - tamano))),
      tamano,
      retraso: Math.round(entre(0, 1800)),
      duracion: Math.round(entre(3500, 6000)),
      deriva: Math.round(entre(-40, 40)),
      giro: Math.round(entre(-180, 180)),
    };
  });
};
