/**
 * ReportsViewer.tsx
 *
 * Unified reports module for all report sub-screens:
 *  sales_summary_report | sale_report | pos_report | purchase_report |
 *  expense_report | pl_report | analytics | account_type | account_chart |
 *  voucher | ledger
 *
 * Mirrors rms_frontend (React web) feature screens translated into React Native / Expo.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Printer,
  RefreshCw,
  DollarSign,
  ShoppingCart,
  Receipt,
  Undo2,
  TrendingUp,
  Search,
  CheckCircle2,
  Edit2,
  MoreVertical,
  Tag,
  UserCircle,
  PieChart,
  Layers,
  Coffee,
  Utensils,
  Moon,
  Users,
  LayoutGrid,
  Info,
  Star,
  Truck,
  Pizza,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { apiService } from '../../services/api.service';
import { BarChart3D, DonutChart3D, ProgressChart, HorizontalDualBarChart, BCGMatrixChart } from './Charts';


// ─── Colour Palette ─────────────────────────────────────────────────────────
const C = {
  primary:     '#0f7c7a',
  primaryDark: '#0b5f5d',
  primaryMid:  '#19a3a0',
  bg:          '#eaf4f6',
  card:        '#fdfefe',
  border:      '#cfe3e7',
  text:        '#123247',
  textSec:     '#4c6678',
  textMut:     '#6f8694',
  success:     '#2e7d32',
  successBg:   '#e8f5e9',
  warning:     '#ef6c00',
  warningBg:   '#fff3e0',
  danger:      '#c62828',
  dangerBg:    '#ffebee',
};

// ─── Types ───────────────────────────────────────────────────────────────────
interface ColDef {
  key: string;
  label: string;
  type?: string;
  width?: number;
  alias?: string;
}

type ReportMode = 'table' | 'sales-summary' | 'pl-summary' | 'analytics' | 'advanced-analytics' | 'ledger' | 'account-type';

type FilterFieldKey =
  | 'dateRange' | 'branch' | 'orderType' | 'status'
  | 'counter'  | 'vendor'  | 'orderId'   | 'history';

interface FilterState {
  fromDate?:     string;
  toDate?:       string;
  branch_id?:    string;
  branchName?:   string;
  orderType?:    string;
  status?:       string;
  counter_id?:   string;
  counterName?:  string;
  vendor_id?:    string;
  vendorName?:   string;
  orderId?:      string;
  showHistory?:  boolean;
}

interface PickerItem { id: string; name: string }

// ─── Module Config ───────────────────────────────────────────────────────────
const REPORT_MODULES: Record<string, {
  title: string; subtitle: string; endpoint: string; mode: ReportMode;
  columns?: ColDef[]; showSrNo?: boolean; filterFields?: FilterFieldKey[];
}> = {
  sales_summary_report: {
    title: 'Sales Report',
    subtitle: 'Track your business performance',
    endpoint: '/reports/sales-summary',
    mode: 'sales-summary',
    filterFields: ['dateRange', 'branch'],
  },
  sale_report: {
    title: 'Sales Invoice',
    subtitle: 'View and manage sales invoices',
    endpoint: '/counter/order',
    mode: 'table',
    showSrNo: true,
    filterFields: ['dateRange', 'branch', 'orderType', 'orderId'],
    columns: [
      { key: 'date',                  label: 'Date',             type: 'date',         width: 110 },
      { key: 'orderNumber',           label: 'Order ID',                               width: 140 },
      { key: 'orderType',             label: 'Order Type',       type: 'badge',        width: 110 },
      { key: 'finalAmount',           label: 'Total Amount',     type: 'currency',     width: 130 },
      { key: 'orderPaymentModel',     label: 'Payment Type',     type: 'payment-type', width: 140 },
      { key: 'delivery_partner.name', label: 'Delivery Partner',                       width: 140 },
      { key: '__actions',             label: 'Action',           type: 'actions',      width: 90  },
    ],
  },
  pos_report: {
    title: 'POS Report',
    subtitle: 'View and manage POS counter sessions',
    endpoint: '/reports/counter',
    mode: 'table',
    showSrNo: true,
    filterFields: ['counter', 'status', 'branch'],
    columns: [
      { key: 'session.date',                   alias: 'createdAt',                                      label: 'Date',             type: 'date',      width: 120 },
      { key: 'session.cashierModel.fullName',  alias: 'session.cashier.fullName',                       label: 'Cashier Name',     type: 'full-name', width: 160 },
      { key: 'session.counterModel.counterNumber', alias: 'session.counter.counterNumber',              label: 'Counter No.',                         width: 130 },
      { key: 'session.branchModel.name',       alias: 'session.branch.name',                            label: 'Branch',                              width: 140 },
      { key: 'session.openingBalance',         alias: 'session.openingAmount',                          label: 'Opening Balance',  type: 'currency',  width: 140 },
      { key: 'session.closingBalance',         alias: 'session.closingAmount',                          label: 'Closing Balance',  type: 'currency',  width: 140 },
      { key: 'totalSaleAmount',                                                                         label: 'Total Sales',      type: 'currency',  width: 140 },
      { key: 'session.status',                                                                          label: 'Status',           type: 'badge',     width: 100 },
      { key: '__actions',                                                                               label: 'Action',           type: 'actions',   width: 90  },
    ],
  },
  purchase_report: {
    title: 'Purchase Report',
    subtitle: 'View and manage purchase orders',
    endpoint: '/inventory/purchase',
    mode: 'table',
    filterFields: ['dateRange', 'vendor', 'branch'],
    columns: [
      { key: 'date',          label: 'Date',             type: 'date',     width: 110 },
      { key: 'orderNumber',   label: 'Order Number',                        width: 130 },
      { key: 'vendor.name',   label: 'Vendor Name',                         width: 150 },
      { key: 'grandTotal',    label: 'Total Amount',     type: 'currency', width: 130 },
      { key: 'paidAmount',    label: 'Paid Amount',      type: 'currency', width: 130 },
      { key: 'invoiceType',   label: 'Invoice Type',                        width: 110 },
      { key: 'paymentStatus', label: 'Payment Status',  type: 'badge',    width: 130 },
      { key: 'receiveStatus', label: 'Receive Status',  type: 'badge',    width: 130 },
      { key: '__actions',     label: 'Action',           type: 'actions',  width: 90  },
    ],
  },
  expense_report: {
    title: 'Expense Report',
    subtitle: 'View and manage expense records',
    endpoint: '/reports/expense',
    mode: 'table',
    showSrNo: true,
    filterFields: ['dateRange', 'branch', 'history'],
    columns: [
      { key: 'date',        label: 'Date',         type: 'date',     width: 110 },
      { key: 'orderNumber', label: 'Order Number',                   width: 130 },
      { key: 'amount',      label: 'Amount',       type: 'currency', width: 130 },
      { key: 'finalAmount', label: 'Final Amount', type: 'currency', width: 130 },
      { key: '__actions',   label: 'Action',       type: 'actions',  width: 90  },
    ],
  },
  pl_report: {
    title: 'Profit & Loss',
    subtitle: 'Profit and loss overview',
    endpoint: '/reports/profit',
    mode: 'pl-summary',
    filterFields: ['dateRange', 'branch'],
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Sales analytics by menu item',
    endpoint: '/analytics/sale',
    mode: 'advanced-analytics',
    filterFields: ['dateRange', 'branch'],
  },
  account_type: {
    title: 'Account Type',
    subtitle: 'Chart of account definitions',
    endpoint: '/accounts/type',
    mode: 'account-type',
    filterFields: [],
    columns: [
      { key: 'createdAt', label: 'Date',         type: 'date',    width: 120 },
      { key: 'name',      label: 'Account Name',                  width: 160 },
      { key: 'desc',      label: 'Description',                   width: 200 },
      { key: 'code',      label: 'Account Code',                  width: 120 },
      { key: '__actions', label: 'Action',       type: 'actions', width: 90  },
    ],
  },
  account_chart: {
    title: 'Account Chart',
    subtitle: 'Ledger chart overview',
    endpoint: '/accounts/chart',
    mode: 'table',
    showSrNo: true,
    filterFields: [],
    columns: [
      { key: 'createdAt',             label: 'Date',         type: 'date',        width: 120 },
      { key: 'name',                  label: 'Account Name',                       width: 160 },
      { key: 'accountTypeModel.name', label: 'Account Type',                       width: 140 },
      { key: 'desc',                  label: 'Description',                        width: 200 },
      { key: '__actions',             label: 'Action',       type: 'edit-action',  width: 90  },
    ],
  },
  voucher: {
    title: 'Voucher',
    subtitle: 'Voucher journaling & reports',
    endpoint: '/accounts/voucher',
    mode: 'table',
    showSrNo: true,
    filterFields: [],
    columns: [
      { key: 'date',        label: 'Date',         type: 'date',          width: 110 },
      { key: 'desc',        label: 'Voucher No.',                          width: 160 },
      { key: 'fromAccount', label: 'From Account', type: 'account-label', width: 180 },
      { key: 'toAccount',   label: 'To Account',   type: 'account-label', width: 180 },
      { key: 'amount',      label: 'Amount',       type: 'currency',      width: 130 },
      { key: '__actions',   label: 'Action',       type: 'actions',       width: 90  },
    ],
  },
  ledger: {
    title: 'Ledger',
    subtitle: 'Transactions by account',
    endpoint: '/accounts/ledger',
    mode: 'ledger',
    filterFields: [],
  },
};

// ─── Utilities ───────────────────────────────────────────────────────────────
const readPath = (source: any, column: any): any => {
  // Support both string paths and column objects with aliases
  const path = typeof column === 'string' ? column : column?.key;
  if (!path) return undefined;

  // Try primary path first
  const value = path.split('.').reduce((acc: any, k: string) => (acc != null ? acc[k] : undefined), source);
  
  // If primary path returns nothing and there's an alias, try the alias
  if ((value === null || value === undefined) && typeof column === 'object' && column?.alias) {
    return column.alias.split('.').reduce((acc: any, k: string) => (acc != null ? acc[k] : undefined), source);
  }
  
  return value;
};

const fmtCurrency = (v: any, cur = 'KWD') =>
  `${Number(v ?? 0).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} ${cur}`;

const fmtDate = (v: any): string => {
  if (!v) return '-';
  const d = new Date(v);
  return isNaN(d.getTime())
    ? String(v)
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatCell = (value: any, type?: string): string => {
  if (value === null || value === undefined) return '-';
  switch (type) {
    case 'currency':     return fmtCurrency(value);
    case 'date':         return fmtDate(value);
    case 'status-badge':
    case 'status': {
      // Handle string status values
      const s = String(value ?? '').toLowerCase();
      if (['open', 'active', 'paid', 'received', 'completed'].includes(s)) return 'Active';
      if (['close', 'closed', 'inactive', 'cancelled', 'rejected'].includes(s)) return 'Closed';
      // Fall back to boolean logic
      return value ? 'Active' : 'Inactive';
    }
    case 'badge': {
      const s = String(value).toLowerCase().replace(/_/g, ' ');
      return s.charAt(0).toUpperCase() + s.slice(1);
    }
    case 'payment-type': {
      const arr = Array.isArray(value) ? value : [];
      if (!arr.length) return '-';
      return arr.map((p: any) => {
        const mode = (p?.paymentMode ?? '').toLowerCase();
        if (!mode || mode === 'other') return p?.name ?? 'Other';
        return mode.charAt(0).toUpperCase() + mode.slice(1).replace(/_/g, ' ');
      }).join(', ');
    }
    case 'full-name': {
      // Handle both object with properties and string values
      if (typeof value === 'string') return value;
      const fn = value?.firstName || value?.first_name || value?.fullName || '';
      const ln = value?.lastName  || value?.last_name  || '';
      return (fn + ' ' + ln).trim() || '-';
    }
    case 'account-label': {
      const nm = value?.name || '';
      const cd = value?.code || '';
      return cd ? `${nm} - ${cd}` : nm || '-';
    }
    default: return String(value);
  }
};

const buildQuery = (f: FilterState): Record<string, any> => {
  const q: Record<string, any> = {};
  if (f.fromDate)    q.startDate    = f.fromDate;
  if (f.toDate)      q.endDate      = f.toDate;
  if (f.branch_id)   q.branch_id    = f.branch_id;
  if (f.orderType)   q.order_type   = f.orderType;
  if (f.status)      q.status       = f.status;
  if (f.counter_id)  q.counter_id   = f.counter_id;
  if (f.vendor_id)   q.vendor_id    = f.vendor_id;
  if (f.orderId)     q.order_number = f.orderId;
  if (f.showHistory) q.hasDeleted   = true;
  return q;
};

const safeList = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.rows)) return value.rows;
  if (Array.isArray(value?.result)) return value.result;
  if (Array.isArray(value?.list)) return value.list;
  return [];
};

const normalizeSalesSummaryPayload = (raw: any) => {
  const payload = raw?.data ?? raw?.response?.data ?? raw ?? {};
  const summary = payload?.summary ?? payload?.overallSummary ?? payload?.overall_summary ?? {};
  return {
    summary,
    branchSummary: safeList(payload?.branchSummary ?? payload?.branch_summary ?? payload?.branches),
    paymentMethodSummary: safeList(payload?.paymentMethodSummary ?? payload?.payment_method_summary ?? payload?.paymentMethods),
    deliveryPartnerSummary: safeList(payload?.deliveryPartnerSummary ?? payload?.delivery_partner_summary ?? payload?.deliveryPartners),
    monthlySummary: safeList(payload?.monthlySummary ?? payload?.monthly_summary ?? payload?.monthWiseSummary),
  };
};

const hasActiveFilters = (f: FilterState) =>
  !!(f.fromDate || f.toDate || f.branch_id || f.orderType ||
     f.status || f.counter_id || f.vendor_id || f.orderId || f.showHistory);

// ─── Badge Cell ──────────────────────────────────────────────────────────────
const BadgeCell = ({ value, type }: { value: any; type?: string }) => {
  const label = formatCell(value, type ?? 'badge');
  const s     = String(value ?? '').toLowerCase();
  const pos   = ['active', 'paid', 'received', 'open', 'completed'].includes(s);
  const neg   = ['inactive', 'cancelled', 'closed', 'rejected'].includes(s);
  return (
    <View style={[bdg.badge, { backgroundColor: pos ? C.successBg : neg ? C.dangerBg : C.warningBg }]}>
      <Text style={[bdg.text, { color: pos ? C.success : neg ? C.danger : C.warning }]}>{label}</Text>
    </View>
  );
};
const bdg = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  text:  { fontSize: 11, fontWeight: '700' },
});

// ─── Picker Sheet ─────────────────────────────────────────────────────────────
const PickerSheet = ({
  visible, onClose, title, items, onSelect, selectedId,
}: {
  visible: boolean; onClose: () => void; title: string;
  items: PickerItem[]; onSelect: (i: PickerItem) => void; selectedId?: string;
}) => {
  const [q, setQ] = useState('');
  const filtered  = items.filter(i => i.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={pks.overlay}>
        <View style={pks.sheet}>
          <View style={pks.hdr}>
            <Text style={pks.hdrTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={C.textSec} /></TouchableOpacity>
          </View>
          <View style={pks.searchRow}>
            <Search size={16} color={C.textMut} />
            <TextInput style={pks.searchInput} placeholder="Search…" value={q} onChangeText={setQ}
              placeholderTextColor={C.textMut} />
          </View>
          <ScrollView>
            {filtered.map((item, i) => (
              <TouchableOpacity key={i}
                style={[pks.item, item.id === selectedId && pks.itemActive]}
                onPress={() => { onSelect(item); onClose(); setQ(''); }}>
                <Text style={[pks.itemText, item.id === selectedId && { color: C.primary }]}>{item.name}</Text>
                {item.id === selectedId && <CheckCircle2 size={16} color={C.primary} />}
              </TouchableOpacity>
            ))}
            {filtered.length === 0 && <Text style={pks.empty}>No items found</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
const pks = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '70%', paddingBottom: 20 },
  hdr:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: C.border },
  hdrTitle:   { fontSize: 16, fontWeight: '700', color: C.text },
  searchRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, padding: 10, borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.bg },
  searchInput:{ flex: 1, fontSize: 14, color: C.text },
  item:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f5f8f8' },
  itemActive: { backgroundColor: '#f0fafa' },
  itemText:   { fontSize: 14, color: C.textSec, fontWeight: '500' },
  empty:      { textAlign: 'center', padding: 24, color: C.textMut },
});

// ─── Filter Modal ─────────────────────────────────────────────────────────────
const ORDER_TYPES  = ['dine_in', 'take_away', 'delivery'];
const POS_STATUSES = ['open', 'closed'];

const FilterModal = ({
  visible, onClose, onApply, fields = [], currentFilters,
}: {
  visible: boolean; onClose: () => void;
  onApply: (f: FilterState) => void;
  fields: FilterFieldKey[]; currentFilters: FilterState;
}) => {
  const [local, setLocal] = useState<FilterState>({ ...currentFilters });
  const [branches, setBranches] = useState<PickerItem[]>([]);
  const [counters, setCounters] = useState<PickerItem[]>([]);
  const [vendors,  setVendors]  = useState<PickerItem[]>([]);
  const [showBranchPicker,  setShowBranchPicker]  = useState(false);
  const [showCounterPicker, setShowCounterPicker] = useState(false);
  const [showVendorPicker,  setShowVendorPicker]  = useState(false);

  useEffect(() => {
    if (!visible) return;
    setLocal({ ...currentFilters });
    (async () => {
      try {
        if (fields.includes('branch')) {
          const r   = await apiService.get('/admin/branch');
          const lst = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
          setBranches(lst.map((b: any) => ({ id: b.id || b._id, name: b.name })));
        }
        if (fields.includes('counter')) {
          const r   = await apiService.get('/admin/counter');
          const lst = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
          setCounters(lst.map((c: any) => ({ id: c.id || c._id, name: c.name })));
        }
        if (fields.includes('vendor')) {
          const r   = await apiService.get('/inventory/vendor');
          const lst = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
          setVendors(lst.map((v: any) => ({ id: v.id || v._id, name: v.name })));
        }
      } catch (_) {}
    })();
  }, [visible]);

  const set = (key: keyof FilterState, val: any) => setLocal(p => ({ ...p, [key]: val }));

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <View style={fms.overlay}>
          <View style={fms.sheet}>
            <View style={fms.hdr}>
              <Text style={fms.hdrTitle}>Filter</Text>
              <TouchableOpacity onPress={onClose}><X size={22} color={C.textSec} /></TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={fms.body} showsVerticalScrollIndicator={false}>
              {fields.includes('dateRange') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Date Range</Text>
                  <View style={fms.row}>
                    <TextInput style={[fms.input, { flex: 1, marginRight: 8 }]} placeholder="From (YYYY-MM-DD)"
                      placeholderTextColor={C.textMut} value={local.fromDate || ''}
                      onChangeText={v => set('fromDate', v || undefined)} />
                    <TextInput style={[fms.input, { flex: 1 }]} placeholder="To (YYYY-MM-DD)"
                      placeholderTextColor={C.textMut} value={local.toDate || ''}
                      onChangeText={v => set('toDate', v || undefined)} />
                  </View>
                </View>
              )}

              {fields.includes('orderId') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Order ID</Text>
                  <TextInput style={fms.input} placeholder="Enter order number…"
                    placeholderTextColor={C.textMut} value={local.orderId || ''}
                    onChangeText={v => set('orderId', v || undefined)} />
                </View>
              )}

              {fields.includes('branch') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Branch</Text>
                  <TouchableOpacity style={fms.picker} onPress={() => setShowBranchPicker(true)}>
                    <Text style={[fms.pickerText, !local.branchName && { color: C.textMut }]}>
                      {local.branchName || 'All Branches'}
                    </Text>
                    <ChevronDown size={16} color={C.textSec} />
                  </TouchableOpacity>
                </View>
              )}

              {fields.includes('counter') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Counter</Text>
                  <TouchableOpacity style={fms.picker} onPress={() => setShowCounterPicker(true)}>
                    <Text style={[fms.pickerText, !local.counterName && { color: C.textMut }]}>
                      {local.counterName || 'All Counters'}
                    </Text>
                    <ChevronDown size={16} color={C.textSec} />
                  </TouchableOpacity>
                </View>
              )}

              {fields.includes('vendor') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Vendor</Text>
                  <TouchableOpacity style={fms.picker} onPress={() => setShowVendorPicker(true)}>
                    <Text style={[fms.pickerText, !local.vendorName && { color: C.textMut }]}>
                      {local.vendorName || 'All Vendors'}
                    </Text>
                    <ChevronDown size={16} color={C.textSec} />
                  </TouchableOpacity>
                </View>
              )}

              {fields.includes('orderType') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Order Type</Text>
                  <View style={fms.chips}>
                    {ORDER_TYPES.map(ot => (
                      <TouchableOpacity key={ot}
                        style={[fms.chip, local.orderType === ot && fms.chipOn]}
                        onPress={() => set('orderType', local.orderType === ot ? undefined : ot)}>
                        <Text style={[fms.chipTxt, local.orderType === ot && fms.chipTxtOn]}>
                          {ot.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {fields.includes('status') && (
                <View style={fms.group}>
                  <Text style={fms.label}>Status</Text>
                  <View style={fms.chips}>
                    {POS_STATUSES.map(s => (
                      <TouchableOpacity key={s}
                        style={[fms.chip, local.status === s && fms.chipOn]}
                        onPress={() => set('status', local.status === s ? undefined : s)}>
                        <Text style={[fms.chipTxt, local.status === s && fms.chipTxtOn]}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {fields.includes('history') && (
                <View style={fms.group}>
                  <View style={fms.toggleRow}>
                    <Text style={fms.label}>Show Deleted History</Text>
                    <Switch value={!!local.showHistory} onValueChange={v => set('showHistory', v)}
                      trackColor={{ false: C.border, true: C.primaryMid }}
                      thumbColor={local.showHistory ? C.primary : '#f4f4f4'} />
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={fms.footer}>
              <TouchableOpacity style={fms.clearBtn} onPress={() => setLocal({})}>
                <Text style={fms.clearTxt}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity style={fms.applyBtn} onPress={() => { onApply(local); onClose(); }}>
                <Text style={fms.applyTxt}>Apply Filter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PickerSheet visible={showBranchPicker} onClose={() => setShowBranchPicker(false)}
        title="Select Branch" items={branches} selectedId={local.branch_id}
        onSelect={item => { set('branch_id', item.id); set('branchName', item.name); }} />
      <PickerSheet visible={showCounterPicker} onClose={() => setShowCounterPicker(false)}
        title="Select Counter" items={counters} selectedId={local.counter_id}
        onSelect={item => { set('counter_id', item.id); set('counterName', item.name); }} />
      <PickerSheet visible={showVendorPicker} onClose={() => setShowVendorPicker(false)}
        title="Select Vendor" items={vendors} selectedId={local.vendor_id}
        onSelect={item => { set('vendor_id', item.id); set('vendorName', item.name); }} />
    </>
  );
};
const fms = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '86%' },
  hdr:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: C.border },
  hdrTitle:   { fontSize: 18, fontWeight: '700', color: C.text },
  body:       { padding: 20, paddingBottom: 8 },
  group:      { marginBottom: 20 },
  label:      { fontSize: 11, fontWeight: '700', color: C.textSec, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  row:        { flexDirection: 'row' },
  input:      { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: C.text, backgroundColor: C.bg },
  picker:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: C.bg },
  pickerText: { fontSize: 14, color: C.text, fontWeight: '500', flex: 1 },
  chips:      { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:       { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  chipOn:     { backgroundColor: C.primary, borderColor: C.primary },
  chipTxt:    { fontSize: 13, fontWeight: '600', color: C.textSec },
  chipTxtOn:  { color: '#fff' },
  toggleRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer:     { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: C.border },
  clearBtn:   { flex: 1, paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  clearTxt:   { fontSize: 14, fontWeight: '600', color: C.textSec },
  applyBtn:   { flex: 2, paddingVertical: 13, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center' },
  applyTxt:   { fontSize: 14, fontWeight: '700', color: '#fff' },
});

// ─── Screen Header ────────────────────────────────────────────────────────────
const ScreenHeader = ({
  title, subtitle, filters, onFilter, onRefresh, showFilter = true,
}: {
  title: string; subtitle: string; filters: FilterState;
  onFilter: () => void; onRefresh: () => void; showFilter?: boolean;
}) => {
  const active = hasActiveFilters(filters);
  return (
    <LinearGradient
      colors={['#f7fcfd', '#e6f3f6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={shs.wrap}
    >
      <View style={shs.left}>
        <Text style={shs.title}>{title}</Text>
        <Text style={shs.subtitle}>{subtitle}</Text>
        {active && <View style={shs.activePill}><Text style={shs.activePillTxt}>Filter active</Text></View>}
      </View>
      <View style={shs.right}>
        <TouchableOpacity style={shs.iconBtn} onPress={onRefresh}>
          <RefreshCw size={16} color={C.textSec} />
        </TouchableOpacity>
        {showFilter && (
          <TouchableOpacity style={[shs.filterBtn, active && shs.filterBtnActive]} onPress={onFilter}>
            <Filter size={15} color={active ? '#fff' : C.textSec} />
            <Text style={[shs.filterBtnTxt, active && { color: '#fff' }]}>Filter</Text>
          </TouchableOpacity>
        )}
      </View>
    </LinearGradient>
  );
};
const shs = StyleSheet.create({
  wrap:          { backgroundColor: C.card, padding: 18, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.border },
  left:          { flex: 1, marginRight: 10 },
  title:         { fontSize: 20, fontWeight: '800', color: C.text },
  subtitle:      { fontSize: 13, color: C.textSec, marginTop: 3 },
  activePill:    { marginTop: 5, backgroundColor: '#e0f7f7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  activePillTxt: { fontSize: 11, color: C.primary, fontWeight: '700' },
  right:         { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn:       { padding: 8, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  filterBtn:     { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  filterBtnActive:{ backgroundColor: C.primary, borderColor: C.primary },
  filterBtnTxt:  { fontSize: 13, fontWeight: '600', color: C.textSec },
});

// ─── Data Table (map-based, no nested FlatList) ───────────────────────────────
interface TableProps {
  data: any[]; columns: ColDef[]; showSrNo?: boolean;
  totalItems: number; currentPage: number; pageSize: number;
  onPageChange: (p: number) => void; onRowAction?: (item: any) => void;
  startIndex?: number;
}

const DataTable = ({
  data, columns, showSrNo, totalItems, currentPage, pageSize, onPageChange, onRowAction, startIndex = 0,
}: TableProps) => {
  const cols = useMemo(() => {
    const base: ColDef[] = showSrNo
      ? [{ key: '__sr', label: 'Sr.', width: 55 }, ...columns]
      : columns;
    return base;
  }, [columns, showSrNo]);

  const totalPages = Math.ceil(totalItems / pageSize);

  return (
    <View style={dts.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          {/* Header */}
          <View style={dts.hdr}>
            {cols.map((col, i) => (
              <View key={i} style={[dts.hdrCell, { width: col.width || 130 }]}>
                <Text style={dts.hdrTxt}>{col.label}</Text>
              </View>
            ))}
          </View>

          {/* Divider */}
          <View style={dts.divider} />

          {/* Body rows – using .map() instead of FlatList to avoid nesting issues */}
          {data.length === 0
            ? <View style={dts.empty}><Text style={dts.emptyTxt}>No data available</Text></View>
            : data.map((item, rowIdx) => (
              <View key={item?.id || item?._id || rowIdx}
                style={[dts.row, rowIdx % 2 === 1 && dts.rowAlt]}>
                {cols.map((col, colIdx) => {
                  if (col.key === '__sr') {
                    return (
                      <View key={colIdx} style={[dts.cell, { width: 55, alignItems: 'center' }]}>
                        <Text style={dts.cellTxt}>{startIndex + rowIdx + 1}</Text>
                      </View>
                    );
                  }
                  if (col.type === 'actions') {
                    return (
                      <View key={colIdx} style={[dts.cell, { width: col.width || 90, alignItems: 'center' }]}>
                        <TouchableOpacity onPress={() => onRowAction?.(item)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                          <Printer size={20} color={C.primary} />
                        </TouchableOpacity>
                      </View>
                    );
                  }
                  if (col.type === 'edit-action') {
                    return (
                      <View key={colIdx} style={[dts.cell, { width: col.width || 90, alignItems: 'center' }]}>
                        <TouchableOpacity onPress={() => onRowAction?.(item)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                          <Edit2 size={18} color={C.primary} />
                        </TouchableOpacity>
                      </View>
                    );
                  }
                  if (col.type === 'badge' || col.type === 'status-badge') {
                    return (
                      <View key={colIdx} style={[dts.cell, { width: col.width || 130 }]}>
                        <BadgeCell value={readPath(item, col)} type={col.type} />
                      </View>
                    );
                  }
                  return (
                    <View key={colIdx} style={[dts.cell, { width: col.width || 130 }]}>
                      <Text style={dts.cellTxt} numberOfLines={2}>
                        {formatCell(readPath(item, col), col.type)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ))
          }
        </View>
      </ScrollView>

      {/* Pagination */}
      <View style={dts.pg}>
        <Text style={dts.pgTxt}>
          {totalItems > 0
            ? `${startIndex + 1}–${Math.min(startIndex + pageSize, totalItems)} of ${totalItems}`
            : '0 results'}
        </Text>
        <View style={dts.pgCtrl}>
          <TouchableOpacity style={[dts.pgBtn, currentPage === 1 && { opacity: 0.4 }]}
            onPress={() => currentPage > 1 && onPageChange(currentPage - 1)} disabled={currentPage === 1}>
            <ChevronLeft size={18} color={C.textSec} />
          </TouchableOpacity>
          <Text style={dts.pgNum}>{currentPage}/{Math.max(1, totalPages)}</Text>
          <TouchableOpacity style={[dts.pgBtn, currentPage >= totalPages && { opacity: 0.4 }]}
            onPress={() => currentPage < totalPages && onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}>
            <ChevronRight size={18} color={C.textSec} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};
const dts = StyleSheet.create({
  wrap:    { 
    backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }
    }),
  },
  hdr:     { flexDirection: 'row', paddingVertical: 14, backgroundColor: '#f8fafc' },
  hdrCell: { paddingHorizontal: 16, justifyContent: 'center' },
  hdrTxt:  { fontSize: 12, fontWeight: '700', color: C.textSec, textTransform: 'uppercase', letterSpacing: 0.5 },
  divider: { height: 1, backgroundColor: '#e2e8f0' },
  row:     { flexDirection: 'row', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  rowAlt:  { backgroundColor: '#fafcfc' },
  cell:    { paddingHorizontal: 16, justifyContent: 'center' },
  cellTxt: { fontSize: 13, color: C.text, fontWeight: '500' },
  empty:   { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTxt:{ color: C.textMut, fontSize: 15, fontWeight: '500' },
  pg:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderTopWidth: 1, borderTopColor: '#e2e8f0', backgroundColor: '#f8fafc' },
  pgTxt:   { fontSize: 13, color: C.textSec, fontWeight: '600' },
  pgCtrl:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pgBtn:   { width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  pgNum:   { fontSize: 13, fontWeight: '800', color: C.text, minWidth: 36, textAlign: 'center' },
});

// ─── Invoice Modal ────────────────────────────────────────────────────────────
const InvoiceModal = ({ visible, onClose, order }: { visible: boolean; onClose: () => void; order: any }) => {
  if (!order) return null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={ivm.overlay}>
        <View style={ivm.sheet}>
          <View style={ivm.hdr}>
            <Text style={ivm.hdrTitle}>Invoice Preview</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={C.textSec} /></TouchableOpacity>
          </View>
          <ScrollView style={ivm.body}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.text }}>ANSOFTT</Text>
              <Text style={ivm.sub}>Tax Invoice / فاتورة ضريبية</Text>
              <Text style={ivm.sub}>{String(order.orderType || 'ORDER').toUpperCase()}</Text>
              <View style={ivm.div} />
              {[
                ['Order', order.orderNumber || order.id],
                ['Date',  fmtDate(order.date || order.createdAt)],
                ['Branch', order.branch?.name || order.branchModel?.name || '-'],
              ].map(([k, v], i) => (
                <View key={i} style={ivm.row}>
                  <Text style={ivm.rowLabel}>{k}</Text>
                  <Text style={ivm.rowVal}>{v}</Text>
                </View>
              ))}
              <View style={ivm.div} />
              <View style={ivm.row}>
                <Text style={[ivm.rowLabel, { flex: 3, fontWeight: '700' }]}>Item</Text>
                <Text style={[ivm.rowLabel, { width: 44, textAlign: 'center', fontWeight: '700' }]}>Qty</Text>
                <Text style={[ivm.rowLabel, { width: 84, textAlign: 'right', fontWeight: '700' }]}>Amt</Text>
              </View>
              {(order.orderList ?? [{ itemName: 'Sale Item', quantity: 1, finalAmount: order.finalAmount }])
                .map((it: any, i: number) => (
                  <View key={i} style={ivm.row}>
                    <Text style={[ivm.rowVal, { flex: 3 }]}>{it.itemName || it.name || 'Item'}</Text>
                    <Text style={[ivm.rowVal, { width: 44, textAlign: 'center' }]}>{it.quantity || 1}</Text>
                    <Text style={[ivm.rowVal, { width: 84, textAlign: 'right' }]}>{fmtCurrency(it.finalAmount || it.unitPrice)}</Text>
                  </View>
                ))}
              <View style={ivm.div} />
              <View style={ivm.row}>
                <Text style={ivm.rowLabel}>Subtotal</Text>
                <Text style={ivm.rowVal}>{fmtCurrency(order.amount || order.finalAmount)}</Text>
              </View>
              <View style={ivm.row}>
                <Text style={ivm.rowLabel}>Discount</Text>
                <Text style={ivm.rowVal}>{order.discount || 0}%</Text>
              </View>
              <View style={[ivm.row, { marginTop: 6 }]}>
                <Text style={[ivm.rowLabel, { fontWeight: '800', color: C.text }]}>TOTAL</Text>
                <Text style={[ivm.rowVal,   { fontWeight: '800', color: C.text }]}>{fmtCurrency(order.finalAmount || order.amount)}</Text>
              </View>
              <View style={ivm.div} />
              <Text style={[ivm.sub, { marginTop: 8 }]}>Thank You — شكرا لك</Text>
            </View>
          </ScrollView>
          <View style={ivm.footer}>
            <TouchableOpacity style={ivm.cancelBtn} onPress={onClose}>
              <Text style={ivm.cancelTxt}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity style={ivm.printBtn} onPress={onClose}>
              <Printer size={18} color="#fff" />
              <Text style={ivm.printTxt}>Print</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
const ivm = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  sheet:     { backgroundColor: C.card, borderRadius: 18, width: '100%', maxWidth: 420, maxHeight: '90%' },
  hdr:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: C.border },
  hdrTitle:  { fontSize: 17, fontWeight: '700', color: C.text },
  body:      { padding: 20 },
  sub:       { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 2 },
  div:       { width: '100%', height: 1, borderStyle: 'dashed', borderColor: '#ddd', borderWidth: 1, marginVertical: 12 },
  row:       { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 5 },
  rowLabel:  { fontSize: 12, color: '#666', flex: 1 },
  rowVal:    { fontSize: 12, color: '#111', fontWeight: '600', flex: 1, textAlign: 'right' },
  footer:    { flexDirection: 'row', padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: C.border },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  cancelTxt: { fontSize: 14, fontWeight: '600', color: C.textSec },
  printBtn:  { flex: 2, flexDirection: 'row', paddingVertical: 12, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', gap: 8 },
  printTxt:  { color: '#fff', fontWeight: '700', fontSize: 15 },
});

// ─── Sales Summary View ───────────────────────────────────────────────────────
import { Store, CreditCard, Activity } from 'lucide-react-native';

const SUMMARY_ICONS = [DollarSign, ShoppingCart, TrendingUp, Receipt, Undo2] as const;
const SUMMARY_COLORS = [
  '#2a736a', 
  '#2a736a', 
  '#3d8e87', 
  '#439b97', 
  '#1b3236', 
];

const SalesSummaryView = ({ data }: { data: any }) => {
  const summaryObj = normalizeSalesSummaryPayload(data);
  const ov         = summaryObj.summary ?? {};
  const branchList = summaryObj.branchSummary;
  const payList    = summaryObj.paymentMethodSummary;
  const delivList  = summaryObj.deliveryPartnerSummary;
  const monthlyRows= summaryObj.monthlySummary;

  const totalSales = Number(ov.totalSales ?? ov.totalSaleAmount ?? ov.total_sales ?? 0);
  const totalOrders = Number(ov.totalOrders ?? ov.orderCount ?? ov.total_orders ?? 0);
  const averageOrderValue = Number(
    ov.averageOrderValue ?? ov.average_order_value ?? (totalOrders > 0 ? totalSales / totalOrders : 0),
  );
  const totalTax = Number(ov.totalTax ?? ov.total_tax ?? 0);
  const totalRefunds = Number(ov.totalRefunds ?? ov.totalRefundAmount ?? ov.total_refunds ?? 0);

  const statCards = [
    { label: 'Total Revenue',   value: fmtCurrency(totalSales),        trend: '+2.4%' },
    { label: 'Total Orders',    value: String(totalOrders),            trend: '+5.1%' },
    { label: 'Avg Order Value', value: fmtCurrency(averageOrderValue), trend: '+1.2%' },
    { label: 'Total Tax',       value: fmtCurrency(totalTax),          trend: '+0.0%' },
    { label: 'Refunds',         value: String(totalRefunds),           trend: '-0.3%' },
  ];

  const totalPay  = payList.reduce((acc: number, cur: any) => acc + Number(cur.totalAmount ?? cur.total_amount ?? cur.amount ?? 0), 0);

  const chartPalette = ['#2c82c9', '#f39c12', '#8e44ad', '#16a085', '#d35400', '#2f6db7'];

  const branchRows = branchList.slice(0, 8).map((item: any, index: number) => ({
    label: item?.branch?.name ?? item?.branchName ?? `Branch ${index + 1}`,
    value: Number(item?.totalSales ?? item?.totalAmount ?? item?.total_sales ?? 0),
    color: chartPalette[index % chartPalette.length],
  }));

  const paymentRows = payList.slice(0, 8).map((item: any, index: number) => ({
    label: item?.paymentMethod?.name ?? item?.name ?? `Method ${index + 1}`,
    value: Number(item?.totalAmount ?? item?.total_amount ?? item?.amount ?? 0),
    color: chartPalette[index % chartPalette.length],
  }));

  const ordersRows = branchList.slice(0, 8).map((item: any, index: number) => ({
    label: item?.branch?.name ?? item?.branchName ?? `Branch ${index + 1}`,
    value: Number(item?.totalOrders ?? item?.orderCount ?? item?.total_orders ?? 0),
    color: chartPalette[index % chartPalette.length],
  }));

  const monthlyOrderRows = monthlyRows.slice(0, 8).map((item: any, index: number) => ({
    label: String(item?.period ?? item?.month ?? `M${index + 1}`),
    value: Number(item?.totalOrders ?? item?.orderCount ?? item?.total_orders ?? 0),
    color: chartPalette[index % chartPalette.length],
  }));

  const funnelRows = monthlyRows
    .map((item: any, index: number) => ({
      label: String(item?.period ?? item?.month ?? `Stage ${index + 1}`),
      value: Number(item?.totalSales ?? item?.totalAmount ?? item?.total_sales ?? 0),
    }))
    .sort((a: any, b: any) => b.value - a.value)
    .slice(0, 5);

  const pieRows = branchRows.slice(0, 6);
  const branchMax = Math.max(...branchRows.map((x: any) => x.value), 1);
  const paymentMax = Math.max(...paymentRows.map((x: any) => x.value), 1);
  const ordersMax = Math.max(...ordersRows.map((x: any) => x.value), 1);
  const monthlyMax = Math.max(...monthlyOrderRows.map((x: any) => x.value), 1);
  const funnelMax = Math.max(...funnelRows.map((x: any) => x.value), 1);
  const pieTotal = pieRows.reduce((acc: number, cur: any) => acc + cur.value, 0);
  const deliveryRows = delivList.slice(0, 8).map((item: any, index: number) => ({
    label: item?.deliveryPartner?.name ?? item?.partnerName ?? item?.name ?? `Partner ${index + 1}`,
    value: Number(item?.totalAmount ?? item?.total_amount ?? item?.amount ?? 0),
    color: chartPalette[index % chartPalette.length],
  }));
  const deliveryMax = Math.max(...deliveryRows.map((x: any) => x.value), 1);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
      <View style={ssv.bgOrbOne} pointerEvents="none" />
      <View style={ssv.bgOrbTwo} pointerEvents="none" />

      {/* Premium Stat Cards */}
      <View style={ssv.heroShell}>
        <View style={ssv.cardRow}>
          {statCards.map((sc, i) => {
            const Icon = SUMMARY_ICONS[i];
            const color = i === 4 ? '#ef4444' : '#0f766e';
            return (
              <View key={i} style={ssv.premCard}>
                <View style={ssv.premCardHdr}>
                  <View style={[ssv.premIconBox, { backgroundColor: `${color}12` }]}>
                    <Icon size={18} color={color} />
                  </View>
                  <View style={[ssv.premTrendPill, { backgroundColor: sc.trend.startsWith('+') ? '#dcfce7' : '#fee2e2' }]}>
                    <Activity size={10} color={sc.trend.startsWith('+') ? '#166534' : '#991b1b'} />
                    <Text style={[ssv.premTrendTxt, { color: sc.trend.startsWith('+') ? '#166534' : '#991b1b' }]}>{sc.trend}</Text>
                  </View>
                </View>
                <View style={ssv.premCardBody}>
                  <Text style={ssv.premCardVal}>{sc.value}</Text>
                  <Text style={ssv.premCardLabel}>{sc.label}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={ssv.section}>
        <View style={ssv.secHdr}>
          <Text style={ssv.secTitle}>Visual Performance Analytics</Text>
          <View style={ssv.secLine} />
        </View>

        <View style={ssv.gridBlock}>
          {/* Main 3D Charts */}
          <View style={ssv.mainChartCard}>
            <Text style={ssv.ccTitle}>Branch Sales Distribution</Text>
            <BarChart3D data={branchRows} chartWidth={useWindowDimensions().width - 64} height={200} />
          </View>

          <View style={ssv.sideChartBlock}>
             <View style={ssv.chartCard}>
                <Text style={ssv.ccTitle}>Revenue by Branch</Text>
                <DonutChart3D data={branchRows.slice(0, 6)} size={180} />
             </View>
             
             <View style={ssv.chartCard}>
                <Text style={ssv.ccTitle}>Payment Methods</Text>
                <DonutChart3D data={paymentRows.slice(0, 6)} size={180} />
             </View>
          </View>

          {/* Progress Section */}
          <View style={ssv.progressGrid}>
            <View style={ssv.chartCard}>
              <Text style={ssv.ccTitle}>Top Delivery Partners</Text>
              <View style={{ marginTop: 15 }}>
                {deliveryRows.length === 0 ? <Text style={ssv.emptyInline}>No data</Text> : deliveryRows.map((row: any, i: number) => (
                  <ProgressChart 
                    key={i} 
                    label={row.label} 
                    value={fmtCurrency(row.value)} 
                    ratio={(row.value / deliveryMax) * 100} 
                    color={row.color} 
                  />
                ))}
              </View>
            </View>

            <View style={ssv.chartCard}>
              <Text style={ssv.ccTitle}>Branch Order Volume</Text>
              <View style={{ marginTop: 15 }}>
                {ordersRows.length === 0 ? <Text style={ssv.emptyInline}>No data</Text> : ordersRows.map((row: any, i: number) => (
                  <ProgressChart 
                    key={i} 
                    label={row.label} 
                    value={String(row.value)} 
                    ratio={(row.value / ordersMax) * 100} 
                    color={row.color} 
                  />
                ))}
              </View>
            </View>
          </View>

          <View style={ssv.mainChartCard}>
            <Text style={ssv.ccTitle}>Monthly Order Trends</Text>
            <BarChart3D data={monthlyOrderRows} chartWidth={useWindowDimensions().width - 64} height={180} />
          </View>
        </View>
      </View>

      {(branchRows.length === 0 && paymentRows.length === 0) ? (
        <View style={ssv.emptyCard}><Text style={ssv.emptyInline}>No analytical data available for this range</Text></View>
      ) : null}
    </ScrollView>

  );
};
const ssv = StyleSheet.create({
  bgOrbOne:       { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(25,163,160,0.08)', top: -40, right: -70 },
  bgOrbTwo:       { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(35,127,127,0.06)', top: 260, left: -60 },
  heroShell:      { marginBottom: 20 },
  cardRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  premCard:       { flex: 1, minWidth: 160, backgroundColor: C.card, borderRadius: 16, padding: 16, justifyContent: 'space-between', borderWidth: 1, borderColor: '#e2eff2',
    ...Platform.select({ web: { boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }, ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 6 }, android: { elevation: 2 } })
  },
  premCardHdr:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  premIconBox:    { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  premTrendPill:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 12, gap: 4 },
  premTrendTxt:   { fontSize: 10, fontWeight: '800' },
  premCardBody:   { flexDirection: 'column' },
  premCardVal:    { fontSize: 18, fontWeight: '900', color: C.text, marginBottom: 2 },
  premCardLabel:  { fontSize: 11, color: C.textSec, fontWeight: '700', textTransform: 'uppercase', opacity: 0.7 },

  section:        { marginTop: 10 },
  secHdr:         { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  secTitle:       { fontSize: 15, fontWeight: '800', color: C.text, textTransform: 'uppercase', letterSpacing: 0.5 },
  secLine:        { flex: 1, height: 1, backgroundColor: C.border, opacity: 0.5 },
  
  gridBlock:      { gap: 16 },
  mainChartCard:  { backgroundColor: C.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#e2eff2',
    ...Platform.select({ web: { boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }, ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.04, shadowRadius: 12 }, android: { elevation: 3 } })
  },
  sideChartBlock: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  progressGrid:   { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  
  chartCard:      { flex: 1, minWidth: 280, backgroundColor: C.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#e2eff2',
    ...Platform.select({ web: { boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }, ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.04, shadowRadius: 12 }, android: { elevation: 3 } })
  },
  ccTitle:        { fontSize: 14, fontWeight: '800', color: '#153f43', marginBottom: 16 },
  emptyInline:    { color: C.textMut, fontSize: 13, textAlign: 'center', marginTop: 20, fontStyle: 'italic' },
  emptyCard:      { backgroundColor: C.card, borderRadius: 16, padding: 40, alignItems: 'center', marginTop: 20, borderWidth: 1, borderColor: C.border },
});


// ─── Profit & Loss View ───────────────────────────────────────────────────────
const PLReportView = ({ data, filterLabel }: { data: any; filterLabel?: string }) => {
  if (!data) return (
    <View style={plv.empty}><Text style={{ color: C.textMut, fontSize: 15 }}>No profit & loss data</Text></View>
  );
  const sale        = Number(data.totalSaleAmount     ?? data.totalSales    ?? 0);
  const purchase    = Number(data.totalPurchaseAmount ?? data.totalPurchase ?? 0);
  const grossProfit = Number(data.profit              ?? (sale - purchase));
  const expense     = Number(data.expense    ?? 0);
  const receivable  = Number(data.receivable ?? 0);
  const stockValue  = Number(data.availableStockValue ?? data.stockValue ?? 0);
  const payable     = Number(data.payable    ?? 0);
  const finalProfit = Number(data.finalProfit ?? 0);

  const rows = [
    { label: 'Sales (+)',           value: sale        },
    { label: 'Purchase (−)',        value: purchase    },
    { label: 'Gross Profit',        value: grossProfit, sep: true },
    { label: 'Expense (−)',         value: expense     },
    { label: 'Receivable (+)',      value: receivable  },
    { label: 'Available Stock (+)', value: stockValue  },
    { label: 'Payable (−)',         value: payable     },
    { label: 'Final Profit',        value: finalProfit, sep: true },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {filterLabel ? <Text style={plv.filterLbl}>{filterLabel}</Text> : null}
      <View style={plv.card}>
        <LinearGradient colors={[C.primary + '18', '#fff']}
          start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={plv.cardHdr}>
          <Text style={plv.cardHdrTitle}>Detailed Breakdown</Text>
        </LinearGradient>
        <View style={plv.div} />
        {rows.map((r, i) => (
          <React.Fragment key={i}>
            <View style={plv.row}>
              <Text style={[plv.rowLabel, r.label === 'Final Profit' && { fontWeight: '700', color: C.primary }]}>
                {r.label}
              </Text>
              <Text style={[plv.rowVal,
                r.label === 'Final Profit' && { fontWeight: '800', color: r.value >= 0 ? C.success : C.danger }]}>
                {fmtCurrency(r.value)}
              </Text>
            </View>
            {r.sep && <View style={plv.div} />}
          </React.Fragment>
        ))}
      </View>
    </ScrollView>
  );
};
const plv = StyleSheet.create({
  empty:       { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  filterLbl:   { fontSize: 13, color: C.textSec, marginBottom: 14, fontWeight: '500' },
  card:        { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  cardHdr:     { paddingHorizontal: 20, paddingVertical: 16 },
  cardHdrTitle:{ fontSize: 16, fontWeight: '700', color: C.text },
  div:         { height: 1, backgroundColor: C.border },
  row:         { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  rowLabel:    { fontSize: 14, color: C.textSec, fontWeight: '500' },
  rowVal:      { fontSize: 15, color: C.text, fontWeight: '600' },
});

// ─── Analytics View ───────────────────────────────────────────────────────────
const AnalyticsView = ({ data, branchLabel, dateLabel, filters }: {
  data: any[]; branchLabel?: string; dateLabel?: string; filters?: FilterState;
}) => {
  const [activeTab, setActiveTab] = useState<'sales' | 'ingredients'>('sales');
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [ingLoading, setIngLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [ingSearch, setIngSearch] = useState('');

  useEffect(() => {
    if (activeTab !== 'ingredients') return;
    (async () => {
      setIngLoading(true);
      try {
        const params: any = {};
        if (filters?.fromDate) params.startDate = filters.fromDate;
        if (filters?.toDate) params.toDate = filters.toDate;
        if (filters?.branch_id) params.branch_id = filters.branch_id;
        const res = await apiService.get('/analytics/required-ingredients', { params });
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setIngredients(list);
      } catch (_) { setIngredients([]); }
      finally { setIngLoading(false); }
    })();
  }, [activeTab, filters?.fromDate, filters?.toDate, filters?.branch_id]);

  const totalSold = useMemo(() => data.reduce((s, it) => s + Number(it.totalSold ?? it.count ?? 0), 0), [data]);
  const topItem = data[0];

  const filteredIngredients = useMemo(() => {
    if (!ingSearch.trim()) return ingredients;
    const q = ingSearch.toLowerCase();
    return ingredients.filter((it: any) => it.productName?.toLowerCase().includes(q));
  }, [ingredients, ingSearch]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
      {/* Header Info */}
      {(branchLabel || dateLabel) && (
        <View style={anv.headerBar}>
          {branchLabel ? <View style={anv.chip}><Text style={anv.chipTxt}>📍 {branchLabel}</Text></View> : null}
          {dateLabel   ? <View style={anv.chip}><Text style={anv.chipTxt}>📅 {dateLabel}</Text></View> : null}
        </View>
      )}

      {/* Summary Cards */}
      <View style={anv.summaryRow}>
        <View style={[anv.summaryCard, { backgroundColor: '#eef9f8' }]}>  
          <Text style={anv.summaryLabel}>Total Items Sold</Text>
          <Text style={[anv.summaryValue, { color: C.primary }]}>{totalSold}</Text>
        </View>
        <View style={[anv.summaryCard, { backgroundColor: '#f0f0ff' }]}>  
          <Text style={anv.summaryLabel}>Menu Items</Text>
          <Text style={[anv.summaryValue, { color: '#6366f1' }]}>{data.length}</Text>
        </View>
        <View style={[anv.summaryCard, { backgroundColor: '#fef9ee' }]}>  
          <Text style={anv.summaryLabel}>Top Seller</Text>
          <Text style={[anv.summaryValue, { color: '#d97706', fontSize: 15 }]} numberOfLines={1}>
            {topItem?.menu?.name ?? topItem?.menuModel?.name ?? '—'}
          </Text>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={anv.tabBar}>
        <TouchableOpacity
          style={[anv.tab, activeTab === 'sales' && anv.tabActive]}
          onPress={() => setActiveTab('sales')}
        >
          <Text style={[anv.tabTxt, activeTab === 'sales' && anv.tabTxtActive]}>📊 Sales Analytics</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[anv.tab, activeTab === 'ingredients' && anv.tabActive]}
          onPress={() => setActiveTab('ingredients')}
        >
          <Text style={[anv.tabTxt, activeTab === 'ingredients' && anv.tabTxtActive]}>🧾 Required Ingredients</Text>
        </TouchableOpacity>
      </View>

      {/* ─ Sales Tab ─ */}
      {activeTab === 'sales' && (
        data.length === 0
          ? <View style={dts.empty}><Text style={dts.emptyTxt}>No analytics data</Text></View>
          : <View style={anv.grid}>
              {data.map((item: any, i: number) => {
                const sold = Number(item.totalSold ?? item.count ?? 0);
                const maxSold = Number(data[0]?.totalSold ?? data[0]?.count ?? 1);
                const pct = maxSold > 0 ? (sold / maxSold) : 0;
                return (
                  <View key={i} style={anv.card}>
                    <View style={anv.cardTop}>
                      <View style={anv.rankBadge}>
                        <Text style={anv.rankTxt}>#{i + 1}</Text>
                      </View>
                      <Text style={anv.soldBig}>{sold}</Text>
                    </View>
                    <Text style={anv.name} numberOfLines={2}>
                      {item.menu?.name ?? item.menuModel?.name ?? item.name ?? `Item ${i + 1}`}
                    </Text>
                    <View style={anv.barBg}>
                      <View style={[anv.barFill, { width: `${Math.max(pct * 100, 8)}%` }]} />
                    </View>
                  </View>
                );
              })}
            </View>
      )}

      {/* ─ Ingredients Tab ─ */}
      {activeTab === 'ingredients' && (
        ingLoading ? (
          <View style={{ padding: 50, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={{ marginTop: 12, color: C.textSec, fontSize: 13 }}>Calculating requirements…</Text>
          </View>
        ) : filteredIngredients.length === 0 && !ingSearch ? (
          <View style={dts.empty}><Text style={dts.emptyTxt}>No ingredient data available</Text></View>
        ) : (
          <View style={{ paddingHorizontal: 16 }}>
            {/* Search */}
            <View style={anv.ingSearchWrap}>
              <Search size={16} color={C.textMut} />
              <TextInput
                style={anv.ingSearchInput}
                placeholder="Search ingredients…"
                placeholderTextColor={C.textMut}
                value={ingSearch}
                onChangeText={setIngSearch}
              />
            </View>
            {/* Count */}
            <Text style={anv.ingCount}>{filteredIngredients.length} ingredient{filteredIngredients.length !== 1 ? 's' : ''} required</Text>
            {/* List */}
            {filteredIngredients.map((ing: any, i: number) => {
              const isExpanded = expandedId === ing.productId;
              return (
                <TouchableOpacity
                  key={ing.productId ?? i}
                  style={anv.ingCard}
                  onPress={() => setExpandedId(isExpanded ? null : ing.productId)}
                  activeOpacity={0.7}
                >
                  <View style={anv.ingHeader}>
                    <View style={anv.ingNumBadge}>
                      <Text style={anv.ingNumTxt}>{i + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={anv.ingName}>{ing.productName}</Text>
                      <Text style={anv.ingUnit}>{ing.unit}</Text>
                    </View>
                    <View style={anv.ingQtyWrap}>
                      <Text style={anv.ingQtyVal}>{Number(ing.totalRequired ?? 0).toFixed(2)}</Text>
                      <Text style={anv.ingQtyUnit}>{ing.unit}</Text>
                    </View>
                    <ChevronDown
                      size={16}
                      color={C.textMut}
                      style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }], marginLeft: 8 }}
                    />
                  </View>
                  {isExpanded && ing.breakdown?.length > 0 && (
                    <View style={anv.ingBreakdown}>
                      <View style={anv.bkHeader}>
                        <Text style={[anv.bkCell, { flex: 2 }]}>Menu Item</Text>
                        <Text style={anv.bkCell}>Qty/Unit</Text>
                        <Text style={anv.bkCell}>Sold</Text>
                        <Text style={[anv.bkCell, { fontWeight: '700' }]}>Total</Text>
                      </View>
                      {ing.breakdown.map((bk: any, j: number) => (
                        <View key={j} style={[anv.bkRow, j % 2 === 0 && { backgroundColor: '#f8fbfc' }]}>
                          <Text style={[anv.bkVal, { flex: 2 }]} numberOfLines={1}>{bk.menuName}</Text>
                          <Text style={anv.bkVal}>{Number(bk.quantityPerUnit).toFixed(2)}</Text>
                          <Text style={anv.bkVal}>{bk.unitsSold}</Text>
                          <Text style={[anv.bkVal, { fontWeight: '700', color: C.primary }]}>{Number(bk.subtotal).toFixed(2)}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )
      )}
    </ScrollView>
  );
};

const anv = StyleSheet.create({
  // Header
  headerBar:   { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 16, flexWrap: 'wrap' },
  chip:        { backgroundColor: '#f0f7f8', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  chipTxt:     { fontSize: 12, color: C.textSec, fontWeight: '500' },
  // Summary
  summaryRow:  { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 16 },
  summaryCard: { flex: 1, borderRadius: 14, padding: 14, minWidth: 100 },
  summaryLabel:{ fontSize: 11, color: C.textSec, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  summaryValue:{ fontSize: 22, fontWeight: '800' },
  // Tabs
  tabBar:      { flexDirection: 'row', marginHorizontal: 16, marginTop: 20, backgroundColor: '#f1f5f7', borderRadius: 12, padding: 4 },
  tab:         { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive:   { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  tabTxt:      { fontSize: 13, fontWeight: '600', color: C.textMut },
  tabTxtActive:{ color: C.primary },
  // Sales grid
  grid:        { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16 },
  card:        { width: '22%', minWidth: 160, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#eef2f4' },
  cardTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  rankBadge:   { backgroundColor: '#eef9f8', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  rankTxt:     { fontSize: 11, fontWeight: '700', color: C.primary },
  soldBig:     { fontSize: 20, fontWeight: '800', color: C.text },
  name:        { fontSize: 13, fontWeight: '600', color: C.text, marginBottom: 10, lineHeight: 18 },
  barBg:       { height: 5, backgroundColor: '#eef2f4', borderRadius: 3, overflow: 'hidden' },
  barFill:     { height: 5, backgroundColor: C.primary, borderRadius: 3 },
  // Ingredients
  ingSearchWrap:{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f8fa', borderRadius: 10, paddingHorizontal: 12, paddingVertical: Platform.OS === 'web' ? 10 : 8, marginBottom: 12, marginTop: 4, gap: 8 },
  ingSearchInput:{ flex: 1, fontSize: 14, color: C.text, padding: 0, outlineStyle: 'none' as any },
  ingCount:    { fontSize: 12, color: C.textMut, marginBottom: 12, fontWeight: '500' },
  ingCard:     { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#eef2f4', marginBottom: 10, overflow: 'hidden' },
  ingHeader:   { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  ingNumBadge: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#eef9f8', alignItems: 'center', justifyContent: 'center' },
  ingNumTxt:   { fontSize: 12, fontWeight: '700', color: C.primary },
  ingName:     { fontSize: 14, fontWeight: '700', color: C.text },
  ingUnit:     { fontSize: 11, color: C.textMut, marginTop: 2 },
  ingQtyWrap:  { alignItems: 'flex-end' },
  ingQtyVal:   { fontSize: 18, fontWeight: '800', color: C.primary },
  ingQtyUnit:  { fontSize: 10, color: C.textSec, marginTop: 1, fontWeight: '500' },
  ingBreakdown:{ borderTopWidth: 1, borderTopColor: '#eef2f4', paddingHorizontal: 14, paddingBottom: 10 },
  bkHeader:    { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eef2f4' },
  bkCell:      { flex: 1, fontSize: 10, color: C.textMut, fontWeight: '600', textTransform: 'uppercase' },
  bkRow:       { flexDirection: 'row', paddingVertical: 8, borderRadius: 6 },
  bkVal:       { flex: 1, fontSize: 12, color: C.text },
});


// ─── Advanced Analytics View (Comprehensive) ─────────────────────────────────
const AdvancedAnalyticsView = ({ data, branchLabel, dateLabel, filters }: any) => {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;

  const [activeSection, setActiveSection] = useState<'overview' | 'ingredients'>('overview');
  const [expandedMenuId, setExpandedMenuId] = useState<string | null>(null);
  const [expandedIngId, setExpandedIngId] = useState<string | null>(null);
  const [detailed, setDetailed] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [menuSearch, setMenuSearch] = useState('');
  const [ingSearch, setIngSearch] = useState('');

  useEffect(() => {
    (async () => {
      setDetailLoading(true);
      try {
        const params: any = {};
        if (filters?.fromDate) params.startDate = filters.fromDate;
        if (filters?.toDate) params.toDate = filters.toDate;
        if (filters?.branch_id) params.branch_id = filters.branch_id;
        const res = await apiService.get('/analytics/sale/detailed', { params });
        const payload = res?.data ?? res ?? {};
        setDetailed(payload);
      } catch (_) {
        setDetailed(null);
      } finally {
        setDetailLoading(false);
      }
    })();
  }, [filters?.fromDate, filters?.toDate, filters?.branch_id]);

  const summary = detailed?.summary ?? { totalItemsSold: 0, totalMenuItems: 0, totalUniqueIngredients: 0 };
  const menuBreakdown: any[] = detailed?.menuBreakdown ?? [];
  const ingredientTotals: any[] = detailed?.ingredientTotals ?? [];

  const filteredMenu = useMemo(() => {
    if (!menuSearch.trim()) return menuBreakdown;
    const q = menuSearch.toLowerCase();
    return menuBreakdown.filter((m: any) => m.menuName?.toLowerCase().includes(q));
  }, [menuBreakdown, menuSearch]);

  const filteredIngredients = useMemo(() => {
    if (!ingSearch.trim()) return ingredientTotals;
    const q = ingSearch.toLowerCase();
    return ingredientTotals.filter((i: any) => i.productName?.toLowerCase().includes(q));
  }, [ingredientTotals, ingSearch]);

  if (detailLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 60 }}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={{ marginTop: 14, color: C.textSec, fontSize: 14 }}>Loading analytics…</Text>
      </View>
    );
  }

  const fmtNum = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
      {/* ── Header Chips ── */}
      {(branchLabel || dateLabel) && (
        <View style={adv.headerChips}>
          {branchLabel ? <View style={adv.chip}><Text style={adv.chipTxt}>📍 {branchLabel}</Text></View> : null}
          {dateLabel ? <View style={adv.chip}><Text style={adv.chipTxt}>📅 {dateLabel}</Text></View> : null}
        </View>
      )}

      {/* ── Summary Cards ── */}
      <View style={adv.summaryRow}>
        <View style={[adv.summaryCard, { backgroundColor: '#eef9f8' }]}>
          <ShoppingCart size={18} color={C.primary} />
          <Text style={adv.summaryNum}>{summary.totalItemsSold}</Text>
          <Text style={adv.summaryLabel}>Total Sold</Text>
        </View>
        <View style={[adv.summaryCard, { backgroundColor: '#f0f0ff' }]}>
          <Receipt size={18} color="#6366f1" />
          <Text style={[adv.summaryNum, { color: '#6366f1' }]}>{summary.totalMenuItems}</Text>
          <Text style={adv.summaryLabel}>Menu Items</Text>
        </View>
        <View style={[adv.summaryCard, { backgroundColor: '#fef9ee' }]}>
          <TrendingUp size={18} color="#d97706" />
          <Text style={[adv.summaryNum, { color: '#d97706' }]}>{summary.totalUniqueIngredients}</Text>
          <Text style={adv.summaryLabel}>Ingredients</Text>
        </View>
      </View>

      {/* ── Section Tabs ── */}
      <View style={adv.tabBar}>
        <TouchableOpacity style={[adv.tab, activeSection === 'overview' && adv.tabOn]} onPress={() => setActiveSection('overview')}>
          <Text style={[adv.tabTxt, activeSection === 'overview' && adv.tabTxtOn]}>🍽️  Menu Items & Recipes</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[adv.tab, activeSection === 'ingredients' && adv.tabOn]} onPress={() => setActiveSection('ingredients')}>
          <Text style={[adv.tabTxt, activeSection === 'ingredients' && adv.tabTxtOn]}>🧾  Ingredient Requirements</Text>
        </TouchableOpacity>
      </View>

      {/* ═══════════════ OVERVIEW TAB ═══════════════ */}
      {activeSection === 'overview' && (
        <View style={{ paddingHorizontal: 16 }}>
          {/* Search */}
          <View style={adv.searchBar}>
            <Search size={16} color={C.textMut} />
            <TextInput
              style={adv.searchInput}
              placeholder="Search menu items…"
              placeholderTextColor={C.textMut}
              value={menuSearch}
              onChangeText={setMenuSearch}
            />
          </View>

          <Text style={adv.countLabel}>{filteredMenu.length} menu item{filteredMenu.length !== 1 ? 's' : ''} sold</Text>

          {filteredMenu.length === 0
            ? <View style={{ padding: 40, alignItems: 'center' }}><Text style={{ color: C.textMut }}>No menu items found</Text></View>
            : filteredMenu.map((menu: any, idx: number) => {
                const isExpanded = expandedMenuId === menu.menuId;
                const maxSold = menuBreakdown[0]?.totalSold || 1;
                const pct = Math.max((menu.totalSold / maxSold) * 100, 6);

                return (
                  <TouchableOpacity
                    key={menu.menuId}
                    style={adv.menuCard}
                    onPress={() => setExpandedMenuId(isExpanded ? null : menu.menuId)}
                    activeOpacity={0.8}
                  >
                    {/* ── Menu Header Row ── */}
                    <View style={adv.menuHeader}>
                      <View style={adv.menuRank}>
                        <Text style={adv.menuRankTxt}>{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={adv.menuName}>{menu.menuName}</Text>
                        <View style={adv.menuMeta}>
                          <Text style={adv.menuMetaTxt}>{menu.ingredientCount} ingredient{menu.ingredientCount !== 1 ? 's' : ''}</Text>
                        </View>
                      </View>
                      <View style={adv.menuSoldWrap}>
                        <Text style={adv.menuSoldVal}>{menu.totalSold}</Text>
                        <Text style={adv.menuSoldLabel}>sold</Text>
                      </View>
                      <ChevronDown
                        size={18} color={C.textMut}
                        style={{ marginLeft: 8, transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}
                      />
                    </View>

                    {/* ── Sales Bar ── */}
                    <View style={adv.menuBarBg}>
                      <View style={[adv.menuBarFill, { width: `${pct}%` }]} />
                    </View>

                    {/* ── Expanded: Recipe Ingredients ── */}
                    {isExpanded && (
                      <View style={adv.recipeSection}>
                        <Text style={adv.recipeTitle}>📋 Recipe Ingredients</Text>
                        {menu.ingredients.length === 0 ? (
                          <Text style={adv.recipeEmpty}>No ingredients defined for this item</Text>
                        ) : (
                          <>
                            {/* Table Header */}
                            <View style={adv.recipeHeaderRow}>
                              <Text style={[adv.recipeHCell, { flex: 2.5 }]}>Ingredient</Text>
                              <Text style={adv.recipeHCell}>Per Unit</Text>
                              <Text style={adv.recipeHCell}>×  Sold</Text>
                              <Text style={[adv.recipeHCell, { fontWeight: '700' }]}>Total Req.</Text>
                            </View>
                            {/* Rows */}
                            {menu.ingredients.map((ing: any, j: number) => (
                              <View key={j} style={[adv.recipeRow, j % 2 === 0 && { backgroundColor: '#f8fbfc' }]}>
                                <View style={[{ flex: 2.5 }, adv.recipeRowInner]}>
                                  <View style={adv.ingDot} />
                                  <View>
                                    <Text style={adv.recipeName}>{ing.productName}</Text>
                                    <Text style={adv.recipeUnit}>{ing.unit}</Text>
                                  </View>
                                </View>
                                <Text style={adv.recipeVal}>{Number(ing.quantityPerUnit).toFixed(2)}</Text>
                                <Text style={adv.recipeVal}>× {menu.totalSold}</Text>
                                <Text style={[adv.recipeVal, { fontWeight: '700', color: C.primary }]}>
                                  {Number(ing.totalRequired).toFixed(2)}
                                </Text>
                              </View>
                            ))}
                            {/* Summary Footer */}
                            <View style={adv.recipeSummary}>
                              <Text style={adv.recipeSummaryTxt}>
                                Total: {menu.ingredients.length} ingredients for {menu.totalSold} orders
                              </Text>
                            </View>
                          </>
                        )}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
          }
        </View>
      )}

      {/* ═══════════════ INGREDIENTS TAB ═══════════════ */}
      {activeSection === 'ingredients' && (
        <View style={{ paddingHorizontal: 16 }}>
          {/* Search */}
          <View style={adv.searchBar}>
            <Search size={16} color={C.textMut} />
            <TextInput
              style={adv.searchInput}
              placeholder="Search ingredients…"
              placeholderTextColor={C.textMut}
              value={ingSearch}
              onChangeText={setIngSearch}
            />
          </View>

          <Text style={adv.countLabel}>
            {filteredIngredients.length} ingredient{filteredIngredients.length !== 1 ? 's' : ''} required across all orders
          </Text>

          {filteredIngredients.length === 0
            ? <View style={{ padding: 40, alignItems: 'center' }}><Text style={{ color: C.textMut }}>No ingredients found</Text></View>
            : filteredIngredients.map((ing: any, idx: number) => {
                const isExpanded = expandedIngId === ing.productId;
                const maxReq = ingredientTotals[0]?.totalRequired || 1;
                const pct = Math.max((ing.totalRequired / maxReq) * 100, 6);

                return (
                  <TouchableOpacity
                    key={ing.productId}
                    style={adv.ingCard}
                    onPress={() => setExpandedIngId(isExpanded ? null : ing.productId)}
                    activeOpacity={0.8}
                  >
                    <View style={adv.ingHeader}>
                      <View style={adv.ingBadge}>
                        <Text style={adv.ingBadgeTxt}>{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={adv.ingName}>{ing.productName}</Text>
                        <Text style={adv.ingUnitLabel}>
                          Used in {ing.usedIn?.length ?? 0} menu item{(ing.usedIn?.length ?? 0) !== 1 ? 's' : ''}
                        </Text>
                      </View>
                      <View style={adv.ingTotal}>
                        <Text style={adv.ingTotalVal}>{Number(ing.totalRequired).toFixed(2)}</Text>
                        <Text style={adv.ingTotalUnit}>{ing.unit}</Text>
                      </View>
                      <ChevronDown
                        size={16} color={C.textMut}
                        style={{ marginLeft: 8, transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}
                      />
                    </View>

                    {/* Progress bar */}
                    <View style={adv.ingBarBg}>
                      <View style={[adv.ingBarFill, { width: `${pct}%` }]} />
                    </View>

                    {/* Expanded: which menu items use this ingredient */}
                    {isExpanded && ing.usedIn?.length > 0 && (
                      <View style={adv.ingDetail}>
                        <View style={adv.ingDetailHeader}>
                          <Text style={[adv.ingDetailHCell, { flex: 2 }]}>Menu Item</Text>
                          <Text style={adv.ingDetailHCell}>Qty/Unit</Text>
                          <Text style={adv.ingDetailHCell}>Orders</Text>
                          <Text style={[adv.ingDetailHCell, { fontWeight: '700' }]}>Subtotal</Text>
                        </View>
                        {ing.usedIn.map((u: any, j: number) => (
                          <View key={j} style={[adv.ingDetailRow, j % 2 === 0 && { backgroundColor: '#f8fbfc' }]}>
                            <Text style={[adv.ingDetailVal, { flex: 2 }]} numberOfLines={1}>{u.menuName}</Text>
                            <Text style={adv.ingDetailVal}>{Number(u.quantityPerUnit).toFixed(2)}</Text>
                            <Text style={adv.ingDetailVal}>{u.unitsSold}</Text>
                            <Text style={[adv.ingDetailVal, { fontWeight: '700', color: C.primary }]}>{Number(u.subtotal).toFixed(2)}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
          }
        </View>
      )}
    </ScrollView>
  );
};

const adv = StyleSheet.create({
  // Header
  headerChips: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 16, flexWrap: 'wrap' },
  chip:        { backgroundColor: '#f0f7f8', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  chipTxt:     { fontSize: 12, color: C.textSec, fontWeight: '500' },
  // Summary
  summaryRow:  { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 16 },
  summaryCard: { flex: 1, borderRadius: 16, padding: 16, alignItems: 'center', gap: 6 },
  summaryNum:  { fontSize: 24, fontWeight: '900', color: C.primary },
  summaryLabel:{ fontSize: 11, color: C.textSec, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  // Tabs
  tabBar:      { flexDirection: 'row', marginHorizontal: 16, marginTop: 20, marginBottom: 16, backgroundColor: '#f1f5f7', borderRadius: 12, padding: 4 },
  tab:         { flex: 1, paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  tabOn:       { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  tabTxt:      { fontSize: 13, fontWeight: '600', color: C.textMut },
  tabTxtOn:    { color: C.primary },
  // Search
  searchBar:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f8fa', borderRadius: 12, paddingHorizontal: 14, paddingVertical: Platform.OS === 'web' ? 10 : 8, marginBottom: 10, gap: 10 },
  searchInput: { flex: 1, fontSize: 14, color: C.text, padding: 0, outlineStyle: 'none' as any },
  countLabel:  { fontSize: 12, color: C.textMut, marginBottom: 14, fontWeight: '500' },
  // ─ Menu Cards ─
  menuCard:    { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eef2f4', marginBottom: 12, overflow: 'hidden' },
  menuHeader:  { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  menuRank:    { width: 34, height: 34, borderRadius: 10, backgroundColor: '#eef9f8', alignItems: 'center', justifyContent: 'center' },
  menuRankTxt: { fontSize: 13, fontWeight: '800', color: C.primary },
  menuName:    { fontSize: 15, fontWeight: '700', color: C.text },
  menuMeta:    { flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 6 },
  menuMetaTxt: { fontSize: 11, color: C.textMut },
  menuSoldWrap:{ alignItems: 'flex-end' },
  menuSoldVal: { fontSize: 22, fontWeight: '900', color: C.text },
  menuSoldLabel:{ fontSize: 10, color: C.textSec, fontWeight: '500' },
  menuBarBg:   { height: 4, backgroundColor: '#eef2f4', marginHorizontal: 16, marginBottom: 14, borderRadius: 2, overflow: 'hidden' },
  menuBarFill: { height: 4, backgroundColor: C.primary, borderRadius: 2 },
  // ─ Recipe (expanded) ─
  recipeSection:   { borderTopWidth: 1, borderTopColor: '#eef2f4', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  recipeTitle:     { fontSize: 13, fontWeight: '700', color: C.text, marginBottom: 12 },
  recipeEmpty:     { fontSize: 12, color: C.textMut, fontStyle: 'italic', paddingBottom: 8 },
  recipeHeaderRow: { flexDirection: 'row', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#eef2f4' },
  recipeHCell:     { flex: 1, fontSize: 10, color: C.textMut, fontWeight: '600', textTransform: 'uppercase' },
  recipeRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderRadius: 6 },
  recipeRowInner:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ingDot:          { width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  recipeName:      { fontSize: 13, fontWeight: '600', color: C.text },
  recipeUnit:      { fontSize: 10, color: C.textMut, marginTop: 1 },
  recipeVal:       { flex: 1, fontSize: 12, color: C.text },
  recipeSummary:   { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#eef2f4' },
  recipeSummaryTxt:{ fontSize: 11, color: C.textSec, fontWeight: '600' },
  // ─ Ingredient Cards ─
  ingCard:       { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eef2f4', marginBottom: 12, overflow: 'hidden' },
  ingHeader:     { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  ingBadge:      { width: 32, height: 32, borderRadius: 10, backgroundColor: '#f0f0ff', alignItems: 'center', justifyContent: 'center' },
  ingBadgeTxt:   { fontSize: 12, fontWeight: '800', color: '#6366f1' },
  ingName:       { fontSize: 14, fontWeight: '700', color: C.text },
  ingUnitLabel:  { fontSize: 11, color: C.textMut, marginTop: 2 },
  ingTotal:      { alignItems: 'flex-end' },
  ingTotalVal:   { fontSize: 20, fontWeight: '900', color: C.primary },
  ingTotalUnit:  { fontSize: 10, color: C.textSec, fontWeight: '500', marginTop: 1 },
  ingBarBg:      { height: 4, backgroundColor: '#eef2f4', marginHorizontal: 14, marginBottom: 12, borderRadius: 2, overflow: 'hidden' },
  ingBarFill:    { height: 4, backgroundColor: '#6366f1', borderRadius: 2 },
  // ─ Ingredient detail (expanded) ─
  ingDetail:       { borderTopWidth: 1, borderTopColor: '#eef2f4', paddingHorizontal: 14, paddingBottom: 10 },
  ingDetailHeader: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eef2f4' },
  ingDetailHCell:  { flex: 1, fontSize: 10, color: C.textMut, fontWeight: '600', textTransform: 'uppercase' },
  ingDetailRow:    { flexDirection: 'row', paddingVertical: 8, borderRadius: 6 },
  ingDetailVal:    { flex: 1, fontSize: 12, color: C.text },
});

// ─── Ledger View ──────────────────────────────────────────────────────────────
const LedgerView = () => {
  const [accounts,   setAccounts]   = useState<PickerItem[]>([]);
  const [acLoading,  setAcLoading]  = useState(true);
  const [selected,   setSelected]   = useState<PickerItem | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [txns,       setTxns]       = useState<any[]>([]);
  const [balance,    setBalance]    = useState<number | null>(null);
  const [loading,    setLoading]    = useState(false);
  const [page,       setPage]       = useState(1);
  const pageSize = 10;

  useEffect(() => {
    (async () => {
      setAcLoading(true);
      try {
        const r   = await apiService.get('/accounts/chart', { params: { isAll: true } });
        const lst = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
        setAccounts(lst.map((a: any) => ({
          id:   a.id || a._id,
          name: `${a.name ?? ''} – ${a.code ?? ''} / Ac`,
        })));      } catch (_) {}
      finally { setAcLoading(false); }
    })();
  }, []);

  const handleSelect = useCallback(async (item: PickerItem) => {
    setSelected(item); setLoading(true); setTxns([]); setBalance(null); setPage(1);
    try {
      const r       = await apiService.get('/accounts/ledger', { params: { account_id: item.id, isAll: true } });
      const payload = r?.data ?? r ?? {};
      setBalance(Number(payload.balance ?? payload.closingBalance ?? 0));
      const lst = Array.isArray(payload.transactionList)  ? payload.transactionList
                : Array.isArray(payload.data)             ? payload.data
                : Array.isArray(payload.transactions)     ? payload.transactions
                : [];
      setTxns(lst);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  const paged = useMemo(() =>
    txns.slice((page - 1) * pageSize, page * pageSize), [txns, page]);

  return (
    <View style={{ flex: 1 }}>
      <View style={ldv.topBar}>
        <TouchableOpacity style={ldv.acBtn} onPress={() => setShowPicker(true)} disabled={acLoading}>
          {acLoading
            ? <ActivityIndicator size="small" color={C.primary} />
            : <>
                <Text style={[ldv.acBtnTxt, !selected && { color: C.textMut }]} numberOfLines={1}>
                  {selected?.name ?? 'Select Account…'}
                </Text>
                <ChevronDown size={16} color={C.textSec} />
              </>}
        </TouchableOpacity>
        {balance !== null && (
          <View style={ldv.balBadge}>
            <Text style={ldv.balLabel}>Balance</Text>
            <Text style={ldv.balVal}>{fmtCurrency(balance)}</Text>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {loading
          ? <ActivityIndicator size="large" color={C.primary} style={{ marginTop: 50 }} />
          : !selected
            ? <View style={[dts.empty, { paddingTop: 60 }]}>
                <Text style={dts.emptyTxt}>Select an account to view transactions</Text>
              </View>
            : <DataTable
                data={paged}
                columns={[
                  { key: 'createdAt',  label: 'Date',        type: 'date',          width: 120 },
                  { key: 'toAccount',  label: 'Transaction', type: 'account-label', width: 180 },
                  { key: 'debit',      label: 'Debit',       type: 'currency',      width: 130 },
                  { key: 'credit',     label: 'Credit',      type: 'currency',      width: 130 },
                  { key: 'note',       label: 'Note',                               width: 180 },
                ]}
                totalItems={txns.length} currentPage={page} pageSize={pageSize}
                onPageChange={setPage} startIndex={(page - 1) * pageSize}
              />
        }
      </ScrollView>

      <PickerSheet visible={showPicker} onClose={() => setShowPicker(false)}
        title="Select Account" items={accounts} selectedId={selected?.id} onSelect={handleSelect} />
    </View>
  );
};
const ldv = StyleSheet.create({
  topBar:   { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  acBtn:    { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: C.bg },
  acBtnTxt: { fontSize: 14, color: C.text, fontWeight: '500', flex: 1, marginRight: 6 },
  balBadge: { backgroundColor: C.primary + '15', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: C.primary + '40' },
  balLabel: { fontSize: 11, color: C.primary, fontWeight: '600', textTransform: 'uppercase' },
  balVal:   { fontSize: 15, fontWeight: '800', color: C.primary },
});

// ─── Account Type Tab View ────────────────────────────────────────────────────
const AccountTypeTabView = ({ columns }: { columns: ColDef[] }) => {
  const [activeTab, setActiveTab] = useState<'type' | 'subtype'>('type');
  const [typeData, setTypeData]       = useState<any[]>([]);
  const [subtypeData, setSubtypeData] = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [page, setPage]               = useState(1);
  const pageSize = 10;

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [r1, r2] = await Promise.all([
          apiService.get('/accounts/type'),
          apiService.get('/accounts/sub-type'),
        ]);
        const norm = (r: any): any[] =>
          Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
        setTypeData(norm(r1));
        setSubtypeData(norm(r2));
      } catch (_) {}
      finally { setLoading(false); }
    })();
  }, []);

  const activeCols: ColDef[] = activeTab === 'type'
    ? columns
    : columns.filter(c => c.key !== '__actions');
  const data  = activeTab === 'type' ? typeData : subtypeData;
  const paged = data.slice((page - 1) * pageSize, page * pageSize);

  return (
    <View style={{ flex: 1 }}>
      <View style={atv.bar}>
        {(['type', 'subtype'] as const).map(tab => (
          <TouchableOpacity key={tab}
            style={[atv.tab, activeTab === tab && atv.tabOn]}
            onPress={() => { setActiveTab(tab); setPage(1); }}>
            <Text style={[atv.tabTxt, activeTab === tab && atv.tabTxtOn]}>
              {tab === 'type' ? 'Type' : 'SubType'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading ? (
        <ActivityIndicator size="large" color={C.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <DataTable
            data={paged}
            columns={activeCols}
            showSrNo
            totalItems={data.length}
            currentPage={page}
            pageSize={pageSize}
            onPageChange={p => setPage(p)}
            startIndex={(page - 1) * pageSize}
          />
        </ScrollView>
      )}
    </View>
  );
};
const atv = StyleSheet.create({
  bar:      { flexDirection: 'row', paddingHorizontal: 16, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  tab:      { paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent', marginRight: 4 },
  tabOn:    { borderBottomColor: C.primary },
  tabTxt:   { fontSize: 14, fontWeight: '600', color: C.textSec },
  tabTxtOn: { color: C.primary },
});

// ─── Main ReportsViewer ───────────────────────────────────────────────────────
export function ReportsViewer({ moduleCode }: { moduleCode: string }) {
  const cfg = REPORT_MODULES[String(moduleCode)] ?? REPORT_MODULES.sales_summary_report;

  const [data,        setData]        = useState<any[]>([]);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [filters,    setFilters]    = useState<FilterState>({});
  const [filterOpen, setFilterOpen] = useState(false);

  const [selectedOrder,  setSelectedOrder]  = useState<any>(null);
  const [invoiceVisible, setInvoiceVisible] = useState(false);

  const handleRowAction = useCallback(async (item: any) => {
    if (cfg.endpoint === '/counter/order') {
      try {
        const r = await apiService.get(`/counter/order/${item.id ?? item._id}`);
        setSelectedOrder(r?.data ?? r ?? item);
      } catch (_) { setSelectedOrder(item); }
    } else {
      setSelectedOrder(item);
    }
    setInvoiceVisible(true);
  }, [cfg.endpoint]);

  const loadData = useCallback(async () => {
    if (!cfg?.endpoint || cfg.mode === 'ledger') return;
    setLoading(true); setError(''); setCurrentPage(1);
    try {
      const params = buildQuery(filters);
      const res    = await apiService.get(cfg.endpoint, { params });
      const raw    = res?.data ?? res;

      if (cfg.mode === 'sales-summary') {
        setSummaryData(normalizeSalesSummaryPayload(raw));
        setData([]);
      } else if (cfg.mode === 'pl-summary') {
        const payload = raw?.data ?? raw?.result ?? raw;
        setSummaryData(payload ?? null);
        setData([]);
      } else {
        const rows: any[] = safeList(raw);
        setData(rows); setSummaryData(null);
      }
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? 'Failed to fetch report data');
      setData([]); setSummaryData(null);
    } finally { setLoading(false); }
  }, [cfg.endpoint, cfg.mode, filters]);

  useEffect(() => { loadData(); }, [loadData, moduleCode]);

  const startIndex = (currentPage - 1) * pageSize;
  const pagedData  = useMemo(() => data.slice(startIndex, startIndex + pageSize), [data, startIndex]);

  const filterLabel = useMemo(() => {
    const parts: string[] = [];
    if (filters.branchName) parts.push(`Branch: ${filters.branchName}`);
    if (filters.fromDate || filters.toDate)
      parts.push(`${filters.fromDate ?? ''} → ${filters.toDate ?? ''}`);
    return parts.join('   ') || undefined;
  }, [filters]);

  if (cfg.mode === 'ledger') {
    return (
      <View style={rvs.root}>
        <ScreenHeader title={cfg.title} subtitle={cfg.subtitle} filters={{}}
          onFilter={() => {}} onRefresh={() => {}} showFilter={false} />
        <LedgerView />
      </View>
    );
  }

  if (cfg.mode === 'account-type') {
    return (
      <View style={rvs.root}>
        <ScreenHeader title={cfg.title} subtitle={cfg.subtitle} filters={{}}
          onFilter={() => {}} onRefresh={() => {}} showFilter={false} />
        <AccountTypeTabView columns={cfg.columns ?? []} />
      </View>
    );
  }

  const hasFilters = (cfg.filterFields ?? []).length > 0;

  return (
    <View style={rvs.root}>
      <ScreenHeader
        title={cfg.title} subtitle={cfg.subtitle} filters={filters}
        onFilter={() => setFilterOpen(true)} onRefresh={loadData} showFilter={hasFilters}
      />

      {loading ? (
        <View style={rvs.center}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={rvs.loadTxt}>Loading {cfg.title}…</Text>
        </View>
      ) : error ? (
        <View style={rvs.center}>
          <Text style={rvs.errTxt}>{error}</Text>
          <TouchableOpacity style={rvs.retryBtn} onPress={loadData}>
            <RefreshCw size={16} color="#fff" />
            <Text style={rvs.retryTxt}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : cfg.mode === 'sales-summary' ? (
        <SalesSummaryView data={summaryData} />
      ) : cfg.mode === 'pl-summary' ? (
        <PLReportView data={summaryData} filterLabel={filterLabel} />
      ) : cfg.mode === 'advanced-analytics' ? (
        <AdvancedAnalyticsView
          data={data}
          branchLabel={filters.branchName}
          dateLabel={filters.fromDate && filters.toDate
            ? `${filters.fromDate} → ${filters.toDate}` : undefined}
          filters={filters}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <DataTable
            data={pagedData}
            columns={cfg.columns ?? []}
            showSrNo={cfg.showSrNo}
            totalItems={data.length}
            currentPage={currentPage}
            pageSize={pageSize}
            startIndex={startIndex}
            onPageChange={setCurrentPage}
            onRowAction={handleRowAction}
          />
        </ScrollView>
      )}

      <FilterModal
        visible={filterOpen} onClose={() => setFilterOpen(false)}
        onApply={setFilters} fields={cfg.filterFields ?? []} currentFilters={filters}
      />
      <InvoiceModal
        visible={invoiceVisible} onClose={() => setInvoiceVisible(false)} order={selectedOrder}
      />
    </View>
  );
}

const rvs = StyleSheet.create({
  root:    { flex: 1, backgroundColor: C.bg },
  center:  { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
  loadTxt: { fontSize: 15, color: C.textSec, fontWeight: '500', marginTop: 6 },
  errTxt:  { fontSize: 16, color: C.danger, fontWeight: '500', textAlign: 'center' },
  retryBtn:{ flexDirection: 'row', backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, gap: 8, alignItems: 'center', marginTop: 8 },
  retryTxt:{ color: '#fff', fontWeight: '700', fontSize: 14 },
});
