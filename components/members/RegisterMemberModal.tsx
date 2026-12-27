import React from 'react';
import { Modal, View, Text, TextInput, Button, StyleSheet, TouchableOpacity } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import type { Plan } from '../../utils/membresias';
import type { DateTimePickerEvent } from '@react-native-community/datetimepicker';

type RegisterMemberModalProps = {
    visible: boolean;
    onClose: () => void;
    colors: ThemeColors;
    nombre: string;
    setNombre: (valor: string) => void;
    edad: string;
    setEdad: (valor: string) => void;
    celular: string;
    setCelular: (valor: string) => void;
    fechaInscripcion: Date;
    onDateChange: (event: DateTimePickerEvent, fecha?: Date) => void;
    showDatePicker: boolean;
    setShowDatePicker: (visible: boolean) => void;
    planSeleccionadoId: string | null;
    setPlanSeleccionadoId: (id: string | null) => void;
    planes: Plan[];
    isSubmitting: boolean;
    onSave: () => void;
    onManagePlans: () => void;
};

const RegisterMemberModal = ({ 
    visible, 
    onClose, 
    colors,
    // ...otras props sin cambios...
    nombre, setNombre,
    edad, setEdad,
    celular, setCelular,
    fechaInscripcion,
    onDateChange,
    showDatePicker, setShowDatePicker,
    planSeleccionadoId, setPlanSeleccionadoId,
    planes,
    isSubmitting,
    onSave,
    onManagePlans // <-- NUEVA PROP para abrir el modal de gestión
}: RegisterMemberModalProps) => {
    const styles = getStyles(colors);

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    {/* ...Inputs de nombre, edad, celular y fecha sin cambios... */}
                    <Text style={styles.modalTitle}>Registrar Nuevo Miembro</Text>
                    <TextInput style={styles.input} placeholder="Nombre completo" placeholderTextColor={colors.textSecondary} value={nombre} onChangeText={setNombre} />
                    <TextInput style={styles.input} placeholder="Edad (opcional)" placeholderTextColor={colors.textSecondary} value={edad} onChangeText={setEdad} keyboardType="numeric" maxLength={3} />
                    <TextInput style={styles.input} placeholder="Celular: 9 dígitos (opcional)" placeholderTextColor={colors.textSecondary} value={celular} onChangeText={setCelular} keyboardType="phone-pad" maxLength={16} />
                    
                    <Text style={styles.pickerLabel}>Fecha de Inscripción:</Text>
                    <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.datePickerButton}>
                        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                        <Text style={styles.datePickerText}>{fechaInscripcion.toLocaleDateString('es-PE')}</Text>
                    </TouchableOpacity>

                    {showDatePicker && (
                        <DateTimePicker
                            value={fechaInscripcion}
                            mode="date"
                            display="default"
                            onChange={onDateChange}
                        />
                    )}

                    {/* --- CAMBIO: Añadimos el botón "Gestionar Planes" aquí --- */}
                    <View style={styles.pickerHeader}>
                        <Text style={styles.pickerLabel}>Selecciona un Plan:</Text>
                        <TouchableOpacity onPress={onManagePlans}>
                            <Text style={styles.manageButtonText}>Gestionar Planes</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.pickerContainer}>
                        <Picker selectedValue={planSeleccionadoId} onValueChange={(itemValue) => setPlanSeleccionadoId(itemValue)} enabled={planes.length > 0} style={{color: colors.text}} dropdownIconColor={colors.text}>
                            {planes.length > 0 ? (
                            planes.map((p) => <Picker.Item key={p.id} label={`${p.descripcion} - S/${(p.precio || 0).toFixed(2)}`} value={p.id} color={colors.text} />)
                            ) : (<Picker.Item label="Cree un plan para continuar..." value={null} color={colors.text}/>)}
                        </Picker>
                    </View>
                    <View style={styles.buttonContainer}>
                        <Button title="Cancelar" color="#ff4d4d" onPress={onClose} disabled={isSubmitting} />
                        <Button title={isSubmitting ? "Guardando..." : "Guardar"} onPress={onSave} disabled={isSubmitting} />
                    </View>
                </View>
            </View>
      </Modal>
    );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
    // ...estilos existentes...
    modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { width: '90%', backgroundColor: colors.card, borderRadius: 10, padding: 20, elevation: 10, maxHeight: '90%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: colors.text },
    input: { borderWidth: 1, borderColor: colors.border, padding: 10, borderRadius: 5, marginBottom: 15, fontSize: 16, color: colors.text },
    datePickerButton: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, padding: 10, borderRadius: 5, marginBottom: 15, },
    datePickerText: { fontSize: 16, color: colors.text, marginLeft: 10, },
    pickerContainer: { borderWidth: 1, borderColor: colors.border, borderRadius: 5, marginBottom: 20, justifyContent: 'center'},
    buttonContainer: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 },
    
    // --- NUEVOS ESTILOS ---
    pickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5
    },
    pickerLabel: { 
        fontSize: 16, 
        color: colors.textSecondary,
    },
    manageButtonText: {
        color: colors.primary,
        fontWeight: 'bold',
        fontSize: 14,
    }
});

export default RegisterMemberModal;
