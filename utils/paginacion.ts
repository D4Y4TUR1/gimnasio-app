// Paginación de la lista de miembros.

/** Cantidades que se pueden elegir en "Ver por página". */
export const OPCIONES_POR_PAGINA = [10, 20, 50, 'todos'] as const;
export type PorPagina = (typeof OPCIONES_POR_PAGINA)[number];
export const POR_PAGINA_PREDETERMINADO: PorPagina = 20;

/** Convierte lo guardado en AsyncStorage; si no es una opción válida, la predeterminada. */
export const leerPorPagina = (texto: string | null): PorPagina =>
  OPCIONES_POR_PAGINA.find((opcion) => String(opcion) === texto) ?? POR_PAGINA_PREDETERMINADO;

export type Pagina<T> = {
  items: T[];
  /** Página mostrada (1, 2, …), ya ajustada al rango válido. */
  pagina: number;
  totalPaginas: number;
  /** Posición del primer y del último elemento mostrado (desde 1); 0 y 0 si no hay ninguno. */
  desde: number;
  hasta: number;
  total: number;
};

/**
 * Elementos de la página pedida. Si la página ya no existe (p. ej. se archivó al único miembro
 * de la última página), se muestra la última que sí existe.
 */
export const paginar = <T>(items: T[], pagina: number, porPagina: PorPagina): Pagina<T> => {
  const total = items.length;
  if (porPagina === 'todos') {
    return { items, pagina: 1, totalPaginas: 1, desde: total > 0 ? 1 : 0, hasta: total, total };
  }
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const actual = Math.min(Math.max(1, Math.floor(pagina) || 1), totalPaginas);
  const inicio = (actual - 1) * porPagina;
  const visibles = items.slice(inicio, inicio + porPagina);
  return {
    items: visibles,
    pagina: actual,
    totalPaginas,
    desde: visibles.length > 0 ? inicio + 1 : 0,
    hasta: inicio + visibles.length,
    total,
  };
};
