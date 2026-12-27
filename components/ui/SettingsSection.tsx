import React from 'react';
import { Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../context/ThemeContext';

type SettingsSectionProps = {
  title: string;
  colors: ThemeColors;
  children?: React.ReactNode;
};

const SettingsSection = ({ title, children, colors }: SettingsSectionProps) => {
  const styles = getStyles(colors);
  return (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
});

export default SettingsSection;
