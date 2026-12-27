import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Contexto y configuración
import { useMiembros } from '../../context/MiembrosContext';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';

// Componentes de reportes
import AppHeader from '../../components/ui/AppHeader';
import { DateFilter } from '../../components/reports/DateFilter';
import { InactiveMembersList } from '../../components/reports/InactiveMembersList';
import { Kpi } from '../../components/reports/Kpi';
import { PlanPopularityChart } from '../../components/reports/PlanPopularityChart';
import { ReportChart } from '../../components/reports/ReportChart';
import { buildPeriods, getGranularity, granularityTitle, periodKey } from '../../components/reports/periods';
import { contactarPorWhatsApp } from '../../services/whatsapp';
import type { Miembro } from '../../utils/miembros';
import type { DetallePunto } from '../../components/reports/ChartSelection';

const formatSoles = (monto: number) => `S/ ${monto.toFixed(2)}`;

export default function ReportesScreen() {
    const { colors } = useTheme();
    const styles = getStyles(colors);
    const insets = useSafeAreaInsets();

    // --- ESTADO ---
    // Miembros compartidos por todas las pestañas (ver context/MiembrosContext.tsx), sin los de
    // datos incompletos. Se usan todos, archivados incluidos: sus pagos siguen contando en los ingresos.
    const { todos } = useMiembros();
    const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const [endDate, setEndDate] = useState(new Date());
    const [inactiveDaysFilter, setInactiveDaysFilter] = useState(30);

    // --- CONFIGURACIÓN DE GRÁFICOS ---
    const chartConfig = {
        backgroundGradientFrom: colors.card,
        backgroundGradientTo: colors.card,
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(30, 136, 229, ${opacity})`,
        labelColor: (opacity = 1) => colors.textSecondary,
        style: { borderRadius: 16 },
        propsForDots: { r: "6", strokeWidth: "2", stroke: "#0288d1" },

    };

    // --- DATOS MEMORIZADOS ---
    const reportData = useMemo(() => {
        // ... (La lógica de cálculo de useMemo permanece exactamente igual que en tu archivo original)
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        const today = new Date();
        const inactiveCutoffDate = new Date();
        inactiveCutoffDate.setDate(today.getDate() - inactiveDaysFilter);
        
        let totalIncome = 0;
        let newMembersCount = 0;
        const planCounts: Record<string, number> = {};
        const planIncome: Record<string, number> = {};
        const inactiveMembers: Miembro[] = [];

        // La agrupación (día, semana, mes, trimestre o año) depende del largo del período,
        // y se incluyen todos los períodos del rango aunque no tengan inscripciones.
        const granularity = getGranularity(start, end);
        const periods = buildPeriods(start, end, granularity);
        const totalsByPeriod = new Map(periods.map(p => [p.key, { income: 0, registrations: 0 }]));

        todos.forEach(miembro => {
            // Los archivados no aparecen entre los inactivos a contactar.
            if (!miembro.archivado && miembro.fechaVencimiento < today && (inactiveDaysFilter === Infinity || miembro.fechaVencimiento >= inactiveCutoffDate)) {
                inactiveMembers.push(miembro);
            }

            const fechaPrimerRegistro = miembro.inscripciones.length > 0 ? new Date(miembro.inscripciones[0].fecha) : null;
            if (fechaPrimerRegistro && fechaPrimerRegistro >= start && fechaPrimerRegistro <= end) {
                newMembersCount++;
            }

            if (miembro.inscripciones) {
                miembro.inscripciones.forEach(insc => {
                    const fechaInscripcion = new Date(insc.fecha);
                    if (fechaInscripcion >= start && fechaInscripcion <= end) {
                        // Un monto faltante o no numérico cuenta como 0 en vez de volver NaN el total.
                        const monto = Number(insc.monto) || 0;
                        totalIncome += monto;
                        const planDesc = insc.planDescripcion || 'Sin Descripción';
                        planCounts[planDesc] = (planCounts[planDesc] || 0) + 1;
                        planIncome[planDesc] = (planIncome[planDesc] || 0) + monto;

                        const totals = totalsByPeriod.get(periodKey(fechaInscripcion, granularity));
                        if (totals) {
                            totals.income += monto;
                            totals.registrations += 1;
                        }
                    }
                });
            }
        });

        // Etiquetas del eje X: "05/11" (día o inicio de semana), "nov 2026", "T4 2026" o "2026".
        const labels = periods.map(p => p.label);
        const incomeData = periods.map(p => totalsByPeriod.get(p.key)!.income);
        const registrationsData = periods.map(p => totalsByPeriod.get(p.key)!.registrations);

        const sortedPlans = Object.entries(planCounts).sort(([,a],[,b]) => b - a).slice(0, 5);
        const planLabels = sortedPlans.map(([label]) => label);
        const planData = sortedPlans.map(([, count]) => count);

        // Detalle al tocar una barra o un punto: el período completo (aunque su etiqueta del eje
        // esté oculta por falta de espacio) y sus totales.
        const incomeDetails: DetallePunto[] = periods.map(p => {
            const totals = totalsByPeriod.get(p.key)!;
            return { titulo: p.detail, lineas: [`Ingresos: ${formatSoles(totals.income)}`, `Inscripciones: ${totals.registrations}`] };
        });
        const registrationsDetails: DetallePunto[] = periods.map(p => {
            const totals = totalsByPeriod.get(p.key)!;
            return { titulo: p.detail, lineas: [`Inscripciones: ${totals.registrations}`, `Ingresos: ${formatSoles(totals.income)}`] };
        });
        const totalPlanInscriptions = Object.values(planCounts).reduce((total, count) => total + count, 0);
        const planDetails: DetallePunto[] = sortedPlans.map(([label, count]) => ({
            titulo: label,
            lineas: [
                `Inscripciones: ${count} (${Math.round((count / totalPlanInscriptions) * 100)}% del período)`,
                `Ingresos: ${formatSoles(planIncome[label] || 0)}`,
            ],
        }));

        inactiveMembers.sort((a, b) => b.fechaVencimiento.getTime() - a.fechaVencimiento.getTime());

        return {
            totalIncome, newMembersCount, inactiveMembers,
            incomeTitle: `Ingresos ${granularityTitle(granularity, 'm')}`,
            registrationsTitle: `Inscripciones ${granularityTitle(granularity, 'f')}`,
            incomeChartData: { labels, datasets: [{ data: incomeData }] },
            registrationsChartData: { labels, datasets: [{ data: registrationsData }] },
            planPopularityData: { labels: planLabels, datasets: [{ data: planData }] },
            incomeDetails, registrationsDetails, planDetails,
        };
    }, [todos, startDate, endDate, inactiveDaysFilter]);

    // Al cambiar el rango de fechas se quita la selección de los gráficos (se vuelven a montar).
    const rangoKey = `${startDate.getTime()}-${endDate.getTime()}`;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <AppHeader title="Reportes" />
            <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 20 + insets.bottom }]}>

                <DateFilter
                    startDate={startDate} setStartDate={setStartDate}
                    endDate={endDate} setEndDate={setEndDate}
                    colors={colors}
                />

                <View style={styles.kpiContainer}>
                    <Kpi value={reportData.totalIncome} label="Ingresos en Período" isCurrency={true} colors={colors} />
                    <Kpi value={reportData.newMembersCount} label="Nuevos Miembros en Período" colors={colors} />
                </View>
                
                <ReportChart
                    key={`ingresos-${rangoKey}`}
                    title={reportData.incomeTitle}
                    data={reportData.incomeChartData}
                    details={reportData.incomeDetails}
                    chartConfig={chartConfig}
                    yAxisLabel="S/"
                    colors={colors}
                />
                <ReportChart
                    key={`inscripciones-${rangoKey}`}
                    title={reportData.registrationsTitle}
                    data={reportData.registrationsChartData}
                    details={reportData.registrationsDetails}
                    chartConfig={chartConfig}
                    yAxisLabel=""
                    isLineChart={true}
                    colors={colors}
                />
                
                <PlanPopularityChart
                    key={`planes-${rangoKey}`}
                    data={reportData.planPopularityData}
                    details={reportData.planDetails}
                    chartConfig={chartConfig}
                    colors={colors}
                />
                
                <InactiveMembersList
                    members={reportData.inactiveMembers}
                    filterDays={inactiveDaysFilter}
                    setFilterDays={setInactiveDaysFilter}
                    onContact={contactarPorWhatsApp}
                    colors={colors}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

// La función `getStyles` se mantiene al final, pero solo con los estilos necesarios para esta pantalla.
const getStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingBottom: 20 },
    kpiContainer: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20, paddingHorizontal: 10 },
});