// Abre WhatsApp con el mensaje de vencimiento ya escrito (lo usan Miembros y Reportes).
import { Alert, Linking } from 'react-native';
import { mensajeVencimiento, urlWhatsApp } from '../utils/whatsapp';

type MiembroContactable = { nombre: string; celular?: string; fechaVencimiento: Date };

export const contactarPorWhatsApp = async (miembro: MiembroContactable) => {
  const celular = String(miembro.celular ?? '').trim();
  if (!celular) {
    Alert.alert('Sin número', 'Este miembro no tiene un número de celular registrado.');
    return;
  }
  const url = urlWhatsApp(celular, mensajeVencimiento(miembro.nombre, miembro.fechaVencimiento));
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Error', 'No se pudo abrir WhatsApp. Asegúrate de que esté instalado.');
    }
  } catch {
    Alert.alert('Error', 'Ocurrió un error al intentar abrir WhatsApp.');
  }
};
