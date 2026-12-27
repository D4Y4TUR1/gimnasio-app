import React from 'react';
import { Modal, View, Text, Button, StyleSheet } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import type { ThemeColors } from '../../context/ThemeContext';
import type { Plan } from '../../utils/membresias';
import type { Miembro } from '../../utils/miembros';

// Este modal recibe el miembro a renovar y toda la lógica necesaria como props.
type RenewMembershipModalProps = {
    visible: boolean;
    onClose: () => void;
    colors: ThemeColors;
    miembroParaRenovar: Miembro | null;
    planes: Plan[];
    planSeleccionadoId: string | null;
    setPlanSeleccionadoId: (id: string | null) => void;
    isSubmitting: boolean;
    onConfirm: () => void;
};

const RenewMembershipModal = ({
    visible,
    onClose,
    colors,
    miembroParaRenovar,
    planes,
    planSeleccionadoId,
    setPlanSeleccionadoId,
    isSubmitting,
    onConfirm
}: RenewMembershipModalProps) => {
    const styles = getStyles(colors);

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    {miembroParaRenovar && (
                        <>
                            <Text style={styles.modalTitle}>Renovar Membresía</Text>
                            <Text style={styles.modalSubtitle}>Cliente: {miembroParaRenovar.nombre}</Text>
                            <Text style={styles.modalText}>
                                Vencimiento actual: {miembroParaRenovar.fechaVencimiento.toLocaleDateString('es-PE')}
                            </Text>
                            <Text style={styles.pickerLabel}>Selecciona el nuevo plan:</Text>
                            <View style={styles.pickerContainer}>
                                <Picker 
                                    selectedValue={planSeleccionadoId} 
                                    onValueChange={(itemValue) => setPlanSeleccionadoId(itemValue)} 
                                    enabled={planes.length > 0} 
                                    style={{color: colors.text}} 
                                    dropdownIconColor={colors.text}
                                >
                                    {planes.length > 0 ? (
                                        planes.map((p) => <Picker.Item key={p.id} label={`${p.descripcion} - S/${(p.precio || 0).toFixed(2)}`} value={p.id} color={colors.text} />)
                                    ) : (<Picker.Item label="Cargando planes..." value={null} color={colors.text} />)}
                                </Picker>
                            </View>
                            <View style={styles.buttonContainer}>
                                <Button title="Cancelar" color="#ff4d4d" onPress={onClose} disabled={isSubmitting} />
                                <Button title={isSubmitting ? "Confirmando..." : "Confirmar Renovación"} onPress={onConfirm} disabled={isSubmitting} />
                            </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
};

// Estilos específicos para este modal
const getStyles = (colors: ThemeColors) => StyleSheet.create({
    modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { width: '90%', backgroundColor: colors.card, borderRadius: 10, padding: 20, elevation: 10 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center', color: colors.text },
    modalSubtitle: { fontSize: 16, textAlign: 'center', color: colors.textSecondary, marginBottom: 15 },
    modalText: { fontSize: 14, textAlign: 'center', marginBottom: 20, color: colors.text },
    pickerLabel: { fontSize: 16, color: colors.textSecondary, marginBottom: 5 },
    pickerContainer: { borderWidth: 1, borderColor: colors.border, borderRadius: 5, marginBottom: 20, justifyContent: 'center' },
    buttonContainer: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 },
});

export default RenewMembershipModal;