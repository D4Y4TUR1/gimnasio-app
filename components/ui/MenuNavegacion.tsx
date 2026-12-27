import React, { useEffect, useState } from 'react';
import { Alert, Animated, Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { signOut } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import { auth } from '../../firebaseConfig';
import LogoGimnasio from './LogoGimnasio';
import { NOMBRE_GIMNASIO } from '../../utils/marca';

// Secciones de la app. Reemplazan a la barra de pestañas inferior.
const SECCIONES = [
  { ruta: '/', titulo: 'Miembros', icono: 'people-outline' },
  { ruta: '/reportes', titulo: 'Reportes', icono: 'stats-chart-outline' },
  { ruta: '/configuracion', titulo: 'Configuración', icono: 'settings-outline' },
] as const;

type MenuNavegacionProps = {
  visible: boolean;
  onClose: () => void;
};

// Menú lateral que se abre con el botón ☰ del encabezado (components/ui/AppHeader.tsx), con las
// secciones y "Cerrar sesión" al final. Se cierra al tocar fuera, al elegir una sección o con el
// botón "atrás" de Android.
const MenuNavegacion = ({ visible, onClose }: MenuNavegacionProps) => {
  const { colors, temaMes } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [entrada] = useState(() => new Animated.Value(0));
  const anchoPanel = Math.min(300, Dimensions.get('window').width * 0.8);

  // El fondo aparece con la animación del Modal; el panel entra deslizándose desde la izquierda
  // y, al cerrar, sale de la misma forma antes de que el Modal se oculte.
  useEffect(() => {
    if (!visible) return;
    entrada.setValue(0);
    Animated.timing(entrada, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [visible, entrada]);

  const cerrar = () => {
    Animated.timing(entrada, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => onClose());
  };

  // Pide confirmación: el botón queda al alcance del pulgar y es fácil tocarlo sin querer.
  const confirmarCerrarSesion = () => Alert.alert(
    'Cerrar sesión',
    '¿Quieres cerrar la sesión?',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión', style: 'destructive', onPress: () => {
          cerrar();
          signOut(auth).catch(() => Alert.alert('Error', 'No se pudo cerrar la sesión.'));
        },
      },
    ],
  );

  const irA = (ruta: (typeof SECCIONES)[number]['ruta']) => {
    cerrar();
    if (pathname !== ruta) router.navigate(ruta);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={cerrar}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.panel,
            {
              width: anchoPanel,
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 16,
              transform: [{ translateX: entrada.interpolate({ inputRange: [0, 1], outputRange: [-anchoPanel, 0] }) }],
            },
          ]}
        >
          {/* Desplazable: con pantallas bajas o letra grande, "Cerrar sesión" sigue al alcance */}
          <ScrollView style={styles.desplazable} contentContainerStyle={styles.contenidoPanel} showsVerticalScrollIndicator={false}>
            <View style={styles.marca}>
              <LogoGimnasio tamano={64} style={styles.logo} />
              <Text style={styles.nombreApp}>{NOMBRE_GIMNASIO}</Text>
              {auth.currentUser?.email ? (
                <Text style={styles.usuario} numberOfLines={1}>{auth.currentUser.email}</Text>
              ) : null}
            </View>

            {temaMes && (
              <View style={[styles.temaMes, { borderColor: colors.primary }]}>
                <Text style={styles.temaMesNombre}>{temaMes.emoji} {temaMes.nombre}</Text>
                <Text style={styles.temaMesFrase}>{temaMes.frase}</Text>
              </View>
            )}

            {SECCIONES.map((seccion) => {
              const activa = pathname === seccion.ruta;
              return (
                <TouchableOpacity
                  key={seccion.ruta}
                  style={[styles.item, activa && styles.itemActivo]}
                  onPress={() => irA(seccion.ruta)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: activa }}
                >
                  <Ionicons name={seccion.icono} size={22} color={activa ? colors.primary : colors.textSecondary} />
                  <Text style={[styles.itemTexto, activa && styles.itemTextoActivo]}>{seccion.titulo}</Text>
                </TouchableOpacity>
              );
            })}

            <View style={styles.espacio} />
            <TouchableOpacity style={styles.item} onPress={confirmarCerrarSesion} accessibilityRole="button">
              <Ionicons name="log-out-outline" size={22} color={COLOR_SALIR} />
              <Text style={[styles.itemTexto, styles.salirTexto]}>Cerrar sesión</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
        {/* Tocar fuera del panel cierra el menú */}
        <Pressable style={styles.fondo} onPress={cerrar} accessibilityLabel="Cerrar menú" />
      </View>
    </Modal>
  );
};

const COLOR_SALIR = '#e53935';

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  desplazable: { flex: 1 },
  contenidoPanel: { flexGrow: 1 },
  espacio: { flex: 1 },
  salirTexto: { color: COLOR_SALIR, fontWeight: 'bold' },
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  fondo: { flex: 1 },
  panel: {
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  marca: {
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logo: { marginBottom: 8 },
  nombreApp: { fontSize: 18, fontWeight: 'bold', color: colors.text },
  usuario: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  temaMes: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 12 },
  temaMesNombre: { fontSize: 14, fontWeight: 'bold', color: colors.primary },
  temaMesFrase: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  itemActivo: { backgroundColor: colors.background },
  itemTexto: { fontSize: 16, color: colors.text, marginLeft: 14 },
  itemTextoActivo: { color: colors.primary, fontWeight: 'bold' },
});

export default MenuNavegacion;
