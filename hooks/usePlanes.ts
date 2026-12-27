// Planes del gimnasio (ordenados por precio) y el plan seleccionado en los formularios.
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import type { Plan } from '../utils/membresias';

export const usePlanes = () => {
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [planSeleccionadoId, setPlanSeleccionadoId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'planes'), orderBy('precio'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const planesData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Plan);
        setPlanes(planesData);
        // Se mantiene el plan elegido mientras exista; si no hay ninguno o se borró, se elige el
        // primero (el más barato). Antes cada cambio en los planes (crear uno desde "Gestionar
        // planes" o que otro coach editara un precio) volvía al más barato en un formulario abierto.
        setPlanSeleccionadoId((actual) =>
          actual && planesData.some((p) => p.id === actual) ? actual : planesData[0]?.id ?? null);
      },
      (error) => console.error("Error al obtener planes:", error),
    );
    return () => unsubscribe();
  }, []);

  return { planes, planSeleccionadoId, setPlanSeleccionadoId };
};
