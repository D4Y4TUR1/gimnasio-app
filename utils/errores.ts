// Reporte de errores con Sentry (https://sentry.io): cuando la app falla en un teléfono, llega un
// aviso con el error, el modelo, la versión de Android y de la app. Sin datos personales: no se
// envían nombres, celulares ni correos de los miembros, ni lo que se escribe en la consola.
//
// La clave (DSN) se toma de EXPO_PUBLIC_SENTRY_DSN, una variable de entorno de EAS: queda escrita
// en el código al armarlo, así que cada `eas update` se publica con `--environment preview` (o
// sale sin clave y Sentry queda apagado). En desarrollo (Expo Go, npm start) también está apagado.
// Al compilar no se suben los mapas de código: los reportes muestran el código minificado.

type Miga = { category?: string };

/** Opciones de Sentry.init; null si no hay clave o es una versión de desarrollo. */
export const opcionesSentry = (dsn: string | undefined, desarrollo: boolean, entorno = 'preview') => {
  if (!dsn || desarrollo) return null;
  return {
    dsn,
    // Nada que identifique a una persona: ni IP ni datos de usuario
    sendDefaultPii: false,
    // Solo errores, sin medir rendimiento
    tracesSampleRate: 0,
    // El canal de la versión instalada (preview o production), para separar sus errores
    environment: entorno,
    // Lo que se escribe en la consola puede traer nombres de miembros (p. ej. los incompletos)
    beforeBreadcrumb: <T extends Miga>(miga: T): T | null => (miga.category === 'console' ? null : miga),
  };
};
