import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Edit3, X } from 'lucide-react-native';
import posService from '../../services/pos.service';

const { width } = Dimensions.get('window');
const isTablet = width > 768;

const fmt = (v: any) => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '0.000';
  return n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
};

const fmtDate = (raw: any) => {
  if (!raw) return 'Date';
  try {
    return new Date(raw).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return 'Date'; }
};

const joinName = (...parts: any[]) => parts.filter((part) => String(part ?? '').trim()).join(' ').trim();

const getAssignedUserName = (session: any) => {
  const cashier = session?.cashierModel ?? session?.cashier;
  if (!cashier) return 'NA';

  const employee = cashier.employeeModel ?? cashier.employee;
  const admin = cashier.adminModel ?? cashier.adminDetail ?? cashier.admin_detail;

  const candidates = [
    cashier.userName,
    cashier.username,
    cashier.fullName,
    cashier.full_name,
    cashier.name,
    joinName(cashier.firstName, cashier.lastName),
    joinName(cashier.first_name, cashier.last_name),
    employee?.userName,
    employee?.username,
    employee?.fullName,
    employee?.full_name,
    employee?.name,
    joinName(employee?.firstName, employee?.lastName),
    joinName(employee?.first_name, employee?.last_name),
    admin?.userName,
    admin?.username,
    admin?.fullName,
    admin?.full_name,
    admin?.name,
    joinName(admin?.firstName, admin?.lastName),
    joinName(admin?.first_name, admin?.last_name),
  ];

  return candidates.find((value) => String(value ?? '').trim()) ?? 'NA';
};

// Maps display label → session_status API value (matches Flutter's GeneralStatus.apiName)
const STATUS_OPTIONS: { label: string; api: string | null }[] = [
  { label: 'Active',   api: 'open'  },
  { label: 'Inactive', api: 'close' },
  { label: 'All',      api: null    },
];

type Editing = { id?: string; counterNumber: string } | null;

