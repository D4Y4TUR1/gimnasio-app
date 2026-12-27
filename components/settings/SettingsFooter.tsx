import * as Application from 'expo-application';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ThemeColors } from '../../context/ThemeContext';
import { NOMBRE_GIMNASIO } from '../../utils/marca';

type SettingsFooterProps = {
  colors: ThemeColors;
};

const SettingsFooter = ({ colors }: SettingsFooterProps) => {
  const styles = getStyles(colors);
  const version = Application.nativeApplicationVersion;
  return (
    <View style={styles.footer}>
      <Text style={styles.footerText}>{NOMBRE_GIMNASIO}{version ? ` · v${version}` : ''}</Text>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  footer: { padding: 20, paddingBottom: 25, backgroundColor: colors.background },
  footerText: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', lineHeight: 18 },
});

export default SettingsFooter;
