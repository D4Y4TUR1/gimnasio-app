import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
// SDK 58: importar Tabs desde 'expo-router' está obsoleto.
import { Tabs } from "expo-router/js-tabs";
import React from 'react';
import { View } from 'react-native';
import ExpirationReminders from '../../components/notifications/ExpirationReminders';
import SaludoEspecial from '../../components/saludos/SaludoEspecial';
import EfectoTema from '../../components/ui/EfectoTema';
import { MiembrosProvider } from '../../context/MiembrosContext';
import { useTheme } from '../../context/ThemeContext';
import { auth } from '../../firebaseConfig';

// Las pestañas solo existen con sesión iniciada: aquí se abre la única conexión a los
// miembros (MiembrosProvider) que comparten todas las pantallas y los recordatorios.
// La barra de pestañas está oculta: se navega con el menú ☰ del encabezado de cada pantalla
// (components/ui/AppHeader.tsx), que ocupa menos espacio.
export default function TabLayout() {
  const { colors } = useTheme();

  // Al abrir la app sin sesión, la ruta inicial ("/") es esta pestaña. Se redirige al
  // login antes de montar nada: así no se abre la conexión a Firestore (que las reglas
  // rechazan sin sesión) ni se pide el permiso de notificaciones sobre el login.
  if (!auth.currentUser) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <MiembrosProvider>
      <ExpirationReminders />
      {/* Saludo de fechas especiales (Navidad, cumpleaños…), una vez por año */}
      <SaludoEspecial />
      <View style={{ flex: 1 }}>
        <Tabs tabBar={() => null} screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
            },
          }}>
          <Tabs.Screen
            name="index"
            options={{
              title: "Miembros",
              tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color as string} />,
            }}
          />
          <Tabs.Screen
            name="reportes"
            options={{
              title: "Reportes",
              tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart-outline" size={size} color={color as string} />,
            }}
          />
          <Tabs.Screen
            name="configuracion"
            options={{
              title: "Configuración",
              tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color as string} />,
            }}
          />
        </Tabs>
        {/* Animación del tema del mes, encima de todas las pantallas (no intercepta toques) */}
        <EfectoTema />
      </View>
    </MiembrosProvider>
  );
}
