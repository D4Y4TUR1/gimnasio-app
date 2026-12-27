import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Platform, StyleSheet, Text, Vibration, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import LogoGimnasio from './LogoGimnasio';
import { esperaHastaElLatido, MS_LATIDO, PATRON_LATIDO } from '../../utils/latido';

/** Mensajes que se van turnando mientras carga. */
export const MENSAJES_CARGA = [
  'Calentando motores…',
  'Cargando las pesas…',
  'Ajustando la barra…',
  'Contando repeticiones…',
  'Preparando la rutina…',
] as const;

const MS_POR_MENSAJE = 1800;

/**
 * "Reducir movimiento", leído apenas se abre la app (antes de mostrar esta pantalla): así la
 * vibración puede empezar a la vez que el logo sin vibrarle a quien lo tiene activado.
 */
let reducirMovimientoGuardado: boolean | null = null;
const reducirMovimientoAlAbrir = AccessibilityInfo.isReduceMotionEnabled()
  .catch(() => false)
  .then((valor) => {
    reducirMovimientoGuardado = valor;
    return valor;
  });

/**
 * Latido del logo, como un corazón entrenando (unos 100 por minuto): "pum-pum" y un respiro corto,
 * uno tras otro mientras se ve la pantalla. Escala del logo a lo largo de un latido (de 0 a 1).
 */
const LATIDO = {
  inputRange: [0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36, 0.43, 0.5, 1],
  outputRange: [1, 1.1, 1.15, 1.07, 0.98, 1.05, 1.1, 1.04, 1, 1],
};

/** Ida y vuelta suave entre `desde` y `hasta`, para un valor que va de 0 a 1. */
const MUESTRAS = Array.from({ length: 13 }, (_, i) => i / 12);
const idaYVuelta = (desde: number, hasta: number) => ({
  inputRange: MUESTRAS,
  outputRange: MUESTRAS.map((t) => desde + ((hasta - desde) * (1 - Math.cos(2 * Math.PI * t))) / 2),
});

/**
 * Lleva `valor` de 0 a 1 una y otra vez con una sola animación nativa: sigue pareja aunque la app
 * esté ocupada cargando los datos (un bucle de varias animaciones se reinicia desde JavaScript y
 * ahí se puede trabar).
 */
const enBucle = (valor: Animated.Value, ms: number) =>
  Animated.loop(Animated.timing(valor, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));

