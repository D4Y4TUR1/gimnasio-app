// Zonas táctiles de los gráficos de react-native-chart-kit, que no avisan qué barra se tocó
// (BarChart no tiene onDataPointClick y los puntos de LineChart son muy pequeños para tocarlos).
//
// chart-kit reserva a la izquierda `style.paddingRight` (64 px por defecto) para las etiquetas
// del eje Y y reparte el resto en partes iguales, una por dato:
// - BarChart: la barra i empieza en 64 + i·paso (más medio ancho de barra).
// - LineChart: el punto i está en 64 + i·paso.
// con paso = (ancho − 64) / cantidad.

export const CHART_KIT_PADDING_LEFT = 64;

export type ZonaToque = { left: number; width: number };

/**
 * Una franja vertical por dato, del ancho de su espacio: tocar en cualquier parte de la columna
 * (no solo sobre la barra o el punto) lo selecciona.
 */
export const zonasDeToque = (
  cantidad: number,
  anchoGrafico: number,
  tipo: 'barras' | 'linea',
): ZonaToque[] => {
  if (cantidad <= 0) return [];
  const paso = (anchoGrafico - CHART_KIT_PADDING_LEFT) / cantidad;
  return Array.from({ length: cantidad }, (_, i) => {
    // En las barras la franja es el espacio de la barra.
    if (tipo === 'barras') return { left: CHART_KIT_PADDING_LEFT + i * paso, width: paso };
    // En la línea, centrada en el punto. La primera no sale del gráfico por la izquierda y la
    // última llega hasta el borde derecho (chart-kit deja ahí medio espacio libre).
    const centro = CHART_KIT_PADDING_LEFT + i * paso;
    const izquierda = Math.max(0, centro - paso / 2);
    const derecha = i === cantidad - 1 ? anchoGrafico : centro + paso / 2;
    return { left: izquierda, width: derecha - izquierda };
  });
};
