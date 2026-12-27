import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../context/ThemeContext';
import { inscripcionesRecientesPrimero, type Miembro } from '../../utils/miembros';

type MemberCardProps = {
  item: Miembro;
  colors: ThemeColors;
  onRenew: (miembro: Miembro) => void;
  onArchive: (miembro: Miembro) => void;
  onRestore: (miembro: Miembro) => void;
  /** Borra para siempre (solo se ofrece a los archivados). */
  onDelete: (miembro: Miembro) => void;
  /** Abre WhatsApp con el mensaje de vencimiento del miembro ya escrito. */
  onWhatsapp: (miembro: Miembro) => void;
  onEdit: (miembro: Miembro) => void;
};

const getCardStatusStyles = (fechaVencimiento: Date, archivado: boolean) => {
  if (archivado) return { statusText: 'Archivado', badgeColor: '#757575', textColor: '#757575' };
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fechaVencimientoCopia = new Date(fechaVencimiento);
  fechaVencimientoCopia.setHours(0, 0, 0, 0);

  if (fechaVencimientoCopia < hoy) return { statusText: 'Vencido', badgeColor: '#e53935', textColor: '#e53935' };
  if (fechaVencimientoCopia.getTime() === hoy.getTime()) return { statusText: 'Vence Hoy', badgeColor: '#ffab00', textColor: '#ffab00' };
  return { statusText: 'Activo', badgeColor: '#2e7d32', textColor: '#2e7d32' };
};

