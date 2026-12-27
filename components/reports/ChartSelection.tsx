import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import { type ZonaToque } from './chartTouch';

/** Lo que se muestra al tocar una barra o un punto. */
export type DetallePunto = { titulo: string; lineas: string[] };

/** Color de la barra o el punto seleccionado (resalta sobre el azul de los gráficos). */
export const COLOR_SELECCION = '#ff8f00';
/**
 * Barras sin seleccionar. Las barras se dibujan sin la línea superior de chart-kit (que no se
 * puede recolorear y quedaría azul sobre la barra naranja), así que el azul es algo más intenso
 * que el 10 % que chart-kit usa por defecto.
 */
export const COLOR_BARRA = 'rgba(30, 136, 229, 0.35)';

type CapaDeToqueProps = {
  zonas: ZonaToque[];
  alto: number;
  /** Para lectores de pantalla: qué se selecciona en cada zona. */
  etiquetas: string[];
  onTocar: (indice: number) => void;
};

/** Franjas transparentes encima del gráfico; cada una selecciona su barra o punto. */
export const CapaDeToque = ({ zonas, alto, etiquetas, onTocar }: CapaDeToqueProps) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
    {zonas.map((zona, indice) => (
      <Pressable
        key={indice}
        style={{ position: 'absolute', top: 0, height: alto, left: zona.left, width: zona.width }}
        onPress={() => onTocar(indice)}
        accessibilityRole="button"
        accessibilityLabel={etiquetas[indice]}
      />
    ))}
  </View>
);

type DetalleSeleccionProps = {
  detalle: DetallePunto | null;
  /** Texto cuando no hay nada seleccionado ("Toca una barra para ver el detalle."). */
  pista: string;
  onCerrar: () => void;
  colors: ThemeColors;
};

/** Tarjeta con el detalle de lo seleccionado, debajo del gráfico. */
export const DetalleSeleccion = ({ detalle, pista, onCerrar, colors }: DetalleSeleccionProps) => {
  const styles = getStyles(colors);
  if (!detalle) return <Text style={styles.pista}>{pista}</Text>;
  return (
    <View style={styles.tarjeta}>
      <View style={styles.marca} />
      <View style={styles.contenido}>
        <Text style={styles.titulo}>{detalle.titulo}</Text>
        {detalle.lineas.map((linea) => (
          <Text key={linea} style={styles.linea}>{linea}</Text>
        ))}
      </View>
      <TouchableOpacity onPress={onCerrar} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar detalle">
        <Ionicons name="close" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  pista: { textAlign: 'center', color: colors.textSecondary, fontSize: 12, marginBottom: 4 },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 4,
    marginBottom: 4,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLOR_SELECCION,
    backgroundColor: colors.card,
  },
  marca: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLOR_SELECCION, marginTop: 5, marginRight: 10 },
  contenido: { flex: 1 },
  titulo: { color: colors.text, fontWeight: 'bold', fontSize: 15, marginBottom: 4 },
  linea: { color: colors.textSecondary, fontSize: 14, marginTop: 2 },
});
