import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { crearParticulas } from '../../utils/particulas';

type LluviaEmojisProps = {
  decoraciones: readonly string[];
  /** Los emojis caen desde arriba o suben desde abajo. */
  efecto: 'caer' | 'subir';
  /** Misma semilla, misma lluvia; para repetirla con otra forma, cambiar la semilla (y la key). */
  semilla: number;
  cantidad?: number;
};

// Lluvia de emojis que cruza la pantalla una vez (unos 4 a 8 segundos) y desaparece. No
// intercepta toques y no se muestra si el teléfono tiene activado "Reducir movimiento".
const LluviaEmojis = ({ decoraciones, efecto, semilla, cantidad = 16 }: LluviaEmojisProps) => {
  const { width, height } = useWindowDimensions();
  // Se usa el ancho inicial: si la pantalla cambia de tamaño a mitad de la lluvia (al girar),
  // no se recalculan las posiciones ni se reinicia la animación.
  const [anchoInicial] = useState(width);
  const particulas = useMemo(
    () => crearParticulas(semilla, cantidad, anchoInicial, decoraciones),
    [semilla, cantidad, anchoInicial, decoraciones],
  );
  const progresos = useMemo(
    () => Array.from({ length: particulas.length }, () => new Animated.Value(0)),
    [particulas],
  );

  useEffect(() => {
    let cancelado = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reducirMovimiento) => {
        if (cancelado || reducirMovimiento) return;
        Animated.parallel(particulas.map((particula, i) => Animated.timing(progresos[i], {
          toValue: 1,
          duration: particula.duracion,
          delay: particula.retraso,
          easing: Easing.linear,
          useNativeDriver: true,
        }))).start();
      });
    return () => {
      cancelado = true;
      progresos.forEach((progreso) => progreso.stopAnimation());
    };
  }, [particulas, progresos]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      // Es solo decoración: los lectores de pantalla (TalkBack, VoiceOver) no leen los emojis.
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {particulas.map((particula, i) => {
        const progreso = progresos[i];
        if (!progreso) return null;
        const arriba = -particula.tamano * 2;
        const abajo = height + particula.tamano;
        return (
          <Animated.Text
            key={i}
            style={{
              position: 'absolute',
              top: 0,
              left: particula.x,
              fontSize: particula.tamano,
              // Invisible mientras espera; aparece al empezar y se desvanece al final.
              opacity: progreso.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: progreso.interpolate({ inputRange: [0, 1], outputRange: efecto === 'caer' ? [arriba, abajo] : [abajo, arriba] }) },
                { translateX: progreso.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, particula.deriva, 0] }) },
                { rotate: progreso.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${particula.giro}deg`] }) },
              ],
            }}
          >
            {particula.emoji}
          </Animated.Text>
        );
      })}
    </View>
  );
};

export default LluviaEmojis;
