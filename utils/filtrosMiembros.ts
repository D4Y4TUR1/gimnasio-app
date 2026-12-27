// Filtro y búsqueda de la lista de miembros.

export type FiltroMiembros = 'Todos' | 'Por Vencer' | 'Activos' | 'Vencidos';

/** Filtros de la pantalla: los de estado más la vista de archivados. */
export type FiltroLista = FiltroMiembros | 'Archivados';

/** Rangos rápidos del filtro "Por Vencer" (días desde hoy; 0 = solo los que vencen hoy). */
export const OPCIONES_DIAS_POR_VENCER = [0, 3, 7, 15, 30, 60] as const;
export const DIAS_POR_VENCER_PREDETERMINADO = 7;
export const DIAS_POR_VENCER_MAXIMO = 365;

/** Días guardados (texto) → número válido entre 0 y 365; si no, el predeterminado (7). */
export const leerDiasPorVencer = (texto: string | null): number => {
  if (texto === null || !/^\d{1,3}$/.test(texto.trim())) return DIAS_POR_VENCER_PREDETERMINADO;
  const dias = Number(texto.trim());
  return dias <= DIAS_POR_VENCER_MAXIMO ? dias : DIAS_POR_VENCER_PREDETERMINADO;
};

/** "Hoy", "Hasta mañana" o "15 días" (el rango siempre empieza hoy). */
export const etiquetaDias = (dias: number) => (dias === 0 ? 'Hoy' : dias === 1 ? 'Hasta mañana' : `${dias} días`);

type MiembroFiltrable = {
  nombre: string;
  fechaVencimiento: Date;
  inscripciones: { fecha: Date }[];
};

/**
 * Aplica el filtro de estado y la búsqueda por nombre o por fecha (vencimiento o inscripción,
 * en formato dd/mm/aaaa). "Por Vencer" incluye los que vencen desde hoy hasta dentro de
 * `diasAviso` días.
 */
export const filtrarMiembros = <T extends MiembroFiltrable>(
  miembros: T[],
  filtro: FiltroMiembros,
  busqueda: string,
  diasAviso: number,
  ahora = new Date(),
): T[] => {
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const fechaLimite = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + diasAviso, 23, 59, 59, 999);

  let resultado = miembros;
  if (filtro === 'Activos') {
    resultado = miembros.filter((m) => m.fechaVencimiento >= hoy);
  } else if (filtro === 'Vencidos') {
    resultado = miembros.filter((m) => m.fechaVencimiento < hoy);
  } else if (filtro === 'Por Vencer') {
    resultado = miembros.filter((m) => m.fechaVencimiento >= hoy && m.fechaVencimiento <= fechaLimite);
  }

  const query = busqueda.toLowerCase().trim();
  if (!query) return resultado;
  return resultado.filter((m) =>
    m.nombre.toLowerCase().includes(query)
    || m.fechaVencimiento.toLocaleDateString('es-PE').includes(query)
    || m.inscripciones.some((insc) => insc.fecha.toLocaleDateString('es-PE').includes(query)),
  );
};
