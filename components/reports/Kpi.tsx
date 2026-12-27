import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../context/ThemeContext';

// La función getStyles debe definirse localmente o importarse si es compartida
const getStyles = (colors: ThemeColors) => StyleSheet.create({
    kpiBox: {
        alignItems: 'center',
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 10,
        flex: 1,
        marginHorizontal: 5,
        elevation: 3,
        borderWidth: 1,
        borderColor: colors.border
    },
    kpiValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1e88e5'
    },
    kpiLabel: {
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 5,
        textAlign: 'center'
    },
});

type KpiProps = {
  value: number;
  label: string;
  isCurrency?: boolean;
  colors: ThemeColors;
};

export const Kpi = ({ value, label, isCurrency = false, colors }: KpiProps) => {
    const styles = getStyles(colors);
    return (
        <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{isCurrency ? `S/ ${value.toFixed(2)}` : value}</Text>
            <Text style={styles.kpiLabel}>{label}</Text>
        </View>
    );
};