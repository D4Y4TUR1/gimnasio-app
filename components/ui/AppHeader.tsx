import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import { useHoy } from '../../hooks/useHoy';
import { type Saludo, saludoDelDia } from '../../utils/saludos';
import SaludoModal from '../saludos/SaludoModal';
import MenuNavegacion from './MenuNavegacion';

type AppHeaderProps = {
  title: string;
};

// Encabezado compacto de cada sección: botón ☰ (abre el menú de secciones) y el título.
// Reemplaza al título grande de cada pantalla y a la barra de pestañas inferior.
// - Con un tema del mes (utils/temasMes.ts) muestra su adorno, que al tocarlo repite la
//   animación, y una franja de colores debajo.
// - En una fecha especial (utils/saludos.ts) muestra un 🎁 para volver a ver el saludo.
const AppHeader = ({ title }: AppHeaderProps) => {
  const { colors, temaMes, lanzarEfectoTema } = useTheme();
  const styles = getStyles(colors);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const hoy = useHoy();
  const saludoDeHoy = useMemo(() => saludoDelDia(hoy), [hoy]);
  const [saludoAbierto, setSaludoAbierto] = useState<Saludo | null>(null);

  return (
    <View>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setMenuAbierto(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Abrir menú"
        >
          <Ionicons name="menu" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text
          style={styles.title}
          numberOfLines={1}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {saludoDeHoy && (
          <TouchableOpacity
            style={styles.adorno}
            onPress={() => setSaludoAbierto(saludoDeHoy)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ver saludo"
          >
            <Text style={styles.adornoTexto}>🎁</Text>
          </TouchableOpacity>
        )}
        {temaMes && (
          <TouchableOpacity
            style={styles.adorno}
            onPress={lanzarEfectoTema}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Tema del mes: ${temaMes.nombre}`}
          >
            <Text style={styles.adornoTexto}>{temaMes.emoji}</Text>
          </TouchableOpacity>
        )}
        <MenuNavegacion visible={menuAbierto} onClose={() => setMenuAbierto(false)} />
        <SaludoModal saludo={saludoAbierto} onClose={() => setSaludoAbierto(null)} />
      </View>
      {temaMes && (
        <View style={styles.franja}>
          {temaMes.franja.map((color, indice) => (
            <View key={indice} style={[styles.segmento, { backgroundColor: color }]} />
          ))}
        </View>
      )}
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 8,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuButton: { padding: 6, marginRight: 8 },
  title: { flex: 1, fontSize: 19, fontWeight: 'bold', color: colors.text },
  adorno: { paddingHorizontal: 8, paddingVertical: 4 },
  adornoTexto: { fontSize: 22 },
  // Con borde inferior: un segmento blanco (bandera del Perú) se distingue en modo claro.
  franja: { flexDirection: 'row', height: 5, borderBottomWidth: 1, borderBottomColor: colors.border },
  segmento: { flex: 1 },
});

export default AppHeader;
