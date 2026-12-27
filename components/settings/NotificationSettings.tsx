import React from 'react';
import { Text, StyleSheet, FlatList, TouchableOpacity, View } from 'react-native';
import SettingItem from '../ui/SettingItem';
import Collapsible from '../ui/Collapsible';
import { formatDayMonth, OPCIONES_DIAS_RECORDATORIOS } from '../../utils/reminders';
import type { Miembro } from '../../utils/miembros';
import type { ThemeColors } from '../../context/ThemeContext';

type Reminder = {
  miembro: Miembro;
  date: Date;
};

const etiquetaRango = (dias: number) => (dias === 0 ? 'Hoy' : `${dias} días`);

type Props = {
  colors: ThemeColors;
  reminders: Reminder[];
  days: number;
  onChangeDays: (days: number) => void;
  onEditTime: (miembro: Reminder['miembro']) => void;
};

const pad2 = (n: number) => String(n).padStart(2, '0');

const isToday = (date: Date) => {
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
};

// Lista de los próximos recordatorios de vencimiento (se envían el día anterior al vencimiento),
// con un filtro del rango de días. Al tocar un miembro se puede cambiar la hora de su recordatorio.
const NotificationSettings = ({
  colors,
  reminders,
  days,
  onChangeDays,
  onEditTime,
}: Props) => {
  const styles = getStyles(colors);

  const renderReminder = ({ item }: { item: Reminder }) => {
    const { miembro, date } = item;
    const day = isToday(date) ? 'Hoy' : formatDayMonth(date);
    return (
      <SettingItem
        icon="person-outline"
        text={miembro.nombre}
        colors={colors}
        onPress={() => onEditTime(miembro)}
        rightContent={
          <Text style={styles.valueText}>
            {`${day} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`}
          </Text>
        }
      />
    );
  };

  return (
    <Collapsible title={`PRÓXIMOS RECORDATORIOS (${reminders.length})`} colors={colors}>
      <View style={styles.filtro}>
        {OPCIONES_DIAS_RECORDATORIOS.map((opcion) => {
          const elegida = opcion === days;
          return (
            <TouchableOpacity
              key={opcion}
              style={[styles.opcion, elegida && { backgroundColor: colors.primary, borderColor: colors.primary }]}
              onPress={() => onChangeDays(opcion)}
              accessibilityRole="button"
              accessibilityState={{ selected: elegida }}
            >
              <Text style={[styles.opcionTexto, elegida && styles.opcionTextoElegida]}>{etiquetaRango(opcion)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {/* El filtro va por la fecha del aviso, no la del vencimiento (en "Por Vencer", "Hoy" es el vencimiento). */}
      <Text style={styles.nota}>Cada aviso llega un día antes de que venza el plan.</Text>
      {reminders.length > 0 ? (
        <FlatList
          data={reminders}
          keyExtractor={(item) => item.miembro.id}
          renderItem={renderReminder}
          scrollEnabled={false} // El scroll principal ya existe
        />
      ) : (
        <Text style={styles.emptyText}>
          {days === 0 ? 'No hay recordatorios para hoy.' : `No hay recordatorios en los próximos ${days} días.`}
        </Text>
      )}
    </Collapsible>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  valueText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  filtro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  opcion: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    margin: 3,
  },
  nota: { textAlign: 'center', color: colors.textSecondary, fontSize: 12, paddingHorizontal: 10, paddingBottom: 6 },
  opcionTexto: { color: colors.text, fontSize: 13, fontWeight: '600' },
  opcionTextoElegida: { color: '#fff' },
});

export default NotificationSettings;
