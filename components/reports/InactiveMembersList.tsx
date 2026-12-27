import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import type { Miembro } from '../../utils/miembros';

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
    filterGroup: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 15
    },
    filterButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border
    },
    filterButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary
    },
    filterButtonText: {
        color: colors.text
    },
    filterButtonTextActive: {
        color: 'white',
        fontWeight: 'bold'
    },
    inactiveItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: colors.border
    },
    inactiveName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text
    },
    inactiveDate: {
        fontSize: 12,
        color: colors.textSecondary
    },
    noDataText: {
        textAlign: 'center',
        color: colors.textSecondary,
        marginVertical: 20,
        fontStyle: 'italic'
    },
});

type FilterButtonProps = {
    days: number;
    label: string;
    activeDays: number;
    onPress: (dias: number) => void;
    styles: ReturnType<typeof getStyles>;
};

const FilterButton = ({ days, label, activeDays, onPress, styles }: FilterButtonProps) => (
    <TouchableOpacity
        style={[styles.filterButton, activeDays === days && styles.filterButtonActive]}
        onPress={() => onPress(days)}
    >
        <Text style={[styles.filterButtonText, activeDays === days && styles.filterButtonTextActive]}>{label}</Text>
    </TouchableOpacity>
);

type InactiveMembersListProps = {
  members: Miembro[];
  filterDays: number;
  setFilterDays: (dias: number) => void;
  onContact: (miembro: Miembro) => void;
  colors: ThemeColors;
};

export const InactiveMembersList = ({ members, filterDays, setFilterDays, onContact, colors }: InactiveMembersListProps) => {
    const styles = getStyles(colors);

    return (
        <View style={styles.reportSectionContainer}>
            <Text style={styles.chartTitle}>Miembros Inactivos</Text>
            <View style={styles.filterGroup}>
                <FilterButton days={30} label="Últimos 30 días" activeDays={filterDays} onPress={setFilterDays} styles={styles} />
                <FilterButton days={90} label="Últimos 90 días" activeDays={filterDays} onPress={setFilterDays} styles={styles} />
                <FilterButton days={Infinity} label="Todos" activeDays={filterDays} onPress={setFilterDays} styles={styles} />
            </View>
            {members.length === 0 ? (
                <Text style={styles.noDataText}>No hay miembros inactivos en este rango.</Text>
            ) : (
                members.map(miembro => (
                    <View key={miembro.id} style={styles.inactiveItem}>
                        <View>
                            <Text style={styles.inactiveName}>{miembro.nombre}</Text>
                            <Text style={styles.inactiveDate}>Venció: {miembro.fechaVencimiento.toLocaleDateString('es-PE')}</Text>
                        </View>
                        {/* Ternario: con `&&`, un celular vacío ("") quedaba como texto suelto y React Native fallaba */}
                        {miembro.celular ? (
                            <TouchableOpacity onPress={() => onContact(miembro)}>
                                <FontAwesome name="whatsapp" size={30} color="#25D366" />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                ))
            )}
        </View>
    );
};