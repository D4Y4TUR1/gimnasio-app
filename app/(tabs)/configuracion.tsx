import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Alert, AppState, Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signOut } from 'firebase/auth';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import { auth, db } from '../../firebaseConfig';
import { collection, doc, updateDoc, getDocs } from 'firebase/firestore';
import { useMiembros } from '../../context/MiembrosContext';
import * as Sharing from 'expo-sharing';
// SDK 58: la API antigua (cacheDirectory, writeAsStringAsync) lanza error; se usa File/Paths.
import { File, Paths } from 'expo-file-system';
import * as XLSX from 'xlsx';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { borrarCredenciales, leerCredenciales } from '../../services/credenciales';
import { DIAS_RECORDATORIOS_PREDETERMINADO, leerDiasRecordatorios, recordatoriosHasta } from '../../utils/reminders';
import { URL_SOPORTE } from '../../utils/marca';
import { type Miembro, toDateOrNull } from '../../utils/miembros';

import AppearanceSettings from '../../components/settings/AppearanceSettings';
import NotificationSettings from '../../components/settings/NotificationSettings';
import DataSettings from '../../components/settings/DataSettings';
import SupportSettings from '../../components/settings/SupportSettings';
import SecuritySettings from '../../components/settings/SecuritySettings';
import SettingsFooter from '../../components/settings/SettingsFooter';
import AppHeader from '../../components/ui/AppHeader';

// Rango del filtro de "Próximos recordatorios" (se recuerda entre aperturas de la app).
const CLAVE_DIAS_RECORDATORIOS = 'recordatorios_dias';

const formatFecha = (value: unknown) => {
  const fecha = toDateOrNull(value);
  return fecha ? fecha.toLocaleDateString('es-PE') : '';
};