export default function LiveCounter() {
  const [counters, setCounters] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusLabel, setStatusLabel] = useState('All');
  const [editing, setEditing] = useState<Editing>(null);
  const [saving, setSaving] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);

  const currentApi = STATUS_OPTIONS.find((o) => o.label === statusLabel)?.api ?? null;

  const load = useCallback(async (apiVal: string | null) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { isInclude: true, isLiveDetail: true };
      if (apiVal) params.session_status = apiVal;
      const data = await posService.getCounters(params);
      setCounters(data);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to load counters');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(currentApi); }, [load, currentApi]);

  const handleSave = async () => {
    if (!editing?.id || !editing.counterNumber.trim()) return;
    setSaving(true);
    try {
      await posService.updateCounter(editing.id, { counterNumber: editing.counterNumber });
      setEditing(null);
      load(currentApi);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const sess = (c: any) => c.sessionDetail ?? c.sessionModel ?? null;
  const liveD = (c: any) => c.liveCounterDetail ?? c.liveCounterDetailModel ?? null;

  return (
    <LinearGradient
      colors={['#b7e3e9', '#8bc8d0', '#84c0c8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.root}
    >
      <View style={styles.bgOverlay} />
      <View style={styles.contentWrap}>
      {/* Top bar */}
      <View style={styles.topbar}>
        <Text style={styles.pageTitle}>Live Counter</Text>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowStatusPicker(true)}>
          <Text style={styles.filterBtnText}>{statusLabel} ▾</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1a5e52" />
        </View>
      ) : counters.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No counters found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {counters.map((c) => {
            const s = sess(c);
            const ld = liveD(c);
            const isOpen = s?.status === 'open';
            const isClosed = s?.status === 'close';
            const isInactive = s?.status === 'inactive';
            return (
              <BlurView key={c.id} intensity={50} tint="light" style={styles.card}>
                {/* Card header – teal like Flutter */}
                <View style={styles.cardHeader}>
                  <Text style={styles.cardHeaderText}>
                    Counter ID : <Text style={styles.cardHeaderId}>{c.counterNumber ?? 'N/A'}</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => setEditing({ id: c.id, counterNumber: c.counterNumber ?? '' })}
                  >
                    <Edit3 size={16} color="#1a5e52" />
                  </TouchableOpacity>
                </View>

                {/* Card body */}
                <View style={styles.cardBody}>
                  <Row label="Status :" value={s ? (isOpen ? 'Session Active' : isClosed ? 'Session Closed' : 'Session Inactive') : 'No Session'}
                    valueStyle={s && isOpen ? styles.statusActive : styles.statusInactive} />

                  {!s ? (
                    <Text style={styles.noSession}>No active session for this counter</Text>
                  ) : (
                    <>
                      {isClosed && (
                        <>
                          <Row label="Last Activity :" value={fmtDate(s.updatedAt)} />
                          <Text style={styles.lastSessionLabel}>Last Session Details</Text>
                          <View style={styles.divider} />
                        </>
                      )}
                      <Row label="Assign User :"
                        value={getAssignedUserName(s)} />
                      <Row label="Opening Balance :"
                        value={`${fmt(s.openingBalance ?? s.openingBal ?? s.opening_bal ?? 0)} KWD`} />
                      {(isInactive || isClosed) && (
                        <Row label="Closing Balance :"
                          value={`${fmt(s.closingBalance ?? s.closing_balance ?? s.closingBal ?? 0)} KWD`} />
                      )}
                      {ld && (
                        <>

                          <View style={styles.divider} />
                          <Row label="Total Orders :" value={String(ld.totalOrder ?? ld.totalOrders ?? 0)} />
                          <Row label="Total Dine In Orders :" value={String(ld.totalDineInOrder ?? ld.totalDineInOrders ?? 0)} />
                          <Row label="Total Take Away Orders :" value={String(ld.totalTakeAwayOrder ?? ld.totalTakeAwayOrders ?? 0)} />
                          <Row label="Total Sale Amount :" value={`${fmt(ld.totalSaleAmount ?? ld.totalAmount ?? 0)} KWD`} />
                        </>
                      )}
                    </>
                  )}
                </View>
              </BlurView>
            );
          })}
        </ScrollView>
      )}

      {/* Status picker modal */}
      <Modal transparent visible={showStatusPicker} animationType="fade" onRequestClose={() => setShowStatusPicker(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setShowStatusPicker(false)}>
          <BlurView intensity={60} tint="light" style={styles.pickerCard}>
            {STATUS_OPTIONS.map((opt) => (
              <TouchableOpacity key={opt.label} style={styles.pickerItem} onPress={() => { setStatusLabel(opt.label); setShowStatusPicker(false); }}>
                <Text style={[styles.pickerItemText, statusLabel === opt.label && styles.pickerItemActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </BlurView>
        </TouchableOpacity>
      </Modal>

      {/* Edit modal */}
      {editing && (
        <Modal transparent visible animationType="fade" onRequestClose={() => setEditing(null)}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setEditing(null)}>
            <BlurView intensity={80} tint="light" style={styles.modalCard}>
              <TouchableOpacity activeOpacity={1} onPress={() => {}}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Edit Counter</Text>
                  <TouchableOpacity onPress={() => setEditing(null)}>
                    <X size={20} color="#6a8a80" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.fieldLabel}>Counter Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. C001"
                  placeholderTextColor="#9ab"
                  value={editing.counterNumber}
                  onChangeText={(v) => setEditing((p) => p ? { ...p, counterNumber: v } : p)}
                />
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(null)}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                    {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            </BlurView>
          </TouchableOpacity>
        </Modal>
      )}
      </View>
    </LinearGradient>
  );
}

function Row({ label, value, valueStyle }: { label: string; value: string; valueStyle?: any }) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={[rowStyles.value, valueStyle]}>{value}</Text>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 10, flexWrap: 'wrap', paddingVertical: 4 },
  label: { fontSize: 13, fontWeight: '700', color: '#1e3a2f', marginRight: 8 },
  value: { fontSize: 13, color: '#2d4a40', flexShrink: 1, fontWeight: '500' },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  bgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  contentWrap: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pageTitle: { fontSize: 30, fontWeight: '800', color: '#123f46' },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: 'rgba(16,93,98,0.22)',
  },
  filterBtnText: { fontSize: 14, fontWeight: '700', color: '#1b5f66' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: '#2f6670', fontWeight: '600' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    paddingBottom: 20,
  },
  card: {
    width: isTablet ? (width - 96) / 2 - 8 : width - 42,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(16,93,98,0.16)',
    backgroundColor: 'rgba(255,255,255,0.28)',
    shadowColor: '#175962',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  cardHeader: {
    height: 55,
    backgroundColor: 'rgba(255,255,255,0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    position: 'relative',
  },
  cardHeaderText: { fontSize: 18, fontWeight: '700', color: '#1d4b46' },
  cardHeaderId: { color: '#ee1717' },
  editBtn: { position: 'absolute', right: 12, top: 12, padding: 4 },
  cardBody: { padding: 16, backgroundColor: 'rgba(255,255,255,0.06)' },
  statusActive: { color: '#05910c', fontWeight: '700' },
  statusInactive: { color: '#d0413c', fontWeight: '700' },
  noSession: { fontSize: 15, color: '#6a8a7a', marginTop: 4, marginBottom: 8, fontStyle: 'italic' },
  lastSessionLabel: { fontSize: 13, color: '#8a9ca0', marginBottom: 8, marginTop: 8, fontWeight: '600' },
  divider: { height: 1, backgroundColor: 'rgba(30,107,94,0.1)', marginVertical: 8 },
  // modal
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  pickerCard: {
    width: 200,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.85)',
    padding: 8,
  },
  pickerItem: { paddingVertical: 12, paddingHorizontal: 16 },
  pickerItemText: { fontSize: 14, color: '#1a2e28', fontWeight: '500' },
  pickerItemActive: { color: '#1a5e52', fontWeight: '700' },
  modalCard: {
    width: Math.min(380, width - 40),
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 22,

  },  
  
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#1a2e28' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#4a6a60', marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: 'rgba(30,107,94,0.25)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1a2e28',
    backgroundColor: 'rgba(240,248,245,0.8)',
    marginBottom: 18,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: 'rgba(200,220,215,0.5)',
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#1a5e52' },
  saveBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: '#1a5e52',
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
