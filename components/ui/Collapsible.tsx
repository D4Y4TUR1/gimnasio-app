import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';

type CollapsibleProps = {
  title: string;
  colors: ThemeColors;
  children?: React.ReactNode;
};

// Este componente recibe un 'title' y los 'children' que se mostrarán/ocultarán.
const Collapsible = ({ title, children, colors }: CollapsibleProps) => {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.header} 
        onPress={() => setIsCollapsed(!isCollapsed)}
        activeOpacity={0.8}
      >
        <Text style={styles.title}>{title}</Text>
        <Ionicons 
          name={isCollapsed ? 'chevron-down-outline' : 'chevron-up-outline'} 
          size={22} 
          color={colors.textSecondary} 
        />
      </TouchableOpacity>
      {!isCollapsed && (
        <View style={styles.content}>
          {children}
        </View>
      )}
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    backgroundColor: colors.background, // Un color ligeramente diferente para distinguirlo
    borderRadius: 8,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.border
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  content: {
    paddingTop: 10,
    paddingBottom: 5,
  },
});

export default Collapsible;
