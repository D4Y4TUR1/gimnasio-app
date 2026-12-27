import React from 'react';
import { Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';

type SettingItemProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  text: string;
  colors: ThemeColors;
  /** Contenido a la derecha; si no se pasa, se muestra una flecha. */
  rightContent?: React.ReactNode;
  /** Si no se pasa, el ítem no es tocable. */
  onPress?: () => void;
  isExporting?: boolean;
};

// Componente de un Item de Configuración Reutilizable
const SettingItem = ({ icon, text, rightContent, onPress, colors, isExporting = false }: SettingItemProps) => {
  const styles = getStyles(colors);
  
  let finalRightContent = rightContent;
  if (isExporting) {
    finalRightContent = <ActivityIndicator size="small" color={colors.primary} />;
  } else if (!rightContent) {
    finalRightContent = <Ionicons name="chevron-forward-outline" size={20} color={colors.textSecondary} />;
  }
  
  return (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress || isExporting}>
      <Ionicons name={icon} size={24} color={colors.textSecondary} />
      <Text style={styles.settingText}>{text}</Text>
      {finalRightContent}
    </TouchableOpacity>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  settingText: {
    flex: 1,
    marginLeft: 15,
    fontSize: 16,
    color: colors.text,
  },
});

export default SettingItem;
