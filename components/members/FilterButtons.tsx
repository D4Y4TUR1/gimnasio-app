import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { ThemeColors } from '../../context/ThemeContext';
import type { FiltroLista } from '../../utils/filtrosMiembros';

// "Archivados" muestra los miembros archivados, que se pueden restaurar.
const FILTERS: FiltroLista[] = ['Todos', 'Por Vencer', 'Activos', 'Vencidos', 'Archivados'];

type FilterButtonsProps = {
  activeFilter: FiltroLista;
  setActiveFilter: (filtro: FiltroLista) => void;
  colors: ThemeColors;
};

const FilterButtons = ({ activeFilter, setActiveFilter, colors }: FilterButtonsProps) => {
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <TouchableOpacity
              key={filter}
              style={[styles.button, isActive && styles.activeButton]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text style={[styles.buttonText, isActive && styles.activeButtonText]}>
                {filter}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingLeft: 10, // Añadimos padding para que el scroll inicie bien
  },
  scrollContainer: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 10, // Espacio entre botones
  },
  activeButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  buttonText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  activeButtonText: {
    color: '#FFFFFF',
  },
});

export default FilterButtons;