export default function ConfiguracionScreen() {
  const { isDarkMode, updateTheme, colors } = useTheme();
  const styles = getStyles(colors);

  const [isExporting, setIsExporting] = useState(false);
  // Miembros compartidos por todas las pestañas (ver context/MiembrosContext.tsx).
  const { miembros } = useMiembros();
  const [editingMember, setEditingMember] = useState<Miembro | null>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Rango de días de "Próximos recordatorios"; si se cambia antes de que termine de cargarse lo
  // guardado, gana lo elegido.
  const [diasRecordatorios, setDiasRecordatorios] = useState(DIAS_RECORDATORIOS_PREDETERMINADO);
  const diasRecordatoriosElegidos = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(CLAVE_DIAS_RECORDATORIOS)
      .then((guardado) => {
        if (!diasRecordatoriosElegidos.current) setDiasRecordatorios(leerDiasRecordatorios(guardado));
      })
      .catch(() => {});
  }, []);
  const cambiarDiasRecordatorios = (dias: number) => {
    diasRecordatoriosElegidos.current = true;
    setDiasRecordatorios(dias);
    AsyncStorage.setItem(CLAVE_DIAS_RECORDATORIOS, String(dias)).catch(() => {});
  };

  // Recordatorios que se envían desde hoy hasta dentro de diasRecordatorios días.
  // El día actual se actualiza al volver a la app, para que la lista no quede
  // desfasada si la app pasó la medianoche abierta.
  const [today, setToday] = useState(() => new Date().setHours(0, 0, 0, 0));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(new Date().setHours(0, 0, 0, 0));
    });
    return () => subscription.remove();
  }, []);

  const upcomingReminders = useMemo(
    () => recordatoriosHasta(miembros, diasRecordatorios, new Date(today)),
    [miembros, today, diasRecordatorios],
  );

  const handleEditMemberTime = (miembro: Miembro) => {
    setEditingMember(miembro);
    setShowTimePicker(true);
  };

  const handleMemberTimeChange = async (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowTimePicker(false);
    if (event.type === "set" && editingMember) {
      const currentDate = selectedDate || new Date();
      const hours = currentDate.getHours().toString().padStart(2, '0');
      const minutes = currentDate.getMinutes().toString().padStart(2, '0');
      const timeString = `${hours}:${minutes}`;
      
      try {
        const memberDocRef = doc(db, 'miembros', editingMember.id);
        await updateDoc(memberDocRef, { horaNotificacion: timeString });
        Alert.alert("Éxito", `Hora de recordatorio para ${editingMember.nombre} actualizada a ${timeString}.`);
      } catch {
        Alert.alert("Error", "No se pudo actualizar la hora.");
      } finally {
        setEditingMember(null);
      }
    } else {
        setEditingMember(null);
    }
  };
  
  const getTimeForPicker = () => {
    const time = new Date();
    if (editingMember && editingMember.horaNotificacion) {
        const [hours, minutes] = editingMember.horaNotificacion.split(':');
        time.setHours(parseInt(hours, 10), parseInt(minutes, 10));
    } else {
      time.setHours(8, 0);
    }
    return time;
  }
  
  // Los recordatorios se cancelan solos al salir de las pestañas (ExpirationReminders),
  // es decir, solo si el cierre de sesión se completa.
  const handleLogout = () => signOut(auth).catch(() => Alert.alert("Error", "No se pudo cerrar la sesión."));
  
  const handleOlvidarCredenciales = async () => {
    if (!(await leerCredenciales())) {
      return Alert.alert("Sin datos guardados", "No hay usuario ni contraseña guardados en este teléfono.");
    }
    Alert.alert(
      "Borrar datos guardados",
      "Se borrarán el usuario y la contraseña recordados en este teléfono. La sesión actual sigue abierta; al volver a iniciar sesión habrá que escribirlos.",
      [{ text: "Cancelar", style: "cancel" }, {
        text: "Borrar", style: "destructive", onPress: async () => {
          const borradas = await borrarCredenciales();
          if (borradas) Alert.alert("Listo", "Se borraron el usuario y la contraseña guardados.");
          else Alert.alert("Error", "No se pudieron borrar los datos guardados.");
        },
      }],
    );
  };

  const handleReportProblem = () => Linking.openURL(URL_SOPORTE).catch(() => Alert.alert("Error", "No se pudo abrir el enlace."));

  const handleExport = async (type: 'members' | 'payments') => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      let dataToExport: Record<string, unknown>[] = [];
      let fileName = '';
      if (type === 'members') {
        fileName = 'Miembros.xlsx';
        const querySnapshot = await getDocs(collection(db, "miembros"));
        // El respaldo incluye a todos los miembros, también a los de datos incompletos.
        dataToExport = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            "Nombre": data.nombre, "Edad": data.edad, "Celular": data.celular,
            "Fecha Vencimiento": formatFecha(data.fechaVencimiento),
            "Ultimo Pago": data.montoUltimoPago, "Pago Total": data.montoTotal,
            "Hora Recordatorio": data.horaNotificacion || '08:00',
            "Archivado": data.archivado === true ? 'Sí' : 'No',
          };
        });
      } else if (type === 'payments') {
        fileName = 'Pagos.xlsx';
        const querySnapshot = await getDocs(collection(db, "miembros"));
        const pagos: { fecha: Date | null; fila: Record<string, unknown> }[] = [];
        querySnapshot.docs.forEach(doc => {
          const memberData = doc.data();
          if (Array.isArray(memberData.inscripciones)) {
            memberData.inscripciones.forEach(insc => {
              pagos.push({
                fecha: toDateOrNull(insc?.fecha),
                fila: { "Miembro": memberData.nombre, "Plan": insc?.planDescripcion, "Monto Pagado": insc?.monto },
              });
            });
          }
        });
        // Del pago más reciente al más antiguo, ordenando por la fecha real (no por el texto);
        // los pagos sin fecha van al final.
        pagos.sort((a, b) => (b.fecha?.getTime() ?? -Infinity) - (a.fecha?.getTime() ?? -Infinity));
        dataToExport = pagos.map(({ fecha, fila }) => ({
          "Fecha de Pago": fecha ? fecha.toLocaleDateString('es-PE') : '',
          ...fila,
        }));
      }
      if (dataToExport.length === 0) {
        Alert.alert("Sin Datos", "No hay datos para exportar.");
        setIsExporting(false); // Detener el indicador de carga
        return;
      }
      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Datos");
      const wbout = XLSX.write(wb, { type: 'base64', bookType: "xlsx" });
      const file = new File(Paths.cache, fileName);
      file.create({ overwrite: true });
      await file.write(wbout, { encoding: 'base64' });
      await Sharing.shareAsync(file.uri, { dialogTitle: 'Compartir o Guardar Archivo', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    } catch (error) {
        console.error("Error al exportar:", error);
        Alert.alert("Error", "No se pudo generar el archivo de exportación.");
    } finally {
        setIsExporting(false);
    }
  };

  const toggleTheme = () => updateTheme(isDarkMode ? 'light' : 'dark');

  // Sin barra de pestañas, el pie queda sobre la barra del sistema gracias al borde inferior.
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader title="Configuración" />
      <ScrollView style={styles.content}>
        
        <AppearanceSettings isDarkMode={isDarkMode} toggleTheme={toggleTheme} colors={colors} />
        
        
        <NotificationSettings
            colors={colors}
            reminders={upcomingReminders}
            days={diasRecordatorios}
            onChangeDays={cambiarDiasRecordatorios}
            onEditTime={handleEditMemberTime}
        />
        
        {showTimePicker && (
          <DateTimePicker value={getTimeForPicker()} mode={'time'} is24Hour={true} display="default" onChange={handleMemberTimeChange} />
        )}

        <DataSettings colors={colors} handleExport={handleExport} isExporting={isExporting} />
        <SupportSettings colors={colors} handleReportProblem={handleReportProblem} />
        <SecuritySettings colors={colors} handleLogout={handleLogout} handleOlvidarCredenciales={handleOlvidarCredenciales} />
        
      </ScrollView>

      <SettingsFooter colors={colors} />
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1 },
});
