import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMiembros } from '../../context/MiembrosContext';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import { usePlanes } from '../../hooks/usePlanes';
import {
  actualizarMiembro,
  archivarMiembro,
  borrarMiembroArchivado,
  borrarPlan,
  crearPlan,
  registrarMiembro,
  renovarMembresia,
  restaurarMiembro,
} from '../../services/miembros';
import { contactarPorWhatsApp } from '../../services/whatsapp';
import { type FiltroLista, filtrarMiembros, leerDiasPorVencer, DIAS_POR_VENCER_PREDETERMINADO } from '../../utils/filtrosMiembros';
import { avisoBorrarMiembro, fechaInscripcionAnterior, inscripcionesRecientesPrimero, type Miembro, vencimientoEditandoUltima } from '../../utils/miembros';
import { mismoDia } from '../../utils/membresias';
import {
  buscarNombreRepetido,
  validarCelular,
  validarDuracion,
  validarEdad,
  validarPrecio,
} from '../../utils/validaciones';
import { leerPorPagina, paginar, type PorPagina, POR_PAGINA_PREDETERMINADO } from '../../utils/paginacion';

import AppHeader from '../../components/ui/AppHeader';
import PantallaCarga from '../../components/ui/PantallaCarga';
import Dashboard from '../../components/members/Dashboard';
import EditMemberModal from '../../components/members/EditMemberModal';
import FilterButtons from '../../components/members/FilterButtons';
import ManagePlansModal from '../../components/members/ManagePlansModal';
import MemberCard from '../../components/members/MemberCard';
import Paginacion from '../../components/members/Paginacion';
import RangoPorVencer from '../../components/members/RangoPorVencer';
import RegisterMemberModal from '../../components/members/RegisterMemberModal';
import RenewMembershipModal from '../../components/members/RenewMembershipModal';

// Cuántos miembros ver por página (se recuerda entre aperturas de la app).
const CLAVE_POR_PAGINA = 'miembros_por_pagina';
// Rango del filtro "Por Vencer" (misma clave que usaba Configuración, para conservar lo elegido).
const CLAVE_DIAS_POR_VENCER = 'notification_days';

