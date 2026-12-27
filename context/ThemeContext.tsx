import React, { createContext, useCallback, useState, useContext, useEffect, useMemo, useRef } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useHoy } from '../hooks/useHoy';
import {
  leerPreferenciaTemaMes,
  PREFERENCIA_TEMA_PREDETERMINADA,
  type PreferenciaTemaMes,
  resolverTemaMes,
  type TemaMes,
} from '../utils/temasMes';

import { COLORES_CLAROS, COLORES_OSCUROS, type ThemeColors } from '../utils/paletas';

export type { ThemeColors };

/** 'system' sigue el modo claro/oscuro del teléfono. */
export type ThemePreference = 'system' | 'light' | 'dark';

type ThemeContextValue = {
  theme: ThemePreference;
  isDarkMode: boolean;
  colors: ThemeColors;
  updateTheme: (newTheme: ThemePreference) => Promise<void>;
  /**
   * Tema del mes que se está mostrando: null si se eligió "Ninguno" o si todavía no se sabe qué
   * se eligió (lo guardado aún no se leyó). Ver utils/temasMes.ts.
   */
  temaMes: TemaMes | null;
  preferenciaTemaMes: PreferenciaTemaMes;
  updatePreferenciaTemaMes: (preferencia: PreferenciaTemaMes) => Promise<void>;
  /** Vuelve a lanzar la animación del tema (la lluvia lee el contador con useEfectoTema). */
  lanzarEfectoTema: () => void;
  /** true cuando ya se leyeron las preferencias guardadas o pasó 1 s (app/_layout.tsx espera a esto). */
  temaCargado: boolean;
};


const CLAVE_TEMA_MES = 'tema_mes';

const isThemePreference = (value: unknown): value is ThemePreference =>
  value === 'system' || value === 'light' || value === 'dark';

const ThemeContext = createContext<ThemeContextValue | null>(null);
// El contador de la lluvia va en su propio contexto: cambia con cada toque al adorno del
// encabezado, y así solo se vuelve a dibujar la lluvia y no todas las pantallas.
const EfectoTemaContext = createContext(0);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemePreference>('system');
  const [preferenciaTemaMes, setPreferenciaTemaMes] = useState<PreferenciaTemaMes>(PREFERENCIA_TEMA_PREDETERMINADA);
  // La animación se lanza una vez al entrar a la app (al montarse las pestañas) y cada vez que
  // se toca el adorno del encabezado.
  const [efectoTema, setEfectoTema] = useState(1);
  // Hasta saber qué tema del mes se eligió no se muestra ninguno: si no, al abrir la app se vería
  // un instante el del mes actual (y su lluvia) aunque se hubiera elegido "Ninguno" u otro.
  const [preferenciaConocida, setPreferenciaConocida] = useState(false);
  // La app espera a lo guardado como mucho 1 s (ver el useEffect de abajo).
  const [esperaAgotada, setEsperaAgotada] = useState(false);
  // true en cuanto el usuario elige un tema: la preferencia guardada que termine de
  // leerse después no debe pisar esa elección.
  const userChoseTheme = useRef(false);
  const usuarioEligioTemaMes = useRef(false);
  // El tema del mes cambia solo al empezar un mes nuevo, aunque la app siga abierta.
  const hoy = useHoy();

  // Carga las preferencias guardadas al iniciar la app (se ignora un valor desconocido)
  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        // Cada lectura por separado: si una falla, la otra se aplica igual.
        const [savedTheme, savedTemaMes] = await Promise.all([
          AsyncStorage.getItem('theme').catch(() => null),
          AsyncStorage.getItem(CLAVE_TEMA_MES).catch(() => null),
        ]);
        if (!userChoseTheme.current && isThemePreference(savedTheme)) {
          setTheme(savedTheme);
        }
        if (!usuarioEligioTemaMes.current) {
          setPreferenciaTemaMes(leerPreferenciaTemaMes(savedTemaMes));
        }
      } catch (e) {
        console.warn('No se pudo leer el tema guardado:', e);
      } finally {
        setPreferenciaConocida(true);
      }
    };
    loadThemePreference();
    // Si leer lo guardado tarda más de 1 s (almacenamiento lento o trabado), la app abre igual:
    // con el modo claro u oscuro por defecto y sin tema del mes, que aparece (con su lluvia)
    // cuando llega lo guardado.
    const tope = setTimeout(() => setEsperaAgotada(true), 1000);
    return () => clearTimeout(tope);
  }, []);

  // Cambia el tema y lo guarda; si no se puede guardar, el cambio se mantiene en esta sesión.
  const updateTheme = useCallback(async (newTheme: ThemePreference) => {
    userChoseTheme.current = true;
    setTheme(newTheme);
    try {
      await AsyncStorage.setItem('theme', newTheme);
    } catch (e) {
      console.warn('No se pudo guardar el tema:', e);
    }
  }, []);

  const updatePreferenciaTemaMes = useCallback(async (preferencia: PreferenciaTemaMes) => {
    usuarioEligioTemaMes.current = true;
    setPreferenciaTemaMes(preferencia);
    setPreferenciaConocida(true); // lo elegido vale aunque lo guardado no termine de leerse
    setEfectoTema((n) => n + 1); // se muestra la animación del tema elegido
    try {
      await AsyncStorage.setItem(CLAVE_TEMA_MES, preferencia);
    } catch (e) {
      console.warn('No se pudo guardar el tema del mes:', e);
    }
  }, []);

  const lanzarEfectoTema = useCallback(() => setEfectoTema((n) => n + 1), []);

  const isDarkMode = theme === 'system' ? systemScheme === 'dark' : theme === 'dark';
  const temaCargado = preferenciaConocida || esperaAgotada;
  // resolverTemaMes devuelve siempre el mismo objeto para el mismo tema, así que no rompe los useMemo.
  const temaMes = preferenciaConocida ? resolverTemaMes(preferenciaTemaMes, hoy) : null;
  // El tema del mes solo cambia el color principal; fondo, tarjetas y textos siguen el modo.
  const colors = useMemo(() => {
    const base = isDarkMode ? COLORES_OSCUROS : COLORES_CLAROS;
    if (!temaMes) return base;
    return { ...base, primary: isDarkMode ? temaMes.primario.oscuro : temaMes.primario.claro };
  }, [isDarkMode, temaMes]);

  // Un objeto nuevo solo cuando algo cambia: si no, cada pantalla que usa useTheme se volvería a
  // dibujar con cualquier cambio de este proveedor.
  const value = useMemo<ThemeContextValue>(() => ({
    theme, isDarkMode, colors, updateTheme,
    temaMes, preferenciaTemaMes, updatePreferenciaTemaMes, lanzarEfectoTema, temaCargado,
  }), [theme, isDarkMode, colors, updateTheme, temaMes, preferenciaTemaMes, updatePreferenciaTemaMes, lanzarEfectoTema, temaCargado]);

  return (
    <ThemeContext.Provider value={value}>
      <EfectoTemaContext.Provider value={efectoTema}>
        {children}
      </EfectoTemaContext.Provider>
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme debe usarse dentro de <ThemeProvider> (app/_layout.tsx).');
  }
  return context;
};

/** Contador que cambia cada vez que hay que (volver a) lanzar la animación del tema del mes. */
export const useEfectoTema = () => useContext(EfectoTemaContext);
