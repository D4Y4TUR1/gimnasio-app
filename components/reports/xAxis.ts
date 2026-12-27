// Configuración compartida del eje X para los gráficos de reportes (react-native-chart-kit).
// Todas las etiquetas del eje X se muestran en vertical: se leen de abajo hacia arriba,
// terminan justo debajo del eje y quedan centradas en su barra o punto.

// Espacio que react-native-chart-kit reserva a la izquierda para el eje Y.
const Y_AXIS_WIDTH = 64;
// Ancho base de cada barra en react-native-chart-kit (se escala con barPercentage).
const BAR_BASE_WIDTH = 32;
// react-native-chart-kit dibuja el eje X al 75% de la altura más un margen superior de 16px;
// lo que queda debajo es el espacio para las etiquetas del eje X.
const LABEL_AREA_RATIO = 0.25;
const CHART_PADDING_TOP = 16;
// react-native-chart-kit coloca las etiquetas 24px por debajo del eje.
const CHART_KIT_LABEL_GAP = 24;
const GAP_BELOW_AXIS = 6;

export const X_LABEL_FONT_SIZE = 10;
const MIN_LABEL_SPACING = X_LABEL_FONT_SIZE + 4;
// Ancho aproximado de un carácter con X_LABEL_FONT_SIZE.
const CHAR_WIDTH = X_LABEL_FONT_SIZE * 0.6;

/** Props del componente de gráfico para girar las etiquetas del eje X. */
export const verticalXAxisProps = {
  verticalLabelRotation: -90,
  xLabelsOffset: GAP_BELOW_AXIS - CHART_KIT_LABEL_GAP,
};

/** Se pasa en chartConfig.propsForVerticalLabels (react-native-chart-kit lo aplica al final). */
export const verticalXAxisLabelProps = {
  fontSize: X_LABEL_FONT_SIZE,
  // El final del texto queda pegado al eje, sin importar su largo.
  textAnchor: 'end' as const,
  // Desplaza el texto girado para centrarlo sobre la barra o el punto.
  dy: X_LABEL_FONT_SIZE * 0.35,
};

const slotWidth = (count: number, chartWidth: number) =>
  (chartWidth - Y_AXIS_WIDTH) / Math.max(count, 1);

/** Si hay más etiquetas de las que caben, muestra solo una cada N para que no se encimen. */
export const thinLabels = (labels: string[], chartWidth: number): string[] => {
  const maxLabels = Math.max(1, Math.floor((chartWidth - Y_AXIS_WIDTH) / MIN_LABEL_SPACING));
  const step = Math.ceil(labels.length / maxLabels);
  return step <= 1 ? labels : labels.map((label, i) => (i % step === 0 ? label : ''));
};

/** Cantidad de caracteres que caben en una etiqueta vertical para la altura dada del gráfico. */
export const getMaxLabelChars = (chartHeight: number): number =>
  Math.floor((chartHeight * LABEL_AREA_RATIO - CHART_PADDING_TOP - GAP_BELOW_AXIS) / CHAR_WIDTH);

export const truncateLabel = (label: string, maxChars: number): string =>
  label.length > maxChars ? `${label.slice(0, maxChars - 1).trimEnd()}…` : label;

/** Ancho de barra relativo para que las barras no se monten cuando hay muchas. */
export const getBarPercentage = (count: number, chartWidth: number): number =>
  Math.min(1, (slotWidth(count, chartWidth) * 0.6) / BAR_BASE_WIDTH);

/** Radio de los puntos del gráfico de líneas según cuántos puntos hay. */
export const getDotRadius = (count: number, chartWidth: number): number =>
  Math.max(2, Math.min(6, Math.floor(slotWidth(count, chartWidth) / 3)));
