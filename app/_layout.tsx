import { AntDesign, FontAwesome, FontAwesome5, FontAwesome6, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFonts } from "expo-font";
import { router, SplashScreen, Stack } from "expo-router";
import { onAuthStateChanged, User } from "firebase/auth";
import { useEffect, useState } from "react";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { auth } from '../firebaseConfig';
import * as Notifications from 'expo-notifications';
import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';
import { opcionesSentry } from '../utils/errores';

// Reporte de errores (utils/errores.ts): solo si hay clave y no es una versión de desarrollo.
const opcionesErrores = opcionesSentry(process.env.EXPO_PUBLIC_SENTRY_DSN, __DEV__, Updates.channel ?? undefined);
if (opcionesErrores) Sentry.init(opcionesErrores);

// Cómo se muestran las notificaciones con la app abierta. Los recordatorios de vencimiento
// (canal, permiso y programación) se gestionan en app/(tabs)/_layout.tsx.
// shouldShowAlert está obsoleto en expo-notifications: se reemplaza por shouldShowBanner y shouldShowList.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});


// Previene que la pantalla de inicio se oculte automáticamente
SplashScreen.preventAutoHideAsync();

// Un hook personalizado para observar el estado de autenticación
function useAuth() {
  // undefined = cargando, null = sin sesión, User = sesión iniciada
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  return { user };
}

function RootLayoutNav() {
  const { user } = useAuth();
  // Se espera también a las preferencias de tema guardadas, para no mostrar un instante otro tema.
  const { temaCargado } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    ...FontAwesome.font,
    ...FontAwesome5.font,
    ...FontAwesome6.font,
    ...MaterialCommunityIcons.font,
    ...AntDesign.font,
  });

  // useEffect para redirigir
  useEffect(() => {
    if ((fontsLoaded || fontError) && temaCargado) {
      if (user) {
        router.replace('/(tabs)');
      } else if (user === null) {
        router.replace('/(auth)/login');
      }
    }
  }, [fontsLoaded, fontError, user, temaCargado]);

  // useEffect para ocultar el splash screen
  useEffect(() => {
    if ((fontsLoaded || fontError) && user !== undefined && temaCargado) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, user, temaCargado]);

  if ((!fontsLoaded && !fontError) || user === undefined || !temaCargado) {
    return null;
  }
 
  return (
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      </Stack>
  );
}


function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutNav />
    </ThemeProvider>
  );
}

// Sentry.wrap suma el seguimiento de toques y pantallas a los reportes; los errores que cierran la
// app los reporta el manejador global que instala Sentry.init.
export default Sentry.wrap(RootLayout);
