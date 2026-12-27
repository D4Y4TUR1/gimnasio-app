import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import type { Saludo } from '../../utils/saludos';
import { semillaDeTexto } from '../../utils/particulas';
import LluviaEmojis from '../ui/LluviaEmojis';

type SaludoModalProps = {
  /** Saludo a mostrar; null lo cierra. */
  saludo: Saludo | null;
  onClose: () => void;
};

// Tarjeta del saludo de una fecha especial (utils/saludos.ts), con su lluvia de emojis.
const SaludoModal = ({ saludo, onClose }: SaludoModalProps) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  // Se guarda el último saludo para que la tarjeta siga visible mientras el Modal se desvanece.
  const [mostrado, setMostrado] = useState(saludo);
  if (saludo && saludo !== mostrado) setMostrado(saludo);

  return (
    <Modal visible={saludo !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {mostrado && (
        <View style={styles.overlay}>
          <LluviaEmojis key={mostrado.clave} semilla={semillaDeTexto(mostrado.clave)} decoraciones={mostrado.decoraciones} efecto={mostrado.efecto} cantidad={20} />
          <View style={[styles.tarjeta, { borderColor: colors.primary }]}>
            <Text style={styles.emoji}>{mostrado.emoji}</Text>
            <Text style={styles.titulo}>{mostrado.titulo}</Text>
            <ScrollView style={styles.mensajeScroll} contentContainerStyle={styles.mensajeContenido}>
              <Text style={styles.mensaje}>{mostrado.mensaje}</Text>
            </ScrollView>
            <TouchableOpacity style={[styles.boton, { backgroundColor: colors.primary }]} onPress={onClose} accessibilityRole="button">
              <Text style={styles.botonTexto}>Gracias 💙</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </Modal>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', padding: 24 },
  tarjeta: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 2,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    maxHeight: '85%',
    alignItems: 'center',
    elevation: 10,
  },
  emoji: { fontSize: 56, marginBottom: 8 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 14 },
  // flexShrink: si el mensaje no cabe en la tarjeta (85 % de la pantalla), se desplaza y el botón sigue visible.
  mensajeScroll: { alignSelf: 'stretch', flexGrow: 0, flexShrink: 1 },
  mensajeContenido: { paddingBottom: 4 },
  mensaje: { fontSize: 16, lineHeight: 24, color: colors.text, textAlign: 'center' },
  boton: { marginTop: 18, paddingVertical: 12, paddingHorizontal: 32, borderRadius: 24 },
  botonTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

export default SaludoModal;
