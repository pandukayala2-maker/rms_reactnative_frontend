import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, Modal, Alert, Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Search, Edit3, X, ChevronLeft, ChevronRight } from 'lucide-react-native';
import posService from '../../services/pos.service';

const { width } = Dimensions.get('window');
const isTablet = width > 768;
const PAGE_SIZE = 10;

const fmt = (v: any) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n.toFixed(3) : '0.000';
};

type Editing = { id: string; name: string; costUnitPrice: string; sellingUnitPrice: string } | null;

export default function ProductPricing() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Editing>(null);
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<any>(null);

  const load = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const data = await posService.getProductPricing(q ? { search: q } : {});
      setRows(Array.isArray(data) ? data : []);
      setPage(1);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to load pricing');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onSearch = (val: string) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(val), 350);
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const itemName = (r: any) => r.menuModel?.name ?? r.menu?.name ?? r.productModel?.name ?? r.product?.name ?? 'NA';
  const itemType = (r: any) => (r.menuId || r.menu_id) ? 'MENU' : 'PRODUCT';
  const margin   = (r: any) => Number(r.sellingUnitPrice ?? r.selling_unit_price ?? 0) - Number(r.costUnitPrice ?? r.cost_unit_price ?? 0);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await posService.updateProductPricing(editing.id, {
        costUnitPrice: Number(editing.costUnitPrice),
        sellingUnitPrice: Number(editing.sellingUnitPrice),
      });
      setEditing(null);
      load(search);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Search bar */}
      <BlurView intensity={50} tint="light" style={styles.searchWrap}>
        <Search size={16} color="#6a8a80" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search By Product"
          placeholderTextColor="#9ab"
          value={search}
          onChangeText={onSearch}
        />
      </BlurView>

      <Text style={styles.tableTitle}>Pricing</Text>

      {/* Header row */}
      <BlurView intensity={40} tint="light" style={styles.tableHeader}>
        <Text style={[styles.th, { flex: 0.5 }]}>Sr No</Text>
        <Text style={[styles.th, { flex: 1 }]}>Type</Text>
        <Text style={[styles.th, { flex: 2 }]}>Item</Text>
        <Text style={[styles.th, { flex: 1 }]}>Cost</Text>
        <Text style={[styles.th, { flex: 1 }]}>Selling</Text>
        {isTablet && <Text style={[styles.th, { flex: 1 }]}>Margin</Text>}
        <Text style={[styles.th, { flex: 0.5 }]}>Action</Text>
      </BlurView>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#1a5e52" /></View>
      ) : (
        <FlatList
          data={pageRows}
          keyExtractor={(r) => String(r.id)}
          ListEmptyComponent={<Text style={styles.empty}>No pricing data found.</Text>}
          renderItem={({ item: r, index }) => {
            const m = margin(r);
            return (
              <BlurView intensity={25} tint="light" style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>
                <Text style={[styles.td, { flex: 0.5 }]}>{(page - 1) * PAGE_SIZE + index + 1}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{itemType(r)}</Text>
                <Text style={[styles.td, { flex: 2 }]} numberOfLines={2}>{itemName(r)}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{r.costUnitPrice ?? r.cost_unit_price ?? 0}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{r.sellingUnitPrice ?? r.selling_unit_price ?? 0}</Text>
                {isTablet && (
                  <Text style={[styles.td, { flex: 1, color: m < 0 ? '#d0413c' : '#05910c' }]}>{m}</Text>
                )}
                <TouchableOpacity
                  style={[styles.actionBtn, { flex: 0.5 }]}
                  onPress={() => setEditing({
                    id: r.id,
                    name: itemName(r),
                    costUnitPrice: String(r.costUnitPrice ?? r.cost_unit_price ?? 0),
                    sellingUnitPrice: String(r.sellingUnitPrice ?? r.selling_unit_price ?? 0),
                  })}
                >
                  <Edit3 size={15} color="#1a5e52" />
                </TouchableOpacity>
              </BlurView>
            );
          }}
        />
      )}

      {/* Pagination */}
      {rows.length > 0 && (
        <BlurView intensity={40} tint="light" style={styles.pagination}>
          <Text style={styles.paginationText}>
            {(page - 1) * PAGE_SIZE + 1} – {Math.min(page * PAGE_SIZE, rows.length)} of {rows.length}
          </Text>
          <TouchableOpacity disabled={page <= 1} onPress={() => setPage((p) => p - 1)} style={styles.pageBtn}>
            <ChevronLeft size={18} color={page <= 1 ? '#ccc' : '#1a5e52'} />
          </TouchableOpacity>
          <TouchableOpacity disabled={page >= totalPages} onPress={() => setPage((p) => p + 1)} style={styles.pageBtn}>
            <ChevronRight size={18} color={page >= totalPages ? '#ccc' : '#1a5e52'} />
          </TouchableOpacity>
        </BlurView>
      )}

      {/* Edit modal */}
      {editing && (
        <Modal transparent visible animationType="fade" onRequestClose={() => setEditing(null)}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setEditing(null)}>
            <BlurView intensity={80} tint="light" style={styles.modalCard}>
              <TouchableOpacity activeOpacity={1} onPress={() => {}}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Edit Pricing – {editing.name}</Text>
                  <TouchableOpacity onPress={() => setEditing(null)}><X size={20} color="#6a8a80" /></TouchableOpacity>
                </View>
                {[
                  { key: 'costUnitPrice', label: 'Cost Price' },
                  { key: 'sellingUnitPrice', label: 'Selling Price' },
                ].map(({ key, label }) => (
                  <View key={key}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={(editing as any)[key]}
                      onChangeText={(v) => setEditing((p) => p ? { ...p, [key]: v } : p)}
                    />
                  </View>
                ))}
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(null)}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                    {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveText}>Save</Text>}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            </BlurView>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 16, paddingHorizontal: 14, height: 44,
    borderRadius: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(30,107,94,0.18)',
    backgroundColor: 'rgba(255,255,255,0.7)',
    maxWidth: 400,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#1a2e28' },
  tableTitle: { fontSize: 18, fontWeight: '700', color: '#1a2e28', marginBottom: 10 },
  tableHeader: {
    flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 8, overflow: 'hidden', marginBottom: 2,
    backgroundColor: 'rgba(30,107,94,0.15)',
  },
  th: { fontSize: 12, fontWeight: '700', color: '#1a5e52', textTransform: 'uppercase' },
  tableRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: 'rgba(30,107,94,0.08)',
    overflow: 'hidden',
  },
  tableRowAlt: { backgroundColor: 'rgba(240,248,245,0.5)' },
  td: { fontSize: 13, color: '#1a2e28', paddingRight: 4 },
  actionBtn: { alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 },
  empty: { textAlign: 'center', padding: 30, color: '#6a8a7a', fontSize: 14 },
  pagination: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end',
    gap: 12, padding: 12, marginTop: 4,
    borderRadius: 10, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  paginationText: { fontSize: 13, color: '#4a6a60', fontWeight: '600' },
  pageBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: Math.min(360, width - 40), borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.9)', padding: 22 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1a2e28', flex: 1, marginRight: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#4a6a60', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1.5, borderColor: 'rgba(30,107,94,0.25)', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#1a2e28', backgroundColor: 'rgba(240,248,245,0.8)', marginBottom: 6 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: 'rgba(200,220,215,0.5)', alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#1a5e52' },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#1a5e52', alignItems: 'center' },
  saveText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
