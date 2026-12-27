import React, { useState } from 'react';
import { View, Text, Dimensions, StyleSheet } from 'react-native';
import { BarChart, LineChart } from 'react-native-chart-kit';
import { Circle } from 'react-native-svg';
import {
    getBarPercentage,
    getDotRadius,
    thinLabels,
    verticalXAxisLabelProps,
    verticalXAxisProps,
} from './xAxis';
import { zonasDeToque } from './chartTouch';
import { CapaDeToque, COLOR_BARRA, COLOR_SELECCION, type DetallePunto, DetalleSeleccion } from './ChartSelection';
import type { ThemeColors } from '../../context/ThemeContext';
import type { ChartConfig, ChartData } from 'react-native-chart-kit/dist/HelperTypes';

const screenWidth = Dimensions.get("window").width;
// Deja espacio bajo el eje para etiquetas verticales de hasta 8 caracteres ("nov 2026").
const CHART_HEIGHT = 280;

const getStyles = (colors: ThemeColors) => StyleSheet.create({
    chartContainer: {
        marginHorizontal: 10,
        marginTop: 10,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 10,
        textAlign: 'center',
        color: colors.text
    },
    // Contenedor del tamaño exacto del gráfico: las zonas táctiles se ubican sobre él.
    chart: {
        marginVertical: 8,
        alignSelf: 'center',
    },
    chartInner: {
        borderRadius: 16,
    },
    noDataText: {
        textAlign: 'center',
        color: colors.textSecondary,
        marginVertical: 20,
        fontStyle: 'italic'
    },
});

type ReportChartProps = {
    data: ChartData;
    chartConfig: ChartConfig;
    title: string;
    yAxisLabel: string;
    isLineChart?: boolean;
    /** Detalle de cada punto (mismo orden que los datos); al tocar una barra o punto se muestra. */
    details: DetallePunto[];
    colors: ThemeColors;
};

export const ReportChart = ({ data, chartConfig, title, yAxisLabel, isLineChart = false, details, colors }: ReportChartProps) => {
    const styles = getStyles(colors);
    // Barra o punto tocado; tocarlo de nuevo (o la X del detalle) lo deselecciona.
    const [seleccionado, setSeleccionado] = useState<number | null>(null);

    if (!data.datasets[0].data.some(d => d > 0)) {
        return (
             <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>{title}</Text>
                <Text style={styles.noDataText}>No hay datos para este gráfico en el período seleccionado.</Text>
            </View>
        );
    }

    const ChartComponent: React.ElementType = isLineChart ? LineChart : BarChart;
    const chartWidth = screenWidth - 20;
    const pointCount = data.labels.length;
    const seleccion = seleccionado !== null && seleccionado < pointCount ? seleccionado : null;
    const dotRadius = getDotRadius(pointCount, chartWidth);
    // Color normal de los puntos (el mismo que chart-kit usa si no se indica otro).
    const colorPunto = chartConfig.color ? chartConfig.color(0.9) : 'rgba(30, 136, 229, 0.9)';

    const chartData = {
        ...data,
        labels: thinLabels(data.labels, chartWidth),
        // Barras: cada una con su color, para resaltar la seleccionada.
        datasets: isLineChart
            ? data.datasets
            : [{ ...data.datasets[0], colors: data.datasets[0].data.map((_, i) => () => (i === seleccion ? COLOR_SELECCION : COLOR_BARRA)) }],
    };
    const config = {
        ...chartConfig,
        barPercentage: getBarPercentage(pointCount, chartWidth),
        propsForDots: { ...chartConfig.propsForDots, r: String(dotRadius) },
        propsForVerticalLabels: { ...chartConfig.propsForVerticalLabels, ...verticalXAxisLabelProps },
    };
    const selectionProps = isLineChart
        ? {
            // El punto seleccionado cambia de color y se marca con un anillo.
            getDotColor: (_: number, i: number) => (i === seleccion ? COLOR_SELECCION : colorPunto),
            renderDotContent: ({ x, y, index }: { x: number; y: number; index: number }) => (index === seleccion
                ? <Circle key={`seleccion-${index}`} cx={x} cy={y} r={dotRadius + 5} stroke={COLOR_SELECCION} strokeWidth={2} fill="none" />
                : null),
        }
        : { withCustomBarColorFromData: true, flatColor: true, showBarTops: false };

    const alternar = (indice: number) => setSeleccionado((actual) => (actual === indice ? null : indice));

    return (
        <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>{title}</Text>
            <View style={[styles.chart, { width: chartWidth, height: CHART_HEIGHT }]}>
                <ChartComponent
                    data={chartData}
                    width={chartWidth}
                    height={CHART_HEIGHT}
                    yAxisLabel={yAxisLabel}
                    chartConfig={config}
                    fromZero={true}
                    style={styles.chartInner}
                    bezier={isLineChart}
                    {...selectionProps}
                    {...verticalXAxisProps}
                />
                <CapaDeToque
                    zonas={zonasDeToque(pointCount, chartWidth, isLineChart ? 'linea' : 'barras')}
                    alto={CHART_HEIGHT}
                    etiquetas={details.map((detalle) => detalle.titulo)}
                    onTocar={alternar}
                />
            </View>
            <DetalleSeleccion
                detalle={seleccion !== null ? details[seleccion] ?? null : null}
                pista={isLineChart ? 'Toca un punto para ver el detalle.' : 'Toca una barra para ver el detalle.'}
                onCerrar={() => setSeleccionado(null)}
                colors={colors}
            />
        </View>
    );
};
