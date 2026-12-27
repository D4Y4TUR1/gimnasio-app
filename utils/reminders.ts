// Recordatorios locales de vencimiento de membresías.
// Criterio: la fecha de vencimiento es el último día válido (la tarjeta muestra "Vence Hoy" ese día),
// así que el aviso "vence mañana" se envía el DÍA ANTERIOR, a la hora configurada del miembro.

export const DEFAULT_REMINDER_TIME = '08:00';

// iOS permite como máximo 64 notificaciones programadas por app; Android, unas 500.
export const MAX_SCHEDULED_REMINDERS = 60;

type MiembroConVencimiento = {
  nombre?: string;
  fechaVencimiento?: Date | null;
  horaNotificacion?: string;
};

export const isValidDate = (value: unknown): value is Date =>
  value instanceof Date && !Number.isNaN(value.getTime());

/** Fecha y hora del recordatorio: el día anterior al vencimiento, a la hora del miembro. */
export const getReminderDate = (fechaVencimiento: Date, horaNotificacion?: string): Date => {
  const [hours, minutes] = (horaNotificacion || DEFAULT_REMINDER_TIME).split(':').map(Number);
  const validTime = Number.isInteger(hours) && Number.isInteger(minutes);
  return new Date(
    fechaVencimiento.getFullYear(),
    fechaVencimiento.getMonth(),
    fechaVencimiento.getDate() - 1,
    validTime ? hours : 8,
    validTime ? minutes : 0,
  );
};

/** Recordatorios pendientes (posteriores a `now`), ordenados del más próximo al más lejano. */
export const getPendingReminders = <T extends MiembroConVencimiento>(miembros: T[], now = new Date()) =>
  miembros
    .filter((miembro) => isValidDate(miembro.fechaVencimiento))
    .map((miembro) => {
      const vencimiento = miembro.fechaVencimiento as Date;
      return { miembro, vencimiento, date: getReminderDate(vencimiento, miembro.horaNotificacion) };
    })
    .filter(({ date }) => date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

/** Recordatorios que se envían desde hoy hasta dentro de `days` días (incluye los de hoy ya enviados). */
export const getUpcomingReminders = <T extends MiembroConVencimiento>(miembros: T[], days: number, now = new Date()) => {
  const fromDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const untilDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return getPendingReminders(miembros, fromDay).filter(({ date }) => date < untilDay);
};

/**
 * Rangos del filtro de "Próximos recordatorios", con el mismo criterio que "Por Vencer": desde hoy
 * hasta dentro de N días, inclusive (0 = solo hoy).
 */
export const OPCIONES_DIAS_RECORDATORIOS = [0, 3, 7, 15, 30] as const;
export const DIAS_RECORDATORIOS_PREDETERMINADO = 7;

/** Lo guardado → una de las opciones; si no, 7 días. */
export const leerDiasRecordatorios = (texto: string | null): number =>
  OPCIONES_DIAS_RECORDATORIOS.find((opcion) => String(opcion) === texto) ?? DIAS_RECORDATORIOS_PREDETERMINADO;

/** Recordatorios que se envían desde hoy hasta dentro de `dias` días, inclusive. */
export const recordatoriosHasta = <T extends MiembroConVencimiento>(miembros: T[], dias: number, now = new Date()) =>
  getUpcomingReminders(miembros, dias + 1, now);

export const formatDayMonth = (date: Date) =>
  `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
