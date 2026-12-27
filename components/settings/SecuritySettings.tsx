import React from 'react';
import { View } from 'react-native';
import SettingsSection from '../ui/SettingsSection';
import SettingItem from '../ui/SettingItem';
import type { ThemeColors } from '../../context/ThemeContext';

type SecuritySettingsProps = {
  colors: ThemeColors;
  handleLogout: () => void;
  /** Borra el usuario y la contraseña recordados en el login. */
  handleOlvidarCredenciales: () => void;
};

const SecuritySettings = ({ colors, handleLogout, handleOlvidarCredenciales }: SecuritySettingsProps) => {
  return (
    <SettingsSection title="SEGURIDAD" colors={colors}>
      <SettingItem
        icon="key-outline"
        text="Borrar usuario y contraseña guardados"
        onPress={handleOlvidarCredenciales}
        colors={colors}
        rightContent={<View/>}
      />
      <SettingItem 
        icon="log-out-outline" 
        text="Cerrar Sesión" 
        onPress={handleLogout} 
        colors={colors}
        rightContent={<View/>} // Para ocultar la flecha
      />
    </SettingsSection>
  );
};

export default SecuritySettings;
