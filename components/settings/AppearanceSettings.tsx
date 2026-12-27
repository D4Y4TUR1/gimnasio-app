import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SettingItem from '../ui/SettingItem';
import SettingsSection from '../ui/SettingsSection';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import { useHoy } from '../../hooks/useHoy';
import { type PreferenciaTemaMes, TEMAS_MES, temaDelMes } from '../../utils/temasMes';

type AppearanceSettingsProps = {
  isDarkMode: boolean;
  toggleTheme: () => void;
  colors: ThemeColors;
};

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const AppearanceSettings = ({ isDarkMode, toggleTheme, colors }: AppearanceSettingsProps) => {
  const styles = getStyles(colors);
  const { temaMes, preferenciaTemaMes, updatePreferenciaTemaMes } = useTheme();
  const [selectorVisible, setSelectorVisible] = useState(false);
  // useHoy se actualiza a medianoche: "ahora: …" cambia con el mes aunque el selector siga abierto.
  const temaDeEsteMes = temaDelMes(useHoy());

  const resumen = preferenciaTemaMes === 'ninguno'
    ? 'Ninguno'
    : preferenciaTemaMes === 'auto'
      ? `Auto ${temaMes?.emoji ?? ''}`
      : `${temaMes?.emoji ?? ''} Fijo`;

  const elegir = (preferencia: PreferenciaTemaMes) => {
    setSelectorVisible(false);
    updatePreferenciaTemaMes(preferencia);
  };

  const opciones: { valor: PreferenciaTemaMes; titulo: string; detalle: string }[] = [
    { valor: 'auto', titulo: 'Automático', detalle: `Cambia cada mes (ahora: ${temaDeEsteMes.emoji} ${temaDeEsteMes.nombre})` },
    { valor: 'ninguno', titulo: 'Ninguno', detalle: 'Solo modo claro u oscuro, sin adornos' },
    ...TEMAS_MES.map((tema) => ({ valor: tema.id, titulo: `${tema.emoji} ${tema.nombre}`, detalle: MESES[tema.mes] })),
  ];

  return (
    <SettingsSection title="APARIENCIA" colors={colors}>
      <SettingItem
        icon={isDarkMode ? "moon" : "sunny"}
        text="Modo Oscuro"
        colors={colors}
        rightContent={
          <Switch
            trackColor={{ false: "#767577", true: "#81b0ff" }}
            thumbColor={"#f4f3f4"}
            onValueChange={toggleTheme}
            value={isDarkMode}
          />
        }
      />
      <SettingItem
        icon="color-palette-outline"
        text="Tema del mes"
        colors={colors}
        onPress={() => setSelectorVisible(true)}
        rightContent={<Text style={styles.resumen}>{resumen}</Text>}
      />

      <Modal visible={selectorVisible} transparent animationType="fade" onRequestClose={() => setSelectorVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => setSelectorVisible(false)}>
          {/* Pressable interior: tocar la tarjeta no cierra el selector */}
          <Pressable style={styles.tarjeta} onPress={() => {}}>
            <Text style={styles.titulo}>Tema del mes</Text>
            <ScrollView style={styles.lista}>
              {opciones.map((opcion) => {
                const elegida = opcion.valor === preferenciaTemaMes;
                return (
                  <TouchableOpacity
                    key={opcion.valor}
                    style={[styles.opcion, elegida && styles.opcionElegida]}
                    onPress={() => elegir(opcion.valor)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: elegida }}
                  >
                    <View style={styles.opcionTextos}>
                      <Text style={styles.opcionTitulo}>{opcion.titulo}</Text>
                      <Text style={styles.opcionDetalle}>{opcion.detalle}</Text>
                    </View>
                    {elegida && <Ionicons name="checkmark" size={22} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.cerrar} onPress={() => setSelectorVisible(false)}>
              <Text style={styles.cerrarTexto}>Cerrar</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SettingsSection>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  resumen: { color: colors.primary, fontWeight: 'bold', fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', padding: 20 },
  tarjeta: { backgroundColor: colors.card, borderRadius: 15, paddingVertical: 16, maxHeight: '85%' },
  titulo: { fontSize: 20, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 8 },
  // flexShrink: con muchas opciones la lista se desplaza dentro de la tarjeta y "Cerrar" sigue visible.
  lista: { paddingHorizontal: 12, flexShrink: 1 },
  opcion: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 10, borderRadius: 10 },
  opcionElegida: { backgroundColor: colors.background },
  opcionTextos: { flex: 1 },
  opcionTitulo: { fontSize: 16, color: colors.text },
  opcionDetalle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  cerrar: { alignSelf: 'center', marginTop: 8, paddingVertical: 8, paddingHorizontal: 20 },
  cerrarTexto: { color: colors.textSecondary, fontSize: 16 },
});

export default AppearanceSettings;
