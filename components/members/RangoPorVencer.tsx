import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import { DIAS_POR_VENCER_MAXIMO, etiquetaDias, OPCIONES_DIAS_POR_VENCER } from '../../utils/filtrosMiembros';

type RangoPorVencerProps = {
  /** Días hacia adelante del filtro "Por Vencer". */
  dias: number;
  onCambiar: (dias: number) => void;
  /** true si el filtro "Por Vencer" está aplicado (el botón se resalta). */
  activo: boolean;
  colors: ThemeColors;
};

// Botón junto al buscador para elegir el rango de "Por Vencer": hoy, 3, 7, 15, 30, 60 días u
// otra cantidad. Al elegir un rango se aplica el filtro "Por Vencer".
const RangoPorVencer = ({ dias, onCambiar, activo, colors }: RangoPorVencerProps) => {
  const styles = getStyles(colors);
  const [abierto, setAbierto] = useState(false);
  const [otro, setOtro] = useState('');
  const [error, setError] = useState('');

  const cerrar = () => {
    setAbierto(false);
    setOtro('');
    setError('');
  };

  const elegir = (valor: number) => {
    onCambiar(valor);
    cerrar();
  };

  const aplicarOtro = () => {
    const texto = otro.trim();
    const valor = Number(texto);
    if (!/^\d{1,3}$/.test(texto) || valor > DIAS_POR_VENCER_MAXIMO) {
      setError(`Escribe un número de días entre 0 y ${DIAS_POR_VENCER_MAXIMO}.`);
      return;
    }
    elegir(valor);
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.boton, activo && { borderColor: colors.primary }]}
        onPress={() => setAbierto(true)}
        accessibilityRole="button"
        accessibilityLabel={`Rango de Por Vencer: ${etiquetaDias(dias)}`}
      >
        <Ionicons name="calendar-outline" size={16} color={activo ? colors.primary : colors.textSecondary} />
        <Text style={[styles.botonTexto, activo && { color: colors.primary }]} numberOfLines={1}>{etiquetaDias(dias)}</Text>
        <Ionicons name="chevron-down" size={14} color={activo ? colors.primary : colors.textSecondary} />
      </TouchableOpacity>

      <Modal visible={abierto} transparent animationType="fade" onRequestClose={cerrar}>
        {/* La tarjeta sube con el teclado para que no tape "Otro" ni "Aplicar". */}
        <KeyboardAvoidingView behavior="padding" style={styles.teclado}>
          <Pressable style={styles.overlay} onPress={cerrar}>
            {/* Pressable interior: tocar la tarjeta no cierra el selector */}
            <Pressable style={styles.tarjeta} onPress={() => {}}>
              <Text style={styles.titulo}>Por vencer en…</Text>
              <Text style={styles.subtitulo}>Miembros cuya membresía vence desde hoy hasta el rango elegido.</Text>
              <View style={styles.opciones}>
                {OPCIONES_DIAS_POR_VENCER.map((opcion) => {
                  const elegida = opcion === dias;
                  return (
                    <TouchableOpacity
                      key={opcion}
                      style={[styles.opcion, elegida && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                      onPress={() => elegir(opcion)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: elegida }}
                    >
                      <Text style={[styles.opcionTexto, elegida && styles.opcionTextoElegida]}>{etiquetaDias(opcion)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={styles.otroFila}>
                <Text style={styles.otroEtiqueta}>Otro:</Text>
                <TextInput
                  style={styles.otroInput}
                  value={otro}
                  onChangeText={(texto) => { setOtro(texto); setError(''); }}
                  placeholder={String(dias)}
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="number-pad"
                  maxLength={3}
                  returnKeyType="done"
                  onSubmitEditing={aplicarOtro}
                />
                <Text style={styles.otroEtiqueta}>días</Text>
                <TouchableOpacity style={[styles.aplicar, { backgroundColor: colors.primary }]} onPress={aplicarOtro}>
                  <Text style={styles.aplicarTexto}>Aplicar</Text>
                </TouchableOpacity>
              </View>
              {error !== '' && <Text style={styles.error}>{error}</Text>}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 45,
    marginLeft: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.card,
  },
  botonTexto: { color: colors.text, fontSize: 14, fontWeight: '600', marginHorizontal: 5, maxWidth: 100 },
  teclado: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', padding: 20 },
  tarjeta: { backgroundColor: colors.card, borderRadius: 15, padding: 20 },
  titulo: { fontSize: 20, fontWeight: 'bold', color: colors.text, textAlign: 'center' },
  subtitulo: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: 4, marginBottom: 14 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  opcion: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    margin: 4,
  },
  opcionTexto: { color: colors.text, fontWeight: '600', fontSize: 14 },
  opcionTextoElegida: { color: '#fff' },
  otroFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  otroEtiqueta: { color: colors.text, fontSize: 14, marginHorizontal: 6 },
  otroInput: {
    width: 64,
    height: 40,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    textAlign: 'center',
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: 16,
  },
  aplicar: { marginLeft: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8 },
  aplicarTexto: { color: '#fff', fontWeight: 'bold' },
  error: { color: '#e53935', textAlign: 'center', marginTop: 8, fontSize: 13 },
});

export default RangoPorVencer;
