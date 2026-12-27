import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

type Props = {
  /** Diámetro del logo. */
  tamano: number;
  style?: StyleProp<ViewStyle>;
};

/** Logo genérico del gimnasio (login, menú ☰ y carga): una pesa sobre el color principal. */
const LogoGimnasio = ({ tamano, style }: Props) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.circulo,
        { width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: colors.primary },
        style,
      ]}
    >
      <Ionicons name="barbell" size={Math.round(tamano * 0.6)} color="white" />
    </View>
  );
};

const styles = StyleSheet.create({
  circulo: { alignItems: 'center', justifyContent: 'center' },
});

export default LogoGimnasio;
