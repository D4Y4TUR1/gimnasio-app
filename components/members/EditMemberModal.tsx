import React from 'react';
import { Modal, View, Text, TextInput, Button, StyleSheet, TouchableOpacity, Platform, ScrollView } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import type { Plan } from '../../utils/membresias';
import type { DateTimePickerEvent } from '@react-native-community/datetimepicker';

type EditMemberModalProps = {
    visible: boolean;
    onClose: () => void;
    colors: ThemeColors;
    isSubmitting: boolean;
    onSave: () => void;
    nombre: string;
    setNombre: (valor: string) => void;
    edad: string;
    setEdad: (valor: string) => void;
    celular: string;
    setCelular: (valor: string) => void;
    lastInscriptionDate: Date;
    setLastInscriptionDate: (fecha: Date) => void;
    showDatePicker: boolean;
    setShowDatePicker: (visible: boolean) => void;
    lastPlanId: string | null;
    setLastPlanId: (id: string | null) => void;
    planes: Plan[];
    newCalculatedExpiryDate: string;
};

const EditMemberModal = ({
    visible,
    onClose,
    colors,
    isSubmitting,
    onSave,
    // Props para datos básicos
    nombre, setNombre,
    edad, setEdad,
    celular, setCelular,
    // Props para la última inscripción
    lastInscriptionDate,
    setLastInscriptionDate,
    showDatePicker,
    setShowDatePicker,
    lastPlanId,
    setLastPlanId,
    planes,
    // Prop para mostrar la nueva fecha de vencimiento
    newCalculatedExpiryDate,
}: EditMemberModalProps) => {
    const styles = getStyles(colors);

    const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        setShowDatePicker(Platform.OS === 'ios');
        if (selectedDate) {
            setLastInscriptionDate(selectedDate);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <ScrollView>
                        <Text style={styles.modalTitle}>Editar Miembro</Text>
                        
                        <Text style={styles.sectionTitle}>Datos Personales</Text>
                        <TextInput style={styles.input} placeholder="Nombre completo" value={nombre} onChangeText={setNombre} />
                        <TextInput style={styles.input} placeholder="Edad (opcional)" value={edad} onChangeText={setEdad} keyboardType="numeric" maxLength={3} />
                        <TextInput style={styles.input} placeholder="Celular: 9 dígitos (opcional)" value={celular} onChangeText={setCelular} keyboardType="phone-pad" maxLength={16} />

                        <Text style={styles.sectionTitle}>Corregir Última Inscripción</Text>
                        <Text style={styles.pickerLabel}>Fecha de la última inscripción:</Text>
                        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.datePickerButton}>
                            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                            <Text style={styles.datePickerText}>{lastInscriptionDate.toLocaleDateString('es-PE')}</Text>
                        </TouchableOpacity>

                        {showDatePicker && (
                            <DateTimePicker value={lastInscriptionDate} mode="date" display="default" onChange={onDateChange} />
                        )}

                        <Text style={styles.pickerLabel}>Plan de la última inscripción:</Text>
                        <View style={styles.pickerContainer}>
                            <Picker selectedValue={lastPlanId} onValueChange={(itemValue) => setLastPlanId(itemValue)} style={{color: colors.text}} dropdownIconColor={colors.text}>
                                {lastPlanId === null && <Picker.Item label="Elige el plan…" value={null} />}
                                {planes.map((p) => <Picker.Item key={p.id} label={`${p.descripcion} - S/${(p.precio || 0).toFixed(2)}`} value={p.id} />)}
                            </Picker>
                        </View>

                        <View style={styles.expiryInfo}>
                            <Text style={styles.expiryLabel}>Nueva Fecha de Vencimiento Calculada:</Text>
                            <Text style={styles.expiryDate}>{newCalculatedExpiryDate}</Text>
                        </View>
                        
                        <View style={styles.buttonContainer}>
                            <Button title="Cancelar" color="#ff4d4d" onPress={onClose} disabled={isSubmitting} />
                            <Button title={isSubmitting ? "Guardando..." : "Guardar Cambios"} onPress={onSave} disabled={isSubmitting} />
                        </View>
                    </ScrollView>
                </View>
            </View>
      </Modal>
    );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
    modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { width: '90%', maxHeight: '90%', backgroundColor: colors.card, borderRadius: 10, padding: 20, elevation: 10 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center', color: colors.text },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: colors.primary, marginTop: 10, marginBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 5 },
    input: { borderWidth: 1, borderColor: colors.border, padding: 10, borderRadius: 5, marginBottom: 15, fontSize: 16, color: colors.text },
    pickerLabel: { fontSize: 14, color: colors.textSecondary, marginBottom: 5 },
    datePickerButton: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, padding: 10, borderRadius: 5, marginBottom: 15 },
    datePickerText: { fontSize: 16, color: colors.text, marginLeft: 10 },
    pickerContainer: { borderWidth: 1, borderColor: colors.border, borderRadius: 5, marginBottom: 15 },
    expiryInfo: { alignItems: 'center', padding: 10, backgroundColor: colors.background, borderRadius: 6, marginVertical: 10 },
    expiryLabel: { fontSize: 14, color: colors.textSecondary },
    expiryDate: { fontSize: 18, fontWeight: 'bold', color: colors.primary, marginTop: 4 },
    buttonContainer: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 20 },
});

export default EditMemberModal;
