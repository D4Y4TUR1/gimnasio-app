import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

const inicioDelDia = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();

/**
 * Fecha de hoy (a las 00:00) que se actualiza sola al pasar la medianoche y al volver a la app.
 * Así el tema del mes y los saludos cambian aunque la app quede abierta de un día para otro.
 */
export const useHoy = (): Date => {
  const [hoy, setHoy] = useState(() => inicioDelDia(new Date()));

  useEffect(() => {
    // Con el mismo valor React no vuelve a dibujar, así que se puede llamar de más.
    const actualizar = () => setHoy(inicioDelDia(new Date()));
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') actualizar();
    });
    let temporizador: ReturnType<typeof setTimeout>;
    const programarMedianoche = () => {
      const ahora = new Date();
      const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
      temporizador = setTimeout(() => {
        actualizar();
        programarMedianoche();
      }, manana.getTime() - ahora.getTime() + 1000);
    };
    programarMedianoche();
    return () => {
      suscripcion.remove();
      clearTimeout(temporizador);
    };
  }, []);

  return useMemo(() => new Date(hoy), [hoy]);
};
