// Fuente única de los miembros del gimnasio para todas las pestañas.
// Abre UNA sola conexión en tiempo real a la colección "miembros" (antes cada pantalla
// abría la suya), valida los documentos con parseMiembros y los ordena por nombre.
import { collection, onSnapshot } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../firebaseConfig';
import { Miembro, MiembroIncompleto, parseMiembros } from '../utils/miembros';

type MiembrosState = {
  /** Miembros no archivados: la lista, los recordatorios y los inactivos de Reportes. */
  miembros: Miembro[];
  /** Miembros archivados (se pueden restaurar). */
  archivados: Miembro[];
  /** Todos los miembros válidos, archivados incluidos: los ingresos de Reportes y del Dashboard. */
  todos: Miembro[];
  incompletos: MiembroIncompleto[];
  loading: boolean;
  error: Error | null;
};

const initialState: MiembrosState = {
  miembros: [], archivados: [], todos: [], incompletos: [], loading: true, error: null,
};

const MiembrosContext = createContext<MiembrosState | null>(null);

// Orden alfabético en español: ignora mayúsculas y acentos ("Álvaro" junto a "Alberto").
const compareNombre = (a: Miembro, b: Miembro) =>
  a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });

export const MiembrosProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<MiembrosState>(initialState);

  useEffect(() => {
    // Sin orderBy en la consulta: Firestore excluiría los documentos sin "nombre",
    // y así no se podrían detectar como incompletos. Se ordena en la app.
    const unsubscribe = onSnapshot(
      collection(db, 'miembros'),
      (snapshot) => {
        const { validos, incompletos } = parseMiembros(snapshot.docs);
        const todos = validos.sort(compareNombre);
        setState({
          miembros: todos.filter((m) => !m.archivado),
          archivados: todos.filter((m) => m.archivado),
          todos,
          incompletos,
          loading: false,
          error: null,
        });
      },
      (error) => {
        console.error('Error al obtener miembros:', error);
        setState((prev) => ({ ...prev, loading: false, error }));
      },
    );
    return () => unsubscribe();
  }, []);

  return <MiembrosContext.Provider value={state}>{children}</MiembrosContext.Provider>;
};

/** Miembros válidos ordenados por nombre (no archivados, archivados y todos), incompletos, carga y error. */
export const useMiembros = () => {
  const context = useContext(MiembrosContext);
  if (!context) {
    throw new Error('useMiembros debe usarse dentro de <MiembrosProvider> (app/(tabs)/_layout.tsx).');
  }
  return context;
};