// Pantalla mientras se cargan los datos: el logo del gimnasio late como un corazón (y en Android el
// teléfono vibra con cada latido mientras dure la carga), una pesa sube
// y baja, una barra de progreso va y viene y abajo se turnan mensajes de gimnasio. Con "Reducir
// movimiento" solo cambian los mensajes.
const PantallaCarga = () => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  // Valores y transformaciones se crean una sola vez (no en cada cambio de mensaje).
  const [animacion] = useState(() => {
    const latido = new Animated.Value(0);
    const pesa = new Animated.Value(0);
    const barra = new Animated.Value(0);
    return {
      bucles: [enBucle(latido, MS_LATIDO), enBucle(pesa, 1400), enBucle(barra, 2200)],
      valores: [latido, pesa, barra],
      escalaLogo: latido.interpolate(LATIDO),
      alturaPesa: pesa.interpolate(idaYVuelta(6, -6)),
      posicionBarra: barra.interpolate(idaYVuelta(-70, 180)),
    };
  });
  const [mensaje, setMensaje] = useState(0);

  useEffect(() => {
    // Late desde el primer momento; si "Reducir movimiento" está activado, se detiene apenas se
    // sabe. La vibración (solo en Android: en iOS el patrón no se respeta y vibraría sin parar)
    // empieza a la vez que el logo si ya se sabe que "Reducir movimiento" está apagado, o apenas se
    // sabe, a la par del latido en curso.
    animacion.bucles.forEach((bucle) => bucle.start());
    const inicioLatido = Date.now();
    let cancelado = false;
    let vibrando = false;
    let esperaVibracion: ReturnType<typeof setTimeout> | null = null;
    let puedeVibrar = Platform.OS === 'android' && reducirMovimientoGuardado === false;
    const detenerVibracion = () => {
      if (esperaVibracion) clearTimeout(esperaVibracion);
      esperaVibracion = null;
      // Solo si vibraba por esta pantalla (cancel() corta cualquier vibración de la app)
      if (vibrando) Vibration.cancel();
      vibrando = false;
    };
    // Vibra mientras dure la carga, a la par del logo: el latido se repite desde el comienzo de un
    // latido del logo. Al abrir empieza a la vez que el logo (en el APK la carga puede durar menos
    // de un segundo y no se puede esperar); al volver a la app, espera al próximo latido.
    const vibrar = () => {
      if (cancelado || !puedeVibrar || vibrando || AppState.currentState !== 'active') return;
      Vibration.vibrate(PATRON_LATIDO, true);
      vibrando = true;
    };
    // Si el temporizador llega tarde (la app está ocupada cargando), vuelve a esperar al próximo
    // latido en lugar de quedar corrida.
    const empezarVibracion = () => {
      if (cancelado || !puedeVibrar || vibrando || esperaVibracion) return;
      const espera = esperaHastaElLatido(Date.now() - inicioLatido);
      if (espera < 15 || espera > MS_LATIDO - 15) {
        vibrar();
        return;
      }
      const objetivo = Date.now() + espera;
      esperaVibracion = setTimeout(() => {
        esperaVibracion = null;
        if (Date.now() - objetivo > 15) empezarVibracion();
        else vibrar();
      }, espera);
    };
    // Si ya se sabe que "Reducir movimiento" está apagado (lo normal), empieza a la vez que el logo.
    vibrar();
    reducirMovimientoAlAbrir.then((reducirMovimiento) => {
      if (cancelado) return;
      if (reducirMovimiento) {
        animacion.bucles.forEach((bucle) => bucle.stop());
        animacion.valores.forEach((valor) => valor.setValue(0));
        return;
      }
      // Si todavía no se sabía, empieza ahora, a la par del logo
      puedeVibrar = Platform.OS === 'android';
      empezarVibracion();
    });
    // Al salir de la app se detiene; al volver, empieza otra vez a la par del logo.
    const estado = AppState.addEventListener('change', (actual) => {
      if (actual === 'active') empezarVibracion();
      else detenerVibracion();
    });
    const intervalo = setInterval(() => setMensaje((n) => (n + 1) % MENSAJES_CARGA.length), MS_POR_MENSAJE);
    return () => {
      cancelado = true;
      animacion.bucles.forEach((bucle) => bucle.stop());
      detenerVibracion();
      estado.remove();
      clearInterval(intervalo);
    };
  }, [animacion]);

  return (
    <View style={styles.contenedor} accessibilityRole="progressbar" accessibilityLabel="Cargando">
      <Animated.View style={[styles.logo, { transform: [{ scale: animacion.escalaLogo }] }]}>
        <LogoGimnasio tamano={110} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateY: animacion.alturaPesa }] }}>
        <Ionicons name="barbell" size={36} color={colors.primary} />
      </Animated.View>
      <View style={styles.pista}>
        <Animated.View style={[styles.relleno, { transform: [{ translateX: animacion.posicionBarra }] }]} />
      </View>
      <Text style={styles.mensaje}>{MENSAJES_CARGA[mensaje]}</Text>
      <Text style={styles.lema}>Entrenamiento funcional #CROSSTRAINING</Text>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  contenedor: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background, padding: 24 },
  logo: { marginBottom: 18 },
  pista: { width: 180, height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden', marginTop: 14 },
  relleno: { width: 70, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  mensaje: { marginTop: 16, fontSize: 16, fontWeight: 'bold', color: colors.text },
  lema: { marginTop: 6, fontSize: 13, color: colors.textSecondary, letterSpacing: 0.5 },
});

export default PantallaCarga;
