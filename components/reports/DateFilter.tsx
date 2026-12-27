import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { isSameDay, monthsAgo, startOfDay } from './periods';
import type { ThemeColors } from '../../context/ThemeContext';
import type { DateTimePickerEvent } from '@react-native-community/datetimepicker';

// Atajos de período: cada uno devuelve [desde, hasta] a partir de hoy.
const PRESETS = [
    { key: '7d', label: '7 días', getRange: (today: Date) => [new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6), today] },
    { key: 'month', label: 'Este mes', getRange: (today: Date) => [new Date(today.getFullYear(), today.getMonth(), 1), today] },
    { key: '3m', label: '3 meses', getRange: (today: Date) => [monthsAgo(today, 3), today] },
    { key: 'year', label: 'Este año', getRange: (today: Date) => [new Date(today.getFullYear(), 0, 1), today] },
];

const getStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        marginVertical: 15,
        paddingHorizontal: 10,
    },
    presetsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
        paddingHorizontal: 5,
    },
    presetChip: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 7,
        marginHorizontal: 3,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
    },
    presetChipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    presetText: {
        fontSize: 13,
        color: colors.text,
    },
    presetTextActive: {
        color: 'white',
        fontWeight: 'bold',
    },
    filtersContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    datePickerButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 8,
        marginHorizontal: 5,
        backgroundColor: colors.card,
        padding: 10
    },
    datePickerText: {
        fontSize: 14,
        color: colors.text,
        marginLeft: 8
    },
});

type DateFilterProps = {
    startDate: Date;
    setStartDate: (fecha: Date) => void;
    endDate: Date;
    setEndDate: (fecha: Date) => void;
    colors: ThemeColors;
};

export const DateFilter = ({ startDate, setStartDate, endDate, setEndDate, colors }: DateFilterProps) => {
    const styles = getStyles(colors);
    const [showPicker, setShowPicker] = useState(false);
    const [pickerType, setPickerType] = useState<'start' | 'end'>('start');

    const today = new Date();
    const activePreset = PRESETS.find(({ getRange }) => {
        const [from, to] = getRange(today);
        return isSameDay(from, startDate) && isSameDay(to, endDate);
    })?.key;

    const applyPreset = (getRange: (today: Date) => Date[]) => {
        const [from, to] = getRange(new Date());
        setStartDate(from);
        setEndDate(to);
    };

    const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        setShowPicker(Platform.OS === 'ios');
        const currentDate = selectedDate || (pickerType === 'start' ? startDate : endDate);
        // Se evita un rango invertido: si "Desde" queda después de "Hasta" (o al revés), se igualan.
        if (pickerType === 'start') {
            setStartDate(currentDate);
            if (startOfDay(currentDate) > startOfDay(endDate)) setEndDate(currentDate);
        } else {
            setEndDate(currentDate);
            if (startOfDay(currentDate) < startOfDay(startDate)) setStartDate(currentDate);
        }
    };

    const showDatePicker = (type: 'start' | 'end') => {
        setPickerType(type);
        setShowPicker(true);
    };

    return (
        <View style={styles.container}>
            <View style={styles.presetsContainer}>
                {PRESETS.map(({ key, label, getRange }) => {
                    const isActive = key === activePreset;
                    return (
                        <TouchableOpacity
                            key={key}
                            onPress={() => applyPreset(getRange)}
                            style={[styles.presetChip, isActive && styles.presetChipActive]}
                        >
                            <Text style={[styles.presetText, isActive && styles.presetTextActive]}>{label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
            <View style={styles.filtersContainer}>
                <TouchableOpacity onPress={() => showDatePicker('start')} style={styles.datePickerButton}>
                    <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                    <Text style={styles.datePickerText}>Desde: {startDate.toLocaleDateString('es-PE')}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => showDatePicker('end')} style={styles.datePickerButton}>
                    <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                    <Text style={styles.datePickerText}>Hasta: {endDate.toLocaleDateString('es-PE')}</Text>
                </TouchableOpacity>
            </View>
            {showPicker && (
                <DateTimePicker
                    value={pickerType === 'start' ? startDate : endDate}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                />
            )}
        </View>
    );
};