const MemberCard = ({ item, colors, onRenew, onArchive, onRestore, onDelete, onWhatsapp, onEdit }: MemberCardProps) => {
  const styles = getStyles(colors);
  const statusStyles = getCardStatusStyles(item.fechaVencimiento, item.archivado);
  const [historialAbierto, setHistorialAbierto] = useState(false);

  // De la más reciente a la más antigua por fecha; cerrado solo se ve el último pago.
  const inscripciones = inscripcionesRecientesPrimero(item.inscripciones);
  const visibles = historialAbierto ? inscripciones : inscripciones.slice(0, 1);
  const anteriores = inscripciones.length - 1;

  return (
    <View style={styles.card}>
      {/* --- Contenedor de Acciones Absoluto: los activos se archivan o editan; los archivados
          se restauran (abajo) o se borran para siempre --- */}
      {item.archivado ? (
        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.actionButton} onPress={() => onDelete(item)} accessibilityLabel="Borrar miembro para siempre">
            <Ionicons name="trash" size={18} color="#e53935" />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.actionButton} onPress={() => onArchive(item)} accessibilityLabel="Archivar miembro">
            <Ionicons name="archive-outline" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={() => onEdit(item)} accessibilityLabel="Editar miembro">
            <Ionicons name="pencil" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
      )}

      {/* --- Contenido Principal de la Tarjeta --- */}
      <View style={[styles.statusBadge, { backgroundColor: statusStyles.badgeColor }]}>
        <Text style={styles.statusBadgeText}>{statusStyles.statusText}</Text>
      </View>
      
      <Text style={styles.cardTitle}>{item.nombre}</Text>

      {item.celular ? (
        <TouchableOpacity style={styles.whatsappContainer} onPress={() => onWhatsapp(item)}>
          <FontAwesome name="whatsapp" size={16} color="#25D366" />
          <Text style={styles.whatsappText}>{item.celular}</Text>
        </TouchableOpacity>
      ) : null}
      
      <View style={styles.vencimientoContainer}>
        <Ionicons name="calendar-outline" size={16} color={statusStyles.textColor} />
        <Text style={[styles.vencimientoText, { color: statusStyles.textColor }]}>
          Vence: {item.fechaVencimiento.toLocaleDateString('es-PE')}
        </Text>
      </View>

      <View style={styles.historyContainer}>
        <Text style={styles.historyTitle}>
          Historial de Planes{inscripciones.length > 1 ? ` (${inscripciones.length})` : ''}:
        </Text>
        {visibles.length === 0 ? (
          <Text style={styles.historyItemText}>Sin pagos registrados.</Text>
        ) : (
          visibles.map((insc, index) => (
            <View
              key={index}
              style={[styles.historyItemContainer, index === visibles.length - 1 && styles.historyItemLast]}
            >
              <Text style={styles.historyPlanDescription}>{insc.planDescripcion}</Text>
              <View style={styles.historyDetailsRow}>
                <View style={styles.historyDetailGroup}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.historyItemText}>
                    {insc.fecha.toLocaleDateString('es-PE')}
                  </Text>
                </View>
                <View style={styles.historyDetailGroup}>
                  <FontAwesome name="money" size={14} color={colors.textSecondary} />
                  <Text style={styles.historyItemText}>
                    S/ {(insc.monto || 0).toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
        {anteriores > 0 && (
          <TouchableOpacity
            style={styles.historyToggle}
            onPress={() => setHistorialAbierto((abierto) => !abierto)}
            accessibilityRole="button"
            accessibilityState={{ expanded: historialAbierto }}
          >
            <Text style={styles.historyToggleText}>
              {historialAbierto
                ? 'Ocultar anteriores'
                : `Ver ${anteriores} ${anteriores === 1 ? 'plan anterior' : 'planes anteriores'}`}
            </Text>
            <Ionicons name={historialAbierto ? 'chevron-up' : 'chevron-down'} size={16} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>
      
      {/* --- Footer vuelve a su posición original --- */}
      <View style={styles.cardFooter}>
        <View>
            <Text style={styles.priceLabel}>Último Pago: S/ {(item.montoUltimoPago || 0).toFixed(2)}</Text>
            <Text style={styles.priceLabelTotal}>Pago Total: S/ {(item.montoTotal || 0).toFixed(2)}</Text>
        </View>
        {item.archivado ? (
          <TouchableOpacity style={[styles.renewButton, styles.restoreButton]} onPress={() => onRestore(item)}>
            <Text style={styles.renewButtonText}>Restaurar</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.renewButton} onPress={() => onRenew(item)}>
            <Text style={styles.renewButtonText}>Renovar</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const getStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { 
        backgroundColor: colors.card, 
        borderRadius: 12, 
        padding: 15, 
        marginVertical: 8, 
        marginHorizontal: 16, 
        elevation: 4, 
        shadowColor: "#000", 
        shadowOffset: { width: 0, height: 2 }, 
        shadowOpacity: 0.23, 
        shadowRadius: 2.62, 
        borderWidth: 1,
        borderColor: 'transparent',
    },
    cardActions: {
        position: 'absolute',
        top: 10,
        left: 10,
        flexDirection: 'row',
        zIndex: 10,
    },
    actionButton: {
        backgroundColor: colors.background,
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statusBadge: { position: 'absolute', top: 10, right: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, elevation: 5 },
    statusBadgeText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
    cardTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 8, color: colors.text, textAlign: 'center', marginTop: 20 },
    vencimientoContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4, paddingVertical: 8, borderRadius: 6 },
    vencimientoText: { fontSize: 14, fontWeight: 'bold', marginLeft: 8 },
    whatsappContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingVertical: 5, paddingHorizontal: 10, backgroundColor: colors.background, borderRadius: 20, alignSelf: 'center' },
    whatsappText: { fontSize: 14, fontWeight: '500', marginLeft: 8, color: colors.text },
    historyContainer: { marginVertical: 8, padding: 10, backgroundColor: colors.background, borderRadius: 6, },
    historyTitle: { fontWeight: 'bold', marginBottom: 10, color: colors.text },
    historyItemContainer: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border, },
    historyItemLast: { borderBottomWidth: 0 },
    historyPlanDescription: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginBottom: 6, },
    historyDetailsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', },
    historyDetailGroup: { flexDirection: 'row', alignItems: 'center', },
    historyItemText: { color: colors.textSecondary, fontSize: 13, marginLeft: 5, },
    historyToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
    historyToggleText: { color: colors.primary, fontSize: 13, fontWeight: 'bold', marginRight: 4 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: colors.border },
    priceLabel: { fontSize: 14, color: colors.textSecondary },
    priceLabelTotal: { fontSize: 16, fontWeight: 'bold', color: '#1e88e5' },
    renewButton: { backgroundColor: '#ffab00', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
    renewButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
    restoreButton: { backgroundColor: colors.primary },
});

export default MemberCard;