import React from 'react';
import { useEfectoTema, useTheme } from '../../context/ThemeContext';
import LluviaEmojis from './LluviaEmojis';

// Animación del tema del mes (nieve en Navidad, corazones en San Valentín, murciélagos en
// Halloween…). Se muestra al entrar a la app, al elegir un tema en Configuración y al tocar el
// adorno del encabezado. Va encima de las pestañas, en app/(tabs)/_layout.tsx.
const EfectoTema = () => {
  const { temaMes } = useTheme();
  const efectoTema = useEfectoTema();
  if (!temaMes) return null;
  return (
    <LluviaEmojis
      // Una key nueva vuelve a montar la lluvia, que así empieza de nuevo con otra forma.
      key={`${temaMes.id}-${efectoTema}`}
      semilla={efectoTema * 7919 + temaMes.mes}
      decoraciones={temaMes.decoraciones}
      efecto={temaMes.efecto}
    />
  );
};

export default EfectoTema;
