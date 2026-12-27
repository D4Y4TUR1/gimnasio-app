import React from 'react';
import { Text, StyleSheet } from 'react-native';
import * as Application from 'expo-application';
import SettingsSection from '../ui/SettingsSection';
import SettingItem from '../ui/SettingItem';
import type { ThemeColors } from '../../context/ThemeContext';

type SupportSettingsProps = {
  colors: ThemeColors;
  handleReportProblem: () => void;
};

const SupportSettings = ({ colors, handleReportProblem }: SupportSettingsProps) => {
  const styles = getStyles(colors);
  return (
    <SettingsSection title="INFORMACIÓN Y SOPORTE" colors={colors}>
      <SettingItem 
        icon="information-circle-outline"
        text="Versión de la App"
        colors={colors}
        rightContent={<Text style={styles.versionText}>{Application.nativeApplicationVersion}</Text>}
      />
      <SettingItem 
        icon="bug-outline" 
        text="Reportar un problema" 
        onPress={handleReportProblem} 
        colors={colors} 
      />
    </SettingsSection>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  versionText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
});

export default SupportSettings;
