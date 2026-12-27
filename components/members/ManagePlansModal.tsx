import React from 'react';
import { Modal, View, Text, TextInput, Button, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import type { Plan } from '../../utils/membresias';

// El modal recibe el estado y los manejadores para la gestión de planes.
type ManagePlansModalProps = {
    visible: boolean;
    onClose: () => void;
    colors: ThemeColors;
    planes: Plan[];
    onDeletePlan: (planId: string) => void;
    newPlanDescripcion: string;
    setNewPlanDescripcion: (valor: string) => void;
    newPlanPrecio: string;
    setNewPlanPrecio: (valor: string) => void;
    newPlanDuracion: string;
    setNewPlanDuracion: (valor: string) => void;
    newPlanTipo: 'meses' | 'dias';
    setNewPlanTipo: (tipo: 'meses' | 'dias') => void;
    isSubmitting: boolean;
    onSavePlan: () => void;
};

const ManagePlansModal = ({
    visible,
    onClose,
    colors,
    planes,
    onDeletePlan,
    newPlanDescripcion, setNewPlanDescripcion,
    newPlanPrecio, setNewPlanPrecio,
    newPlanDuracion, setNewPlanDuracion,
    newPlanTipo, setNewPlanTipo,
    isSubmitting,
    onSavePlan
}: ManagePlansModalProps) => {
    const styles = getStyles(colors);

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Gestionar Planes</Text>
                    
                    <Text style={styles.subHeaderTitle}>Planes Actuales</Text>
                    <View style={styles.planListContainer}>
                        <FlatList 
                            data={planes} 
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => (
                                <View style={styles.planItem}>
                                    <Text style={styles.planText}>{item.descripcion} - S/{(item.precio || 0).toFixed(2)}</Text>
                                    <TouchableOpacity onPress={() => onDeletePlan(item.id)}>
                                        <Ionicons name="trash-outline" size={22} color="#e53935" />
                                    </TouchableOpacity>
                                </View>
                            )}
                            ListEmptyComponent={<Text style={{color: colors.textSecondary}}>No hay planes creados.</Text>}
                        />
                    </View>

                    <Text style={styles.subHeaderTitle}>Crear Nuevo Plan</Text>
                    <TextInput style={styles.input} placeholder="Descripción" placeholderTextColor={colors.textSecondary} value={newPlanDescripcion} onChangeText={setNewPlanDescripcion} />
                    <TextInput style={styles.input} placeholder="Precio" placeholderTextColor={colors.textSecondary} value={newPlanPrecio} onChangeText={setNewPlanPrecio} keyboardType="numeric" />
                    <View style={styles.durationContainer}>
                        <TextInput style={styles.durationInput} placeholder="Duración" placeholderTextColor={colors.textSecondary} value={newPlanDuracion} onChangeText={setNewPlanDuracion} keyboardType="numeric" />
                        <Picker selectedValue={newPlanTipo} style={styles.durationPicker} onValueChange={(itemValue) => setNewPlanTipo(itemValue)} dropdownIconColor={colors.text}>
                            <Picker.Item label="Meses" value="meses" color={colors.text} />
                            <Picker.Item label="Días" value="dias" color={colors.text} />
                        </Picker>
                    </View>

                    <Button title={isSubmitting ? "Guardando..." : "Guardar Plan Nuevo"} onPress={onSavePlan} disabled={isSubmitting}/>
                    <View style={{marginTop: 15}}>
                        <Button title="Cerrar" color="#888" onPress={onClose} disabled={isSubmitting} />
                    </View>
                </View>
            </View>
        </Modal>
    );
};

// Estilos específicos para este modal
const getStyles = (colors: ThemeColors) => StyleSheet.create({
    modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { width: '90%', backgroundColor: colors.card, borderRadius: 10, padding: 20, elevation: 10, maxHeight: '90%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center', color: colors.text },
    input: { borderWidth: 1, borderColor: colors.border, padding: 10, borderRadius: 5, marginBottom: 20, fontSize: 16, color: colors.text },
    durationContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    durationInput: { flex: 1, borderWidth: 1, borderColor: colors.border, padding: 10, borderRadius: 5, fontSize: 16, color: colors.text },
    durationPicker: { flex: 1, color: colors.text },
    subHeaderTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 10, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 20, color: colors.text },
    planListContainer: { maxHeight: 150, marginBottom: 10 },
    planItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    planText: { fontSize: 16, color: colors.text },
});

export default ManagePlansModal;