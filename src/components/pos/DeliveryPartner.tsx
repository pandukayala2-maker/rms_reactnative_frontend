import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, Modal, Alert, Dimensions, ScrollView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Phone, Mail, Percent, StickyNote, Plus, Edit3, X, User2 } from 'lucide-react-native';
import posService from '../../services/pos.service';

const { width } = Dimensions.get('window');
const isTablet = width > 768;

const EMPTY_FORM = { name: '', email: '', phone: '', commissionPercentage: '', note: '' };

export default function DeliveryPartner() {
  const [partners, setPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await posService.getDeliveryPartners();
      setPartners(Array.isArray(data) ? data : []);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to load delivery partners');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalVisible(true);
  };

  const openEdit = (partner: any) => {
    setEditingId(partner.id);
    setForm({
      name: partner.name ?? '',
      email: partner.email ?? '',
      phone: partner.phone ?? '',
      commissionPercentage: String(partner.commissionPercentage ?? partner.commission_percentage ?? ''),
      note: partner.note ?? '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { Alert.alert('Error', 'Name is required'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        commissionPercentage: Number(form.commissionPercentage) || 0,
        note: form.note.trim(),
      };
      if (editingId) {
        await posService.updateDeliveryPartner(editingId, payload);
      } else {
        await posService.createDeliveryPartner(payload);
      }
      setModalVisible(false);
      load();
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const numCols = isTablet ? 2 : 1;

  return (
    <View style={styles.root}>
      {/* Header bar */}
      <View style={styles.headerRow}>
        <Text style={styles.pageTitle}>Delivery Partners</Text>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Plus size={16} color="#fff" />
          <Text style={styles.addButtonText}>Add Partner</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#1a5e52" /></View>
      ) : (
        <FlatList
          key={numCols}
          data={partners}
          keyExtractor={(r) => String(r.id)}
          numColumns={numCols}
          columnWrapperStyle={numCols > 1 ? styles.columnWrapper : null}
          ListEmptyComponent={<Text style={styles.empty}>No delivery partners found. Add one.</Text>}
          renderItem={({ item: partner }) => (
            <BlurView intensity={35} tint="light" style={[styles.card, numCols > 1 && styles.cardHalf]}>
              {/* Teal Left Accent */}
              <View style={styles.cardAccent} />

              {/* Avatar */}
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarLetter}>{(partner.name ?? 'P')[0].toUpperCase()}</Text>
              </View>

              <View style={styles.cardContent}>
                <View style={styles.cardNameRow}>
                  <Text style={styles.cardName} numberOfLines={1}>{partner.name ?? 'N/A'}</Text>
                  <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(partner)}>
                    <Edit3 size={14} color="#fff" />
                  </TouchableOpacity>
                </View>

                {!!partner.email && (
                  <View style={styles.infoRow}>
                    <Mail size={13} color="#1a5e52" />
                    <Text style={styles.infoText} numberOfLines={1}>{partner.email}</Text>
                  </View>
                )}
                {!!partner.phone && (
                  <View style={styles.infoRow}>
                    <Phone size={13} color="#1a5e52" />
                    <Text style={styles.infoText}>{partner.phone}</Text>
                  </View>
                )}
                <View style={styles.infoRow}>
                  <Percent size={13} color="#1a5e52" />
                  <Text style={styles.infoText}>Commission: {partner.commissionPercentage ?? partner.commission_percentage ?? 0}%</Text>
                </View>
                {!!partner.note && (
                  <View style={styles.infoRow}>
                    <StickyNote size={13} color="#1a5e52" />
                    <Text style={styles.infoText} numberOfLines={2}>{partner.note}</Text>
                  </View>
                )}
              </View>
            </BlurView>
          )}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <BlurView intensity={80} tint="light" style={styles.modalCard}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingId ? 'Edit Partner' : 'Add Partner'}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}><X size={20} color="#6a8a80" /></TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {[
                  { key: 'name', label: 'Name *', placeholder: 'Partner name', keyboard: 'default' as const },
                  { key: 'email', label: 'Email', placeholder: 'partner@email.com', keyboard: 'email-address' as const },
                  { key: 'phone', label: 'Phone', placeholder: '+1 234 567 8900', keyboard: 'phone-pad' as const },
                  { key: 'commissionPercentage', label: 'Commission (%)', placeholder: '0', keyboard: 'numeric' as const },
                  { key: 'note', label: 'Note', placeholder: 'Optional note...', keyboard: 'default' as const },
                ].map(({ key, label, placeholder, keyboard }) => (
                  <View key={key}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <TextInput
                      style={[styles.input, key === 'note' && { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                      placeholder={placeholder}
                      placeholderTextColor="#9ab"
                      keyboardType={keyboard}
                      multiline={key === 'note'}
                      value={(form as any)[key]}
                      onChangeText={(v) => setForm((p) => ({ ...p, [key]: v }))}
                    />
                  </View>
                ))}
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                  {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveText}>{editingId ? 'Update' : 'Save'}</Text>}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </BlurView>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pageTitle: { fontSize: 18, fontWeight: '700', color: '#1a2e28' },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1a5e52', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10 },
  addButtonText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  empty: { textAlign: 'center', padding: 40, color: '#6a8a7a', fontSize: 14 },
  columnWrapper: { gap: 14, marginBottom: 14 },
  card: {
    flexDirection: 'row', borderRadius: 16, overflow: 'hidden',
    marginBottom: 14, backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1, borderColor: 'rgba(30,107,94,0.15)',
    minHeight: 110,
  },
  cardHalf: { flex: 1 },
  cardAccent: { width: 5, backgroundColor: '#1a9e82', borderRadius: 4 },
  avatarCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#d6f0ea', alignItems: 'center', justifyContent: 'center', margin: 14, marginRight: 4 },
  avatarLetter: { fontSize: 20, fontWeight: '800', color: '#1a5e52' },
  cardContent: { flex: 1, paddingVertical: 12, paddingRight: 14 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, justifyContent: 'space-between' },
  cardName: { fontSize: 15, fontWeight: '700', color: '#1a2e28', flex: 1 },
  editBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#1a5e52', alignItems: 'center', justifyContent: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  infoText: { fontSize: 12, color: '#4a6a60', flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: Math.min(380, width - 40), maxHeight: '90%', borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.92)', padding: 22 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#1a2e28' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#4a6a60', marginTop: 10, marginBottom: 5 },
  input: { borderWidth: 1.5, borderColor: 'rgba(30,107,94,0.25)', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#1a2e28', backgroundColor: 'rgba(240,248,245,0.8)' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: 'rgba(200,220,215,0.5)', alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#1a5e52' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#1a5e52', alignItems: 'center' },
  saveText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
