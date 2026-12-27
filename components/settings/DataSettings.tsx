import React from 'react';
import SettingsSection from '../ui/SettingsSection';
import SettingItem from '../ui/SettingItem';
import type { ThemeColors } from '../../context/ThemeContext';

type DataSettingsProps = {
  colors: ThemeColors;
  handleExport: (tipo: 'members' | 'payments') => void;
  isExporting: boolean;
};

const DataSettings = ({ colors, handleExport, isExporting }: DataSettingsProps) => {
  return (
    <SettingsSection title="DATOS" colors={colors}>
      <SettingItem 
        icon="people-outline" 
        text="Exportar lista de miembros" 
        onPress={() => handleExport('members')} 
        colors={colors}
        isExporting={isExporting} 
      />
      <SettingItem 
        icon="server-outline" 
        text="Exportar historial de pagos" 
        onPress={() => handleExport('payments')} 
        colors={colors} 
        isExporting={isExporting}
      />
    </SettingsSection>
  );
};

export default DataSettings;
