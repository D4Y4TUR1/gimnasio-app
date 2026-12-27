import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { auth } from '../../firebaseConfig';
import { useHoy } from '../../hooks/useHoy';
import { type Saludo, saludoDelDia } from '../../utils/saludos';
import SaludoModal from './SaludoModal';

// La marca de visto es por cuenta: si varios coaches comparten un teléfono, cada uno ve el saludo.
const claveVisto = (saludo: Saludo, email?: string | null) =>
  `saludo_visto_${(email ?? '').trim().toLowerCase()}_${saludo.clave}`;

// Abre solo el saludo de una fecha especial la primera vez que se entra a la app ese año
// (Navidad, Año Nuevo…). Después se puede volver a ver con el 🎁 del encabezado.
// Va en app/(tabs)/_layout.tsx, así que solo aparece con la sesión iniciada.
const SaludoEspecial = () => {
  const { lanzarEfectoTema } = useTheme();
  const hoy = useHoy();
  const email = auth.currentUser?.email;
  const saludo = useMemo(() => saludoDelDia(hoy), [hoy]);
  const [visible, setVisible] = useState<Saludo | null>(null);

  useEffect(() => {
    if (!saludo) return;
    let cancelado = false;
    AsyncStorage.getItem(claveVisto(saludo, email))
      .then((visto) => {
        if (cancelado || visto) return;
        setVisible(saludo);
        // Se marca al mostrarse: si la app se cierra con la tarjeta abierta, no vuelve a salir sola.
        AsyncStorage.setItem(claveVisto(saludo, email), '1').catch(() => {});
      })
      .catch(() => {}); // si no se puede leer, no se insiste: queda el 🎁 del encabezado
    return () => { cancelado = true; };
  }, [saludo, email]);

  const cerrar = () => {
    setVisible(null);
    // La lluvia del tema del mes corrió detrás de la tarjeta: se repite para que se vea.
    lanzarEfectoTema();
  };

  return <SaludoModal saludo={visible} onClose={cerrar} />;
};

export default SaludoEspecial;
