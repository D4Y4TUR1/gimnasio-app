import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import { OPCIONES_POR_PAGINA, type Pagina, type PorPagina } from '../../utils/paginacion';

type PaginacionProps = {
  pagina: Pagina<unknown>;
  porPagina: PorPagina;
  onCambiarPagina: (pagina: number) => void;
  onCambiarPorPagina: (porPagina: PorPagina) => void;
  colors: ThemeColors;
};

// Pie de la lista de miembros: rango mostrado, botones de página y cuántos ver por página.
const Paginacion = ({ pagina, porPagina, onCambiarPagina, onCambiarPorPagina, colors }: PaginacionProps) => {
  const styles = getStyles(colors);
  const hayAnterior = pagina.pagina > 1;
  const haySiguiente = pagina.pagina < pagina.totalPaginas;

  return (
    <View style={styles.container}>
      <Text style={styles.rango}>
        Mostrando {pagina.desde}–{pagina.hasta} de {pagina.total} {pagina.total === 1 ? 'miembro' : 'miembros'}
      </Text>

      {pagina.totalPaginas > 1 && (
        <View style={styles.navegacion}>
          <TouchableOpacity
            style={[styles.botonPagina, !hayAnterior && styles.botonDeshabilitado]}
            onPress={() => onCambiarPagina(pagina.pagina - 1)}
            disabled={!hayAnterior}
            accessibilityRole="button"
            accessibilityLabel="Página anterior"
          >
            <Ionicons name="chevron-back" size={18} color={colors.primary} />
            <Text style={styles.botonPaginaTexto}>Anterior</Text>
          </TouchableOpacity>
          <Text style={styles.numeroPagina}>
            {pagina.pagina} / {pagina.totalPaginas}
          </Text>
          <TouchableOpacity
            style={[styles.botonPagina, !haySiguiente && styles.botonDeshabilitado]}
            onPress={() => onCambiarPagina(pagina.pagina + 1)}
            disabled={!haySiguiente}
            accessibilityRole="button"
            accessibilityLabel="Página siguiente"
          >
            <Text style={styles.botonPaginaTexto}>Siguiente</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.porPagina}>
        <Text style={styles.porPaginaTexto}>Ver por página:</Text>
        {OPCIONES_POR_PAGINA.map((opcion) => {
          const activa = opcion === porPagina;
          return (
            <TouchableOpacity
              key={opcion}
              style={[styles.opcion, activa && styles.opcionActiva]}
              onPress={() => onCambiarPorPagina(opcion)}
              accessibilityRole="button"
              accessibilityState={{ selected: activa }}
            >
              <Text style={[styles.opcionTexto, activa && styles.opcionTextoActiva]}>
                {opcion === 'todos' ? 'Todos' : opcion}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { marginHorizontal: 16, marginTop: 8, paddingVertical: 12, alignItems: 'center' },
  rango: { color: colors.textSecondary, fontSize: 13, marginBottom: 10 },
  navegacion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  botonPagina: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  botonDeshabilitado: { opacity: 0.4 },
  botonPaginaTexto: { color: colors.primary, fontWeight: 'bold', fontSize: 14, marginHorizontal: 4 },
  numeroPagina: { color: colors.text, fontWeight: 'bold', fontSize: 15, marginHorizontal: 16 },
  porPagina: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  porPaginaTexto: { color: colors.textSecondary, fontSize: 13, marginRight: 6 },
  opcion: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginHorizontal: 3,
    marginVertical: 3,
  },
  opcionActiva: { backgroundColor: colors.primary, borderColor: colors.primary },
  opcionTexto: { color: colors.text, fontSize: 13, fontWeight: '600' },
  opcionTextoActiva: { color: '#FFFFFF' },
});

export default Paginacion;
