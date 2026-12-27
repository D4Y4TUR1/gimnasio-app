// Colores base de los modos claro y oscuro (context/ThemeContext.tsx). El tema del mes solo
// reemplaza `primary` (utils/temasMes.ts).

/** Colores del tema: los usan todas las pantallas a través de useTheme(). */
export type ThemeColors = {
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  primary: string;
};

export const COLORES_CLAROS: ThemeColors = {
  background: '#f0f2f5',
  card: '#fff',
  text: '#000',
  textSecondary: '#666',
  border: '#ddd',
  primary: '#6200ee',
};

export const COLORES_OSCUROS: ThemeColors = {
  background: '#121212',
  card: '#1e1e1e',
  text: '#fff',
  textSecondary: '#aaa',
  border: '#333',
  // Antes #bb86fc: con texto blanco encima (botones, filtros elegidos) no se leía bien.
  primary: '#9d6cf0',
};
