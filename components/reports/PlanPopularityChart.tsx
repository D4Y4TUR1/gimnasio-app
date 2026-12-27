import React, { useState } from 'react';
import { View, Text, Dimensions, StyleSheet } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import {
    getBarPercentage,
    getMaxLabelChars,
    truncateLabel,
    verticalXAxisLabelProps,
    verticalXAxisProps,
} from './xAxis';
import { zonasDeToque } from './chartTouch';
import { CapaDeToque, COLOR_BARRA, COLOR_SELECCION, type DetallePunto, DetalleSeleccion } from './ChartSelection';
import type { ThemeColors } from '../../context/ThemeContext';
import type { ChartConfig, ChartData } from 'react-native-chart-kit/dist/HelperTypes';

const screenWidth = Dimensions.get("window").width;
// Más alto que los otros gráficos: los nombres de los planes son más largos que las fechas.
const CHART_HEIGHT = 360;
// Ancho interior de la tarjeta: márgenes (10 + 10), padding (15 + 15) y borde (1 + 1).
const CHART_WIDTH = screenWidth - 52;

const getStyles = (colors: ThemeColors) => StyleSheet.create({
    reportSectionContainer: {
        marginHorizontal: 10,
        marginTop: 20,
        backgroundColor: colors.card,
        borderRadius: 10,
        padding: 15,
        elevation: 3,
        borderWidth: 1,
        borderColor: colors.border
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        textAlign: 'center',
        color: colors.text
    },
    noDataText: {
        textAlign: 'center',
        color: colors.textSecondary,
        marginVertical: 20,
        fontStyle: 'italic'
    },
    // Contenedor del tamaño exacto del gráfico: las zonas táctiles se ubican sobre él.
    chart: {
        marginVertical: 8,
        alignSelf: 'center',
        width: CHART_WIDTH,
        height: CHART_HEIGHT,
    },
    chartInner: {
        borderRadius: 16,
    },
    legend: {
        marginTop: 4,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    legendItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 3,
    },
    legendName: {
        flex: 1,
        color: colors.text,
        fontSize: 13,
        marginRight: 10,
    },
    legendCount: {
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: 'bold',
    },
});

type PlanPopularityChartProps = {
    data: ChartData;
    chartConfig: ChartConfig;
    /** Detalle de cada plan (mismo orden que los datos); al tocar una barra se muestra. */
    details: DetallePunto[];
    colors: ThemeColors;
};

export const PlanPopularityChart = ({ data, chartConfig, details, colors }: PlanPopularityChartProps) => {
    const styles = getStyles(colors);
    // Barra tocada; tocarla de nuevo (o la X del detalle) la deselecciona.
    const [seleccionado, setSeleccionado] = useState<number | null>(null);

    if (!data.labels || data.labels.length === 0) {
        return (
            <View style={styles.reportSectionContainer}>
                <Text style={styles.chartTitle}>Planes Más Populares</Text>
                <Text style={styles.noDataText}>No hay datos de planes para este período.</Text>
            </View>
        );
    }

    const maxChars = getMaxLabelChars(CHART_HEIGHT);
    const shortLabels = data.labels.map((label: string) => truncateLabel(label, maxChars));
    const someLabelTruncated = shortLabels.some((label: string, i: number) => label !== data.labels[i]);
    const seleccion = seleccionado !== null && seleccionado < data.labels.length ? seleccionado : null;

    const config = {
        ...chartConfig,
        barPercentage: getBarPercentage(data.labels.length, CHART_WIDTH),
        propsForVerticalLabels: { ...chartConfig.propsForVerticalLabels, ...verticalXAxisLabelProps },
    };
    // Cada barra con su color, para resaltar la seleccionada.
    const chartData = {
        labels: shortLabels,
        datasets: [{
            ...data.datasets[0],
            colors: data.datasets[0].data.map((_, i) => () => (i === seleccion ? COLOR_SELECCION : COLOR_BARRA)),
        }],
    };

    return (
        <View style={styles.reportSectionContainer}>
            <Text style={styles.chartTitle}>Planes Más Populares</Text>
            <View style={styles.chart}>
                <BarChart
                    data={chartData}
                    width={CHART_WIDTH}
                    height={CHART_HEIGHT}
                    yAxisLabel=""
                    yAxisSuffix=""
                    chartConfig={config}
                    fromZero={true}
                    style={styles.chartInner}
                    showValuesOnTopOfBars={true}
                    withCustomBarColorFromData={true}
                    flatColor={true}
                    showBarTops={false}
                    {...verticalXAxisProps}
                />
                <CapaDeToque
                    zonas={zonasDeToque(data.labels.length, CHART_WIDTH, 'barras')}
                    alto={CHART_HEIGHT}
                    etiquetas={details.map((detalle) => detalle.titulo)}
                    onTocar={(indice) => setSeleccionado((actual) => (actual === indice ? null : indice))}
                />
            </View>
            <DetalleSeleccion
                detalle={seleccion !== null ? details[seleccion] ?? null : null}
                pista="Toca una barra para ver el detalle del plan."
                onCerrar={() => setSeleccionado(null)}
                colors={colors}
            />
            {/* Si algún nombre no entra completo en el eje, se lista completo debajo. */}
            {someLabelTruncated && (
                <View style={styles.legend}>
                    {data.labels.map((label: string, index: number) => (
                        <View key={index} style={styles.legendItem}>
                            <Text style={styles.legendName}>{label}</Text>
                            <Text style={styles.legendCount}>{data.datasets[0].data[index]}</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
};
