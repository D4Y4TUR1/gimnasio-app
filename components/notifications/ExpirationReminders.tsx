// Recordatorios locales de vencimiento. No dibuja nada: mientras hay sesión iniciada
// (vive dentro de las pestañas) mantiene programados los avisos según los miembros.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { isRunningInExpoGo } from 'expo';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useMiembros } from '../../context/MiembrosContext';
import { Miembro } from '../../utils/miembros';
import { formatDayMonth, getPendingReminders, MAX_SCHEDULED_REMINDERS } from '../../utils/reminders';

// Reprograma los recordatorios: el día anterior a cada vencimiento, a la hora configurada
// del miembro. Se programan por adelantado (los más próximos primero), así el aviso llega
// aunque la app no se abra ese día.
// `isStopped` corta la programación a mitad de camino (por ejemplo, al cerrar sesión).
const scheduleExpirationReminders = async (miembros: Miembro[], isStopped: () => boolean) => {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const reminders = getPendingReminders(miembros).slice(0, MAX_SCHEDULED_REMINDERS);
  for (const { miembro, vencimiento, date } of reminders) {
    if (isStopped()) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🔔 Recordatorio de Vencimiento",
        body: `La membresía de ${miembro.nombre} vence mañana (${formatDayMonth(vencimiento)}).`,
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  }
};

// Canal de Android y permiso de notificaciones. En Expo Go (SDK 58) crear el canal
// falla por un error propio de Expo Go, así que ahí se usa el canal por defecto.
const setupNotifications = async () => {
  if (Platform.OS === 'android' && !isRunningInExpoGo()) {
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Recordatorios de vencimiento',
        importance: AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
      });
    } catch (e) {
      console.warn("No se pudo configurar el canal de notificaciones:", e);
    }
  }
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

export default function ExpirationReminders() {
  const { miembros, loading, error } = useMiembros();
  const [notificationsAllowed, setNotificationsAllowed] = useState(false);

  // Reprogramación sin solaparse: si llegan cambios mientras se programa,
  // se vuelve a programar una sola vez al terminar, con los datos más recientes
  // (latestMiembros se actualiza en el efecto de abajo, nunca durante el render).
  const latestMiembros = useRef(miembros);
  const isScheduling = useRef(false);
  const pendingReschedule = useRef(false);
  // true al salir de las pestañas (cerrar sesión): no se programa nada más.
  const stopped = useRef(false);

  const reschedule = useCallback(async () => {
    // No se reprograma mientras cargan los miembros ni si la carga falló: con la lista
    // vacía se cancelarían los avisos ya programados.
    if (!notificationsAllowed || loading || error || stopped.current) return;
    if (isScheduling.current) {
      pendingReschedule.current = true;
      return;
    }
    isScheduling.current = true;
    try {
      do {
        pendingReschedule.current = false;
        await scheduleExpirationReminders(latestMiembros.current, () => stopped.current);
      } while (pendingReschedule.current && !stopped.current);
    } catch (e) {
      console.warn("No se pudieron programar los recordatorios:", e);
    } finally {
      isScheduling.current = false;
      // Si se cerró sesión mientras se programaba, se quita lo que alcanzó a programarse.
      if (stopped.current) {
        Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
      }
    }
  }, [notificationsAllowed, loading, error]);

  // Versión más reciente de reschedule para el listener de AppState, que se registra una sola vez.
  const rescheduleRef = useRef(reschedule);
  useEffect(() => {
    rescheduleRef.current = reschedule;
  }, [reschedule]);

  // Pide el permiso al entrar y, al volver a la app, revisa el permiso (por si se activó
  // desde los ajustes del teléfono) y reprograma (por si cambió el día).
  // Al salir de las pestañas (cerrar sesión) se cancelan todos los avisos: sin sesión,
  // el teléfono no debe seguir avisando de vencimientos.
  useEffect(() => {
    stopped.current = false;
    setupNotifications().then(setNotificationsAllowed).catch(() => setNotificationsAllowed(false));
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState !== 'active') return;
      try {
        const { status } = await Notifications.getPermissionsAsync();
        setNotificationsAllowed(status === 'granted');
      } catch (e) {
        console.warn("No se pudo revisar el permiso de notificaciones:", e);
      }
      rescheduleRef.current();
    });
    return () => {
      subscription.remove();
      stopped.current = true;
      Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    };
  }, []);

  // Cada cambio en los miembros (alta, renovación, cambio de hora) reprograma los avisos.
  useEffect(() => {
    latestMiembros.current = miembros;
    reschedule();
  }, [miembros, reschedule]);

  return null;
}
