import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import type { Miembro } from '../../utils/miembros';

type DashboardProps = {
  /** Miembros no archivados: se cuentan los activos. */
  miembros: Miembro[];
  /** Todos, archivados incluidos: los ingresos del mes no deben bajar al archivar a alguien. */
  todos: Miembro[];
  colors: ThemeColors;
};

// Resumen de la pestaña Miembros. Los próximos vencimientos ya se ven con el filtro
// "Por Vencer" y en Configuración → Próximos recordatorios (con la hora de cada aviso).
const Dashboard = ({ miembros, todos, colors }: DashboardProps) => {
  const styles = getStyles(colors);

  const { activeCount, monthlyIncome } = useMemo(() => {
    const hoy = new Date();
    const mesActual = hoy.getMonth();
    const anioActual = hoy.getFullYear();

    const activeCount = miembros.filter(miembro => miembro.fechaVencimiento >= hoy).length;

    let monthlyIncome = 0;
    todos.forEach(miembro => {
      miembro.inscripciones.forEach(insc => {
        const fechaInsc = new Date(insc.fecha);
        if (fechaInsc.getMonth() === mesActual && fechaInsc.getFullYear() === anioActual) {
          monthlyIncome += Number(insc.monto) || 0; // un monto faltante cuenta como 0, no como NaN
        }
      });
    });

    return { activeCount, monthlyIncome };
  }, [miembros, todos]);

  return (
    <View style={styles.dashboardContainer}>
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{activeCount}</Text>
          <View style={styles.statLabelContainer}>
            <MaterialCommunityIcons name="weight-lifter" size={16} color={colors.textSecondary} />
            <Text style={styles.statLabel}>Miembros activos</Text>
          </View>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>S/ {monthlyIncome.toFixed(2)}</Text>
          <View style={styles.statLabelContainer}>
            <FontAwesome name="money" size={16} color={colors.textSecondary} />
            <Text style={styles.statLabel}>Ingresos del Mes</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  dashboardContainer: { paddingHorizontal: 15, paddingVertical: 10, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-around' },
  statBox: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#1e88e5' },
  statLabelContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statLabel: { fontSize: 14, color: colors.textSecondary, marginLeft: 5 },
});

export default Dashboard;