/** Pregunta antes de guardar un miembro con el mismo nombre que otro. Resuelve true si se confirma. */
const confirmarNombreRepetido = (repetido: Miembro, textoGuardar: string) =>
  new Promise<boolean>((resolve) => {
    const mensaje = repetido.archivado
      ? `Ya existe un miembro archivado llamado "${repetido.nombre}". Si es la misma persona, puedes restaurarlo desde "Archivados" y renovarlo. ¿Guardar de todas formas?`
      : `Ya existe un miembro llamado "${repetido.nombre}". ¿Guardar de todas formas?`;
    Alert.alert('Nombre repetido', mensaje, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: textoGuardar, onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });

// Pantalla de Miembros. La lógica de fechas y montos está en utils/membresias.ts, el filtro
// en utils/filtrosMiembros.ts y las escrituras en Firestore en services/miembros.ts.
export default function MembersScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  // Sin barra de pestañas, la lista llega hasta el borde inferior: se deja libre la barra del sistema.
  const insets = useSafeAreaInsets();

  // Miembros compartidos por todas las pestañas (una sola conexión; ver context/MiembrosContext.tsx).
  // Los que tienen datos incompletos se apartan y se avisa en pantalla.
  const {
    miembros, archivados, todos, incompletos: miembrosIncompletos, loading, error: errorMiembros,
  } = useMiembros();
  const { planes, planSeleccionadoId, setPlanSeleccionadoId } = usePlanes();

  const [registroModalVisible, setRegistroModalVisible] = useState(false);
  const [renovarModalVisible, setRenovarModalVisible] = useState(false);
  const [gestionarPlanesModalVisible, setGestionarPlanesModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FiltroLista>('Por Vencer');
  const [miembroParaRenovar, setMiembroParaRenovar] = useState<Miembro | null>(null);

  // --- Paginación ---
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState<PorPagina>(POR_PAGINA_PREDETERMINADO);
  const listaRef = useRef<FlatList<Miembro>>(null);

  // --- Formulario de registro ---
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [celular, setCelular] = useState('');
  const [fechaInscripcion, setFechaInscripcion] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // --- Formulario de planes nuevos ---
  const [newPlanDescripcion, setNewPlanDescripcion] = useState('');
  const [newPlanPrecio, setNewPlanPrecio] = useState('');
  const [newPlanDuracion, setNewPlanDuracion] = useState('');
  const [newPlanTipo, setNewPlanTipo] = useState<'meses' | 'dias'>('meses');

  // --- Control ---
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Días hacia adelante del filtro "Por Vencer"; se eligen con el botón junto al buscador.
  const [notificationDays, setNotificationDays] = useState(DIAS_POR_VENCER_PREDETERMINADO);

  // --- Edición ---
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [miembroParaEditar, setMiembroParaEditar] = useState<Miembro | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editEdad, setEditEdad] = useState('');
  const [editCelular, setEditCelular] = useState('');
  const [editLastInscriptionDate, setEditLastInscriptionDate] = useState(new Date());
  const [editShowDatePicker, setEditShowDatePicker] = useState(false);
  const [editLastPlanId, setEditLastPlanId] = useState<string | null>(null);
  // Fecha y plan de la última inscripción al abrir la edición: si no cambian, no se recalculan
  // el vencimiento ni los montos.
  const [editInicial, setEditInicial] = useState<{ fecha: Date; planId: string | null } | null>(null);

  // El rango elegido se recuerda; si se cambia antes de que termine de cargarse, gana el elegido.
  const diasElegidos = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(CLAVE_DIAS_POR_VENCER)
      .then((guardado) => {
        if (!diasElegidos.current) setNotificationDays(leerDiasPorVencer(guardado));
      })
      .catch(() => {}); // si no se puede leer, se usan 7 días
  }, []);

  // Cambia de página y sube al comienzo de la lista (el buscador y los filtros quedan fijos arriba,
  // así que la lista puede estar desplazada al elegirlos).
  const irAPagina = (nueva: number) => {
    setPagina(nueva);
    listaRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  // Elegir un rango aplica el filtro "Por Vencer".
  const cambiarDiasPorVencer = (dias: number) => {
    diasElegidos.current = true;
    setNotificationDays(dias);
    setActiveFilter('Por Vencer');
    irAPagina(1);
    AsyncStorage.setItem(CLAVE_DIAS_POR_VENCER, String(dias)).catch(() => {});
  };

  // Si se elige una cantidad antes de que termine de cargarse la guardada, gana la elegida.
  const porPaginaElegida = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(CLAVE_POR_PAGINA)
      .then((guardado) => {
        if (!porPaginaElegida.current) setPorPagina(leerPorPagina(guardado));
      })
      .catch(() => {}); // si no se puede leer, se usa la cantidad predeterminada
  }, []);

  // Al cambiar la búsqueda o el filtro, se vuelve al comienzo de la primera página.
  const cambiarBusqueda = (texto: string) => {
    setSearchQuery(texto);
    irAPagina(1);
  };
  const cambiarFiltro = (filtro: FiltroLista) => {
    setActiveFilter(filtro);
    irAPagina(1);
  };
  const cambiarPorPagina = (cantidad: PorPagina) => {
    porPaginaElegida.current = true;
    setPorPagina(cantidad);
    irAPagina(1);
    AsyncStorage.setItem(CLAVE_POR_PAGINA, String(cantidad)).catch(() => {});
  };

  const onDateChange = (_event: unknown, selectedDate?: Date) => {
    const currentDate = selectedDate || fechaInscripcion;
    setShowDatePicker(Platform.OS === 'ios');
    setFechaInscripcion(currentDate);
  };

  // Bloqueo inmediato de las acciones que guardan datos. Una ref cambia al instante; el estado
  // isSubmitting solo en el siguiente render, así que un doble toque (o dos confirmaciones de
  // "nombre repetido" abiertas a la vez) podía registrar dos veces al mismo miembro.
  const operacionEnCurso = useRef(false);
  const sinRepetir = (accion: () => Promise<void>) => async () => {
    if (operacionEnCurso.current) return;
    operacionEnCurso.current = true;
    try {
      await accion();
    } finally {
      operacionEnCurso.current = false;
    }
  };

  const handleGuardarMiembro = sinRepetir(async () => {
    const plan = planes.find(p => p.id === planSeleccionadoId);
    if (nombre.trim() === '' || !plan) return Alert.alert('Error', 'El nombre y el plan son obligatorios.');
    const edadValida = validarEdad(edad);
    if (!edadValida.ok) return Alert.alert('Edad no válida', edadValida.error);
    const celularValido = validarCelular(celular);
    if (!celularValido.ok) return Alert.alert('Celular no válido', celularValido.error);
    const repetido = buscarNombreRepetido(nombre, todos);
    if (repetido && !(await confirmarNombreRepetido(repetido, 'Registrar'))) return;
    setIsSubmitting(true);
    try {
      await registrarMiembro(
        { nombre: nombre.trim(), edad: edadValida.valor, celular: celularValido.valor },
        fechaInscripcion,
        plan,
      );
      setNombre(''); setEdad(''); setCelular('');
      if (planes.length > 0) setPlanSeleccionadoId(planes[0].id);
      setRegistroModalVisible(false);
    } catch {
      Alert.alert('Error', 'No se pudo registrar al miembro.');
    } finally {
      setIsSubmitting(false);
    }
  });

  const handleConfirmarRenovacion = sinRepetir(async () => {
    const plan = planes.find(p => p.id === planSeleccionadoId);
    if (!miembroParaRenovar || !plan) return;
    setIsSubmitting(true);
    try {
      await renovarMembresia(miembroParaRenovar, plan);
      setRenovarModalVisible(false);
      setMiembroParaRenovar(null);
    } catch {
      Alert.alert('Error', 'No se pudo renovar la membresía.');
    } finally {
      setIsSubmitting(false);
    }
  });

  // Archivar en lugar de borrar: el historial de pagos se conserva y sigue en Reportes.
  const handleArchivarMiembro = (miembro: Miembro) => {
    Alert.alert(
      "Archivar miembro",
      `${miembro.nombre} dejará de aparecer en la lista y no recibirá recordatorios. Sus pagos se mantienen en Reportes. Puedes restaurarlo desde "Archivados".`,
      [{ text: "Cancelar", style: "cancel" }, {
        text: "Archivar", style: "destructive", onPress: async () => {
          try { await archivarMiembro(miembro.id); } catch { Alert.alert('Error', 'No se pudo archivar al miembro.'); }
        }
      }]
    );
  };

  // Solo los archivados se pueden borrar, y se pide confirmar: se pierden sus pagos.
  const handleBorrarMiembro = (miembro: Miembro) => {
    if (!miembro.archivado) return;
    Alert.alert(
      "Borrar para siempre",
      avisoBorrarMiembro(miembro),
      [{ text: "Cancelar", style: "cancel" }, {
        text: "Borrar", style: "destructive", onPress: async () => {
          try {
            await borrarMiembroArchivado(miembro.id);
          } catch {
            Alert.alert('Error', 'No se pudo borrar al miembro. Revisa tu conexión y que siga archivado.');
          }
        }
      }]
    );
  };

  const handleRestaurarMiembro = async (miembro: Miembro) => {
    try {
      await restaurarMiembro(miembro.id);
      Alert.alert('Miembro restaurado', `${miembro.nombre} vuelve a aparecer en la lista.`);
    } catch {
      Alert.alert('Error', 'No se pudo restaurar al miembro.');
    }
  };

  const handleGuardarPlan = sinRepetir(async () => {
    if (isSubmitting) return;
    const descripcion = newPlanDescripcion.trim();
    if (!descripcion || !newPlanPrecio || !newPlanDuracion) return Alert.alert('Error', 'Todos los campos son obligatorios.');
    const precio = validarPrecio(newPlanPrecio);
    if (!precio.ok) return Alert.alert('Precio no válido', precio.error);
    const duracion = validarDuracion(newPlanDuracion, newPlanTipo);
    if (!duracion.ok) return Alert.alert('Duración no válida', duracion.error);
    setIsSubmitting(true);
    try {
      await crearPlan(descripcion, precio.valor, newPlanTipo, duracion.valor);
      setNewPlanDescripcion(''); setNewPlanPrecio(''); setNewPlanDuracion('');
      Alert.alert('Éxito', 'El nuevo plan ha sido creado.');
    } catch {
      Alert.alert('Error', 'No se pudo crear el plan.');
    } finally {
      setIsSubmitting(false);
    }
  });


  const handleBorrarPlan = (planId: string) => {
    Alert.alert("Confirmar Borrado", "¿Estás seguro de que quieres borrar este plan?",
      [{ text: "Cancelar", style: "cancel" }, {
        text: "Borrar", style: "destructive", onPress: async () => {
          try { await borrarPlan(planId); Alert.alert("Éxito", "El plan ha sido borrado."); } catch { Alert.alert("Error", "No se pudo borrar el plan."); }
        }
      }]
    );
  };

  const handleAbrirRenovar = (miembro: Miembro) => {
    setMiembroParaRenovar(miembro);
    if (planes.length > 0) setPlanSeleccionadoId(planes[0].id);
    setRenovarModalVisible(true);
  };

  const handleAbrirEditar = (miembro: Miembro) => {
    if (!miembro.inscripciones || miembro.inscripciones.length === 0) {
      Alert.alert("Error", "Este miembro no tiene inscripciones para editar.");
      return;
    }
    const lastInscription = inscripcionesRecientesPrimero(miembro.inscripciones)[0];
    const lastPlan = planes.find(p => p.descripcion === lastInscription.planDescripcion && p.precio === lastInscription.monto);
    // Si el plan original ya no existe o cambió de precio, no se elige otro por defecto: si se
    // cambia la fecha, hay que elegir el plan (antes se usaba el más barato y se reescribía el monto).
    const planId = lastPlan ? lastPlan.id : null;

    setMiembroParaEditar(miembro);
    setEditNombre(miembro.nombre);
    setEditEdad(miembro.edad || '');
    setEditCelular(miembro.celular || '');
    setEditLastInscriptionDate(lastInscription.fecha);
    setEditLastPlanId(planId);
    setEditInicial({ fecha: lastInscription.fecha, planId });
    setEditModalVisible(true);
  };

  // true si en la edición se cambió la fecha o el plan de la última inscripción
  const inscripcionEditada = !!editInicial
    && (!mismoDia(editInicial.fecha, editLastInscriptionDate) || editInicial.planId !== editLastPlanId);

  const handleGuardarEdicion = sinRepetir(async () => {
    if (!miembroParaEditar) return;
    if (editNombre.trim() === '') return Alert.alert('Error', 'El nombre no puede estar vacío.');
    const plan = planes.find(p => p.id === editLastPlanId);
    if (inscripcionEditada && !plan) {
      return Alert.alert("Elige el plan", "Para cambiar la fecha o el plan de la última inscripción, elige el plan que corresponde.");
    }
    // La última inscripción no puede quedar antes que la previa: si es otro día, se avisa; si es el
    // mismo día con una hora anterior (el selector guarda la hora de antes), se guarda un minuto
    // después de la previa para que siga siendo la última.
    const anterior = fechaInscripcionAnterior(miembroParaEditar);
    let fechaUltima = editLastInscriptionDate;
    if (inscripcionEditada && anterior && fechaUltima.getTime() <= anterior.getTime()) {
      if (!mismoDia(fechaUltima, anterior)) {
        return Alert.alert(
          'Fecha no válida',
          `La última inscripción no puede ser anterior a la previa (${anterior.toLocaleDateString('es-PE')}).`,
        );
      }
      fechaUltima = new Date(anterior.getTime() + 60_000);
    }

    // Solo se validan los campos que cambiaron: un celular antiguo con otro formato no
    // impide editar el resto de los datos del miembro.
    let edadFinal = editEdad.trim();
    if (edadFinal !== String(miembroParaEditar.edad ?? '').trim()) {
      const edadValida = validarEdad(editEdad);
      if (!edadValida.ok) return Alert.alert('Edad no válida', edadValida.error);
      edadFinal = edadValida.valor;
    }
    let celularFinal = editCelular.trim();
    if (celularFinal !== String(miembroParaEditar.celular ?? '').trim()) {
      const celularValido = validarCelular(editCelular);
      if (!celularValido.ok) return Alert.alert('Celular no válido', celularValido.error);
      celularFinal = celularValido.valor;
    }
    if (editNombre.trim() !== miembroParaEditar.nombre) {
      const repetido = buscarNombreRepetido(editNombre, todos, miembroParaEditar.id);
      if (repetido && !(await confirmarNombreRepetido(repetido, 'Guardar'))) return;
    }

    setIsSubmitting(true);
    try {
      await actualizarMiembro(
        miembroParaEditar,
        { nombre: editNombre.trim(), edad: edadFinal, celular: celularFinal },
        inscripcionEditada && plan ? { fecha: fechaUltima, plan } : undefined,
        planes,
      );
      setEditModalVisible(false);
      setMiembroParaEditar(null);
      Alert.alert('Éxito', 'Miembro actualizado correctamente.');
    } catch (error) {
      console.error("Error actualizando miembro:", error);
      Alert.alert('Error', 'No se pudo actualizar el miembro.');
    } finally {
      setIsSubmitting(false);
    }
  });

  const newCalculatedExpiryDate = useMemo(() => {
    if (miembroParaEditar && !inscripcionEditada) {
      return `${miembroParaEditar.fechaVencimiento.toLocaleDateString('es-PE')} (sin cambios)`;
    }
    if (!editLastPlanId) return "Seleccione un plan";
    const plan = planes.find(p => p.id === editLastPlanId);
    if (!plan) return "Error";
    if (!miembroParaEditar) return '';
    return vencimientoEditandoUltima(miembroParaEditar, editLastInscriptionDate, plan, planes).vence.toLocaleDateString('es-PE');
  }, [miembroParaEditar, inscripcionEditada, editLastInscriptionDate, editLastPlanId, planes]);

  const verArchivados = activeFilter === 'Archivados';
  const filteredMiembros = useMemo(
    () => (activeFilter === 'Archivados'
      ? filtrarMiembros(archivados, 'Todos', searchQuery, notificationDays)
      : filtrarMiembros(miembros, activeFilter, searchQuery, notificationDays)),
    [miembros, archivados, searchQuery, activeFilter, notificationDays],
  );
  const paginaActual = useMemo(
    () => paginar(filteredMiembros, pagina, porPagina),
    [filteredMiembros, pagina, porPagina],
  );
  // Si la página dejó de existir (p. ej. se archivó al único miembro de la última), se guarda la
  // que se muestra; si no, al volver a crecer la lista saltaría sola a la página anterior.
  if (paginaActual.pagina !== pagina) setPagina(paginaActual.pagina);

  if (loading) {
    return <PantallaCarga />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader title="Miembros" />

      <Dashboard miembros={miembros} todos={todos} colors={colors} />

      {miembrosIncompletos.length > 0 && (
        <View style={styles.warningBanner}>
          <Ionicons name="warning-outline" size={20} color="#ffab00" />
          <Text style={styles.warningText}>
            {miembrosIncompletos.length === 1
              ? '1 miembro tiene datos incompletos y no se muestra: '
              : `${miembrosIncompletos.length} miembros tienen datos incompletos y no se muestran: `}
            {miembrosIncompletos.map(m => `${m.nombre} (${m.motivo})`).join(', ')}.
            {' '}Corrígelos en la consola de Firebase.
          </Text>
        </View>
      )}

      <View style={[styles.listHeader, styles.searchRow]}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar nombre o fecha (dd/mm/aaaa)..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={cambiarBusqueda}
            returnKeyType="search"
          />
          {searchQuery !== '' && (
            <TouchableOpacity
              onPress={() => cambiarBusqueda('')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Borrar búsqueda"
            >
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        <RangoPorVencer
          dias={notificationDays}
          onCambiar={cambiarDiasPorVencer}
          activo={activeFilter === 'Por Vencer'}
          colors={colors}
        />
      </View>

      <FilterButtons
        activeFilter={activeFilter}
        setActiveFilter={cambiarFiltro}
        colors={colors}
      />

      <FlatList
        ref={listaRef}
        data={paginaActual.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        renderItem={({ item }) => (
          <MemberCard
            item={item}
            colors={colors}
            onRenew={handleAbrirRenovar}
            onArchive={handleArchivarMiembro}
            onRestore={handleRestaurarMiembro}
            onDelete={handleBorrarMiembro}
            onWhatsapp={contactarPorWhatsApp}
            onEdit={handleAbrirEditar}
          />
        )}
        ListFooterComponent={paginaActual.total > 0 ? (
          <Paginacion
            pagina={paginaActual}
            porPagina={porPagina}
            onCambiarPagina={irAPagina}
            onCambiarPorPagina={cambiarPorPagina}
            colors={colors}
          />
        ) : undefined}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {errorMiembros
                ? 'No se pudieron cargar los miembros. Revisa tu conexión y vuelve a abrir la app.'
                : verArchivados
                  ? 'No hay miembros archivados.'
                  : 'No se encontraron miembros con los filtros seleccionados.'}
            </Text>
          </View>
        }
      />

      <TouchableOpacity style={[styles.fab, { bottom: 24 + insets.bottom }]} onPress={() => { setFechaInscripcion(new Date()); setRegistroModalVisible(true); }}>
        <Ionicons name="person-add-outline" size={30} color="white" />
      </TouchableOpacity>

      {/* --- Modales --- */}
      <ManagePlansModal
        visible={gestionarPlanesModalVisible}
        onClose={() => setGestionarPlanesModalVisible(false)}
        colors={colors}
        planes={planes}
        onDeletePlan={handleBorrarPlan}
        newPlanDescripcion={newPlanDescripcion} setNewPlanDescripcion={setNewPlanDescripcion}
        newPlanPrecio={newPlanPrecio} setNewPlanPrecio={setNewPlanPrecio}
        newPlanDuracion={newPlanDuracion} setNewPlanDuracion={setNewPlanDuracion}
        newPlanTipo={newPlanTipo} setNewPlanTipo={setNewPlanTipo}
        isSubmitting={isSubmitting}
        onSavePlan={handleGuardarPlan}
      />

      <RegisterMemberModal
        visible={registroModalVisible}
        onClose={() => setRegistroModalVisible(false)}
        onSave={handleGuardarMiembro}
        onManagePlans={() => setGestionarPlanesModalVisible(true)}
        colors={colors}
        nombre={nombre} setNombre={setNombre}
        edad={edad} setEdad={setEdad}
        celular={celular} setCelular={setCelular}
        fechaInscripcion={fechaInscripcion}
        onDateChange={onDateChange}
        showDatePicker={showDatePicker} setShowDatePicker={setShowDatePicker}
        planSeleccionadoId={planSeleccionadoId} setPlanSeleccionadoId={setPlanSeleccionadoId}
        planes={planes}
        isSubmitting={isSubmitting}
      />

      <RenewMembershipModal
        visible={renovarModalVisible}
        onClose={() => setRenovarModalVisible(false)}
        onConfirm={handleConfirmarRenovacion}
        colors={colors}
        miembroParaRenovar={miembroParaRenovar}
        planes={planes}
        planSeleccionadoId={planSeleccionadoId}
        setPlanSeleccionadoId={setPlanSeleccionadoId}
        isSubmitting={isSubmitting}
      />

      {miembroParaEditar && (
        <EditMemberModal
          visible={editModalVisible}
          onClose={() => setEditModalVisible(false)}
          colors={colors}
          isSubmitting={isSubmitting}
          onSave={handleGuardarEdicion}
          nombre={editNombre} setNombre={setEditNombre}
          edad={editEdad} setEdad={setEditEdad}
          celular={editCelular} setCelular={setEditCelular}
          lastInscriptionDate={editLastInscriptionDate}
          setLastInscriptionDate={setEditLastInscriptionDate}
          showDatePicker={editShowDatePicker}
          setShowDatePicker={setEditShowDatePicker}
          lastPlanId={editLastPlanId}
          setLastPlanId={setEditLastPlanId}
          planes={planes}
          newCalculatedExpiryDate={newCalculatedExpiryDate}
        />
      )}
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listHeader: { paddingHorizontal: 10, paddingTop: 10, backgroundColor: colors.background },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', height: 45, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, backgroundColor: colors.card },
  searchInput: { flex: 1, height: '100%', marginHorizontal: 8, color: colors.text, fontSize: 16 },
  emptyContainer: { flex: 1, marginTop: 50, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  emptyText: { fontSize: 18, color: colors.textSecondary, textAlign: 'center' },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 10,
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffab00',
    backgroundColor: 'rgba(255, 171, 0, 0.12)',
  },
  warningText: { flex: 1, marginLeft: 8, fontSize: 13, color: colors.text },
  fab: { position: 'absolute', width: 60, height: 60, alignItems: 'center', justifyContent: 'center', right: 24, backgroundColor: colors.primary, borderRadius: 30, elevation: 8 },
});
