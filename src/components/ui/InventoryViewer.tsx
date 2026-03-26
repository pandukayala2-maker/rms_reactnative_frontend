/**
 * InventoryViewer.tsx
 *
 * Full inventory module renderer – matches rms_frontend_react (React web) UI patterns.
 * Modules: batch · products · pre_mix · pricing · package_type · purchase
 *          purchase_return · transfer_stock · vendor · receive_stock
 *          bulk_stock · stock · expiry_stock · wastage
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, useWindowDimensions, Image, Platform,
} from 'react-native';
import {
  Plus, RefreshCw, X, Edit2, Trash2, Printer, Download,
  ChevronLeft, ChevronRight, ChevronDown, Search, Check, MoreVertical, Calendar,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { apiService } from '../../services/api.service';

// ─── Palette ────────────────────────────────────────────────────────────────
const C = {
  primary:     '#1f6f6f',
  primaryDark: '#16595a',
  bg:          '#dff0f2',
  card:        '#f4fbfc',
  border:      '#c5dde1',
  text:        '#18484d',
  textSec:     '#4f7075',
  textMut:     '#6f8d92',
  success:     '#2e7d32',
  successBg:   '#e8f5e9',
  warning:     '#ef6c00',
  warningBg:   '#fff3e0',
  danger:      '#c62828',
  dangerBg:    '#ffebee',
  info:        '#0277bd',
  infoBg:      '#e1f5fe',
};

// ─── Utilities ───────────────────────────────────────────────────────────────
const rp = (src: any, path: string): any =>
  path.split('.').reduce((acc: any, k) => (acc != null ? acc[k] : undefined), src);

const firstPath = (src: any, paths: string[], fallback?: any): any => {
  for (const p of paths) {
    const v = rp(src, p);
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return fallback;
};

const fmtDate = (v: any): string => {
  if (!v) return '-';
  try {
    const d = new Date(v);
    return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-CA');
  } catch { return String(v); }
};

const fmtNum = (v: any, d = 3): string =>
  Number(v ?? 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const fmtCur = (v: any): string => `${fmtNum(v)} KWD`;

const cap = (s: string): string =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : '-';

const statusStyle = (s: any): { bg: string; fg: string } => {
  const v = String(s ?? '').toLowerCase();
  if (['active', 'paid', 'received', 'open', 'completed', 'in_stock', 'yes', 'true'].includes(v))
    return { bg: C.successBg, fg: C.success };
  if (['inactive', 'cancelled', 'expired', 'sold', 'closed', 'rejected', 'no', 'false'].includes(v))
    return { bg: C.dangerBg, fg: C.danger };
  return { bg: C.warningBg, fg: C.warning };
};

// ─── Types ───────────────────────────────────────────────────────────────────
interface ColDef {
  key: string;
  label: string;
  width?: number;
  type?: 'text' | 'badge' | 'date' | 'currency' | 'number' | 'actions' | 'boolean';
}

interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'boolean';
  options?: string[];
}

// ─── Badge ───────────────────────────────────────────────────────────────────
const Badge = ({ value, raw }: { value: string; raw?: any }) => {
  const s = statusStyle(raw ?? value);
  return (
    <View style={[bs.badge, { backgroundColor: s.bg }]}>
      <Text style={[bs.text, { color: s.fg }]}>{value}</Text>
    </View>
  );
};
const bs = StyleSheet.create({
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  text:  { fontSize: 11, fontWeight: '700' },
});

// ─── PickerSheet ─────────────────────────────────────────────────────────────
const PickerSheet = ({
  visible, onClose, title, items, selectedValue, onSelect,
}: {
  visible: boolean; onClose: () => void; title: string;
  items: { label: string; value: string }[];
  selectedValue?: string;
  onSelect: (v: string, label: string) => void;
}) => {
  const [q, setQ] = useState('');
  const filtered = items.filter(i => i.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={ps.overlay}>
        <View style={ps.sheet}>
          <View style={ps.hdr}>
            <Text style={ps.hdrTxt}>{title}</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={C.textSec} /></TouchableOpacity>
          </View>
          <View style={ps.search}>
            <Search size={14} color={C.textMut} />
            <TextInput style={ps.searchInput} placeholder="Search…" value={q} onChangeText={setQ}
              placeholderTextColor={C.textMut} />
          </View>
          <ScrollView>
            {filtered.map((item, i) => (
              <TouchableOpacity key={i} style={[ps.item, item.value === selectedValue && ps.itemSel]}
                onPress={() => { onSelect(item.value, item.label); onClose(); setQ(''); }}>
                <Text style={[ps.itemTxt, item.value === selectedValue && { color: C.primary, fontWeight: '700' }]}>
                  {item.label}
                </Text>
                {item.value === selectedValue && <Check size={15} color={C.primary} />}
              </TouchableOpacity>
            ))}
            {filtered.length === 0 && <Text style={ps.empty}>No items</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
const ps = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '60%', paddingBottom: 20 },
  hdr:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderBottomColor: C.border },
  hdrTxt:      { fontSize: 16, fontWeight: '700', color: C.text },
  search:      { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 10, backgroundColor: C.bg },
  searchInput: { flex: 1, fontSize: 14, color: C.text },
  item:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#f5f8f8' },
  itemSel:     { backgroundColor: '#f0fafa' },
  itemTxt:     { fontSize: 14, color: C.textSec, fontWeight: '500' },
  empty:       { textAlign: 'center', padding: 24, color: C.textMut },
});

// ─── DropdownFilter ──────────────────────────────────────────────────────────
const DropdownFilter = ({
  label, value, items, onChange, width: w = 140, mode = 'sheet',
}: {
  label: string; value: string; items: { label: string; value: string }[];
  onChange: (v: string, l: string) => void; width?: number; mode?: 'sheet' | 'menu' | 'auto';
}) => {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<any>(null);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: w, height: 40 });
  const isMenu = mode === 'menu' || (mode === 'auto' && Platform.OS === 'web');
  const display = items.find(i => i.value === value)?.label ?? label;

  const openPicker = () => {
    if (isMenu && btnRef.current?.measureInWindow) {
      btnRef.current.measureInWindow((x: number, y: number, width: number, height: number) => {
        setAnchor({ x, y, width, height });
        setOpen(true);
      });
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <TouchableOpacity ref={btnRef} style={[df.btn, { width: w }]} onPress={openPicker}>
        <Text style={[df.txt, value && { color: C.text, fontWeight: '600' }]} numberOfLines={1}>{display}</Text>
        <ChevronDown size={14} color={C.textSec} />
      </TouchableOpacity>

      {isMenu ? (
        <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
          <TouchableOpacity style={df.menuBackdrop} activeOpacity={1} onPress={() => setOpen(false)}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => {}}
              style={[df.menu, { top: anchor.y + anchor.height + 4, left: anchor.x, width: Math.max(anchor.width, w) }]}
            >
              {[{ label, value: '' }, ...items].map((item, idx) => (
                <TouchableOpacity
                  key={`${item.value}-${idx}`}
                  style={[df.menuItem, item.value === value && df.menuItemSel]}
                  onPress={() => { onChange(item.value, item.label); setOpen(false); }}
                >
                  <Text style={[df.menuTxt, item.value === value && df.menuTxtSel]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      ) : (
        <PickerSheet visible={open} onClose={() => setOpen(false)} title={label}
          items={[{ label, value: '' }, ...items]} selectedValue={value} onSelect={onChange} />
      )}
    </>
  );
};
const df = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 14, paddingVertical: 9, gap: 6 },
  txt: { fontSize: 13, color: C.textMut, fontWeight: '500', flex: 1 },
  menuBackdrop: { flex: 1 },
  menu: { position: 'absolute', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: C.border, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, elevation: 8 },
  menuItem: { paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#edf2f4' },
  menuItemSel: { backgroundColor: '#e9ecee' },
  menuTxt: { fontSize: 14, color: C.text, fontWeight: '500' },
  menuTxtSel: { color: C.primary, fontWeight: '700' },
});

// ─── FormModal ───────────────────────────────────────────────────────────────
const FormModal = ({
  visible, onClose, title, fields, formData, setFormData, onSave, saving,
}: {
  visible: boolean; onClose: () => void; title: string;
  fields: FieldDef[]; formData: any; setFormData: (d: any) => void;
  onSave: () => void; saving: boolean;
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={fm.overlay}>
      <View style={fm.sheet}>
        <View style={fm.hdr}>
          <Text style={fm.hdrTxt}>{title}</Text>
          <TouchableOpacity onPress={onClose}><X size={22} color={C.textSec} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={fm.body}>
          {fields.map(f => (
            <View key={f.key} style={fm.group}>
              <Text style={fm.label}>{f.label}</Text>
              {f.type === 'boolean' ? (
                <View style={fm.boolRow}>
                  {['true', 'false'].map(v => (
                    <TouchableOpacity key={v} style={[fm.chip, String(formData[f.key]) === v && fm.chipOn]}
                      onPress={() => setFormData({ ...formData, [f.key]: v === 'true' })}>
                      <Text style={[fm.chipTxt, String(formData[f.key]) === v && fm.chipTxtOn]}>
                        {v === 'true' ? 'Active' : 'Inactive'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : f.type === 'select' ? (
                <View style={fm.selectRow}>
                  {(f.options ?? []).map(opt => (
                    <TouchableOpacity key={opt} style={[fm.chip, formData[f.key] === opt && fm.chipOn]}
                      onPress={() => setFormData({ ...formData, [f.key]: opt })}>
                      <Text style={[fm.chipTxt, formData[f.key] === opt && fm.chipTxtOn]}>{cap(opt)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <TextInput style={fm.input}
                  placeholder={`Enter ${f.label.toLowerCase()}…`} placeholderTextColor={C.textMut}
                  value={String(formData[f.key] ?? '')}
                  onChangeText={v => setFormData({ ...formData, [f.key]: v })}
                  keyboardType={f.type === 'number' ? 'numeric' : 'default'} />
              )}
            </View>
          ))}
        </ScrollView>
        <View style={fm.footer}>
          <TouchableOpacity style={fm.cancelBtn} onPress={onClose}>
            <Text style={fm.cancelTxt}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={fm.saveBtn} onPress={onSave} disabled={saving}>
            {saving
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={fm.saveTxt}>Save</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);
const fm = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:     { backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '88%' },
  hdr:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: C.border },
  hdrTxt:    { fontSize: 18, fontWeight: '700', color: C.text },
  body:      { padding: 20, paddingBottom: 8 },
  group:     { marginBottom: 18 },
  label:     { fontSize: 11, fontWeight: '700', color: C.textSec, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 7 },
  input:     { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: C.text, backgroundColor: C.bg },
  boolRow:   { flexDirection: 'row', gap: 10 },
  selectRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:      { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  chipOn:    { backgroundColor: C.primary, borderColor: C.primary },
  chipTxt:   { fontSize: 13, fontWeight: '600', color: C.textSec },
  chipTxtOn: { color: '#fff' },
  footer:    { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: C.border },
  cancelBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  cancelTxt: { fontSize: 14, fontWeight: '600', color: C.textSec },
  saveBtn:   { flex: 2, paddingVertical: 13, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center' },
  saveTxt:   { fontSize: 15, fontWeight: '700', color: '#fff' },
});

// ─── ScreenHeader ─────────────────────────────────────────────────────────────
const ScreenHeader = ({ title, subtitle, onAdd, addLabel, onRefresh, extra }: {
  title: string; subtitle?: string;
  onAdd?: () => void; addLabel?: string;
  onRefresh?: () => void; extra?: React.ReactNode;
}) => (
  <View style={sh.wrap}>
    <View style={sh.left}>
      <Text style={sh.title}>{title}</Text>
      {subtitle ? <Text style={sh.sub}>{subtitle}</Text> : null}
    </View>
    <View style={sh.right}>
      {extra}
      {onRefresh && (
        <TouchableOpacity style={sh.iconBtn} onPress={onRefresh}>
          <RefreshCw size={16} color={C.textSec} />
        </TouchableOpacity>
      )}
      {onAdd && (
        <TouchableOpacity style={sh.addBtn} onPress={onAdd}>
          <Plus size={16} color="#fff" />
          <Text style={sh.addTxt}>{addLabel || 'Add'}</Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
);
const sh = StyleSheet.create({
  wrap:   { backgroundColor: C.card, paddingHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.border },
  left:   { flex: 1, marginRight: 10 },
  title:  { fontSize: 20, fontWeight: '800', color: C.text },
  sub:    { fontSize: 13, color: C.textSec, marginTop: 2 },
  right:  { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  iconBtn:{ padding: 8, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  addTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

// ─── DataTable (map-based, no nested FlatList) ────────────────────────────────
const DataTable = ({ columns, rows, page, pageSize, total, onPage, onEdit, onDelete, onAction, keyPrefix = '', stretchColumns = true, actionVariant = 'printer' }: {
  columns: ColDef[]; rows: any[]; page: number; pageSize: number; total: number;
  onPage: (p: number) => void;
  onEdit?: (row: any) => void; onDelete?: (row: any) => void;
  onAction?: (row: any, anchor?: { x: number; y: number }) => void; keyPrefix?: string; stretchColumns?: boolean;
  actionVariant?: 'printer' | 'menu' | 'accept';
}) => {
  const { width } = useWindowDimensions();
  const totalPages = Math.ceil(total / pageSize);
  const startIdx   = (page - 1) * pageSize;
  const tableViewportWidth = Math.max(300, width - 64);

  const colWidths = useMemo(() => {
    const minWidthFor = (c: ColDef) =>
      c.key === '__index' ? 52 : c.type === 'actions' ? 72 : 78;
    const minWidths = columns.map(minWidthFor);
    const base = columns.map((c, i) => Math.max(minWidths[i], c.width || 120));
    if (!stretchColumns) return base;
    const sum = base.reduce((a, b) => a + b, 0);

    if (sum > tableViewportWidth) {
      const minSum = minWidths.reduce((a, b) => a + b, 0);
      if (minSum >= tableViewportWidth) return minWidths;

      const shrinkNeed = sum - tableViewportWidth;
      const shrinkable = base.map((w, i) => Math.max(0, w - minWidths[i]));
      const shrinkCap = shrinkable.reduce((a, b) => a + b, 0);
      if (shrinkCap <= 0) return base;

      return base.map((w, i) => {
        const cut = Math.round(shrinkNeed * (shrinkable[i] / shrinkCap));
        return Math.max(minWidths[i], w - cut);
      });
    }

    if (sum >= tableViewportWidth) return base;

    const extra = tableViewportWidth - sum;
    const stretchableIdx = columns
      .map((c, i) => ({ i, canStretch: c.key !== '__index' && c.type !== 'actions' }))
      .filter(x => x.canStretch)
      .map(x => x.i);

    if (stretchableIdx.length === 0) {
      const even = extra / Math.max(1, columns.length);
      return base.map(w => Math.round(w + even));
    }

    const perCol = extra / stretchableIdx.length;
    return base.map((w, i) => Math.round(stretchableIdx.includes(i) ? w + perCol : w));
  }, [columns, stretchColumns, tableViewportWidth]);

  const renderCellValue = (row: any, col: ColDef, rowIdx: number): React.ReactNode => {
    if (col.key === '__index') return <Text style={dt.cell}>{startIdx + rowIdx + 1}</Text>;
    if (col.type === 'actions') {
      const isAcceptOnly = !!onAction && !onEdit && !onDelete;
      return (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          {onAction && (
            <TouchableOpacity onPress={(e: any) => onAction(row, { x: e?.nativeEvent?.pageX ?? 0, y: e?.nativeEvent?.pageY ?? 0 })} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              {actionVariant === 'accept'
                ? <Check size={18} color={C.success} />
                : actionVariant === 'menu'
                  ? <MoreVertical size={18} color={C.text} />
                  : isAcceptOnly
                    ? <Check size={18} color={C.success} />
                    : <Printer size={18} color={C.primary} />}
            </TouchableOpacity>
          )}
          {onEdit && (
            <TouchableOpacity onPress={() => onEdit(row)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Edit2 size={17} color={C.info} />
            </TouchableOpacity>
          )}
          {onDelete && (
            <TouchableOpacity onPress={() => onDelete(row)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Trash2 size={17} color={C.danger} />
            </TouchableOpacity>
          )}
        </View>
      );
    }
    const raw = rp(row, col.key);
    const val = raw ?? '-';
    if (col.type === 'badge')    return <Badge value={cap(String(val))} raw={val} />;
    if (col.type === 'boolean')  return <Badge value={val ? 'Active' : 'Inactive'} raw={val ? 'active' : 'inactive'} />;
    if (col.type === 'date')     return <Text style={dt.cell}>{fmtDate(val)}</Text>;
    if (col.type === 'currency') return <Text style={dt.cell}>{val === '-' ? '-' : fmtCur(val)}</Text>;
    if (col.type === 'number') {
      const n = Number(val);
      if (!Number.isNaN(n)) return <Text style={dt.cell}>{Number.isInteger(n) ? fmtNum(n, 0) : fmtNum(n, 3)}</Text>;
      return <Text style={dt.cell}>{String(val)}</Text>;
    }
    return <Text style={dt.cell} numberOfLines={2}>{String(val)}</Text>;
  };

  return (
    <View style={dt.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {/* Header */}
          <View style={dt.hdrRow}>
            {columns.map((col, i) => (
              <View key={i} style={[dt.hdrCell, { width: colWidths[i] }]}>
                <Text style={dt.hdrTxt}>{col.label}</Text>
              </View>
            ))}
          </View>

          {/* Divider */}
          <View style={dt.divider} />

          {/* Body rows */}
          {rows.length === 0
            ? <View style={dt.empty}><Text style={dt.emptyTxt}>No Data</Text></View>
            : rows.map((row, ri) => (
              <View key={`${keyPrefix}-${ri}`} style={[dt.bodyRow, ri % 2 === 1 && dt.altRow]}>
                {columns.map((col, ci) => (
                  <View key={ci} style={[dt.bodyCell, { width: colWidths[ci] }]}>
                    {renderCellValue(row, col, ri)}
                  </View>
                ))}
              </View>
            ))
          }
        </View>
      </ScrollView>

      {/* Pagination */}
      <View style={dt.pgRow}>
        <Text style={dt.pgTxt}>
          {total > 0
            ? `${startIdx + 1} – ${Math.min(startIdx + pageSize, total)} of ${total}`
            : '0 results'}
        </Text>
        <View style={dt.pgCtrl}>
          <TouchableOpacity style={[dt.pgBtn, page <= 1 && dt.pgBtnDis]}
            onPress={() => page > 1 && onPage(page - 1)} disabled={page <= 1}>
            <ChevronLeft size={17} color={C.textSec} />
          </TouchableOpacity>
          <Text style={dt.pgNum}>{page} / {Math.max(1, totalPages)}</Text>
          <TouchableOpacity style={[dt.pgBtn, page >= totalPages && dt.pgBtnDis]}
            onPress={() => page < totalPages && onPage(page + 1)} disabled={page >= totalPages}>
            <ChevronRight size={17} color={C.textSec} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};
const dt = StyleSheet.create({
  wrap:     { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  hdrRow:   { flexDirection: 'row', paddingVertical: 11, backgroundColor: C.primary },
  hdrCell:  { paddingHorizontal: 14, justifyContent: 'center' },
  hdrTxt:   { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  divider:  { height: 1, backgroundColor: C.border },
  bodyRow:  { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#d8e8eb', backgroundColor: '#edf6f7' },
  altRow:   { backgroundColor: '#e5f1f3' },
  bodyCell: { paddingHorizontal: 14, justifyContent: 'center' },
  cell:     { fontSize: 13, color: C.text, fontWeight: '600' },
  empty:    { alignItems: 'center', paddingVertical: 40 },
  emptyTxt: { fontSize: 16, color: C.textMut },
  pgRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.border, backgroundColor: '#edf6f7' },
  pgTxt:    { fontSize: 13, color: C.textSec, fontWeight: '500' },
  pgCtrl:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pgBtn:    { width: 30, height: 30, borderRadius: 8, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  pgBtnDis: { opacity: 0.35 },
  pgNum:    { fontSize: 13, fontWeight: '700', color: C.text, minWidth: 32, textAlign: 'center' },
});

// ─── useModule hook ──────────────────────────────────────────────────────────
function useModule(endpoint: string, moduleCode: string) {
  const [data,    setData]    = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [page,    setPage]    = useState(1);
  const pageSize = 7;

  const load = useCallback(async (params?: any) => {
    setLoading(true); setError('');
    try {
      const res = await apiService.get(endpoint, params ? { params } : undefined);
      const raw = res?.data ?? res;
      const arr: any[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)   ? raw.data
        : Array.isArray(raw?.result) ? raw.result
        : Array.isArray(raw?.list)   ? raw.list
        : Array.isArray(raw?.rows)   ? raw.rows
        : Array.isArray(raw?.items)  ? raw.items
        : Array.isArray(raw?.data?.data) ? raw.data.data
        : Array.isArray(raw?.data?.list) ? raw.data.list
        : [];
      setData(arr); setPage(1);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? 'Failed to fetch');
      setData([]);
    } finally { setLoading(false); }
  }, [endpoint]);

  useEffect(() => { load(); }, [load, moduleCode]);

  const pagedData = useMemo(() => data.slice((page - 1) * pageSize, page * pageSize), [data, page]);

  const handleDelete = useCallback(async (row: any) => {
    const id = row?.id ?? row?._id;
    if (!id) return;
    Alert.alert('Confirm Delete', 'Are you sure you want to delete this record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await apiService.delete(`${endpoint}/${id}`);
            load();
          } catch (e: any) {
            Alert.alert('Error', e?.response?.data?.message ?? 'Delete failed');
          }
        },
      },
    ]);
  }, [endpoint, load]);

  return { data, pagedData, loading, error, page, setPage, pageSize, load, handleDelete };
}

// ─── BATCH MODULE ─────────────────────────────────────────────────────────────
const BATCH_FIELDS: FieldDef[] = [
  { key: 'batchNo', label: 'Batch Number', type: 'text' },
  { key: 'quantity', label: 'Quantity', type: 'number' },
  { key: 'expiryDate', label: 'Expiry Date (YYYY-MM-DD)', type: 'text' },
];
const BATCH_COLS: ColDef[] = [
  { key: '__index',     label: 'Sr. No',      width: 65 },
  { key: 'batchNo',     label: 'Batch Number', width: 195 },
  { key: 'productName', label: 'Product Name', width: 160 },
  { key: 'type',        label: 'Stock Type',   width: 95,  type: 'badge' },
  { key: 'quantity',    label: 'Quantity',     width: 85,  type: 'number' },
  { key: 'packageName', label: 'Package',      width: 110 },
  { key: 'warehouseName',label: 'Warehouse',   width: 145 },
  { key: 'status',      label: 'Status',       width: 90,  type: 'badge' },
  { key: '__actions',   label: 'Action',       width: 80,  type: 'actions' },
];

function BatchView() {
  const ep = '/inventory/batch';
  const m  = useModule(ep, 'batch');
  const [showForm, setShowForm]   = useState(false);
  const [editRow,  setEditRow]    = useState<any>(null);
  const [formData, setFormData]   = useState<any>({});
  const [saving,   setSaving]     = useState(false);

  const openAdd  = () => { setEditRow(null); setFormData({ batchNo: '', quantity: '', expiryDate: '' }); setShowForm(true); };
  const openEdit = (row: any) => { setEditRow(row); setFormData({ batchNo: row.batchNo ?? '', quantity: String(row.quantity ?? ''), expiryDate: row.expiryDate ?? '' }); setShowForm(true); };
  const save = async () => {
    setSaving(true);
    try {
      if (editRow?.id) await apiService.patch(`${ep}/${editRow.id}`, formData);
      else             await apiService.post(ep, formData);
      setShowForm(false); m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Batch list" onAdd={openAdd} addLabel="Add Batch" onRefresh={m.load} />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable keyPrefix="batch" columns={BATCH_COLS} rows={m.pagedData.map(r => ({
              ...r,
              batchNo: firstPath(r, ['code', 'batchNo', 'batchNumber'], '-'),
              productName: firstPath(r, ['productModel.name', 'product.name', 'name'], '-'),
              type: firstPath(r, ['type', 'receiveStockModel.type', 'receive_detail.type', 'sourceType'], '-'),
              packageName: firstPath(r, ['packagingModel.name', 'packaging.name', 'packageTypeModel.name'], '-'),
              warehouseName: firstPath(r, ['warehouseModel.name', 'wareHouseModel.name', 'warehouse.name'], '-'),
              quantity: firstPath(r, ['quantity'], 0),
              status: firstPath(r, ['status'], '-'),
            }))}
              page={m.page} pageSize={m.pageSize} total={m.data.length} onPage={m.setPage}
              onEdit={openEdit} onDelete={m.handleDelete} />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)}
        title={editRow ? 'Edit Batch' : 'Add Batch'} fields={BATCH_FIELDS}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}

// ─── PRODUCTS MODULE ──────────────────────────────────────────────────────────
const PRODUCT_FIELDS: FieldDef[] = [
  { key: 'name',   label: 'Product Name', type: 'text' },
  { key: 'code',   label: 'Product Code', type: 'text' },
  { key: 'desc',   label: 'Description',  type: 'text' },
  { key: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'] },
];

function ProductsView() {
  const ep = '/inventory/product';
  const m  = useModule(ep, 'products');
  const [search, setSearch]     = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editRow,  setEditRow]  = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving,   setSaving]   = useState(false);

  useEffect(() => { m.load({ status: 'all' }); }, []);

  const filtered = useMemo(() =>
    search.trim()
      ? m.data.filter(r => JSON.stringify(r).toLowerCase().includes(search.toLowerCase()))
      : m.data,
    [m.data, search]);

  const pagedFiltered = useMemo(() =>
    filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize),
    [filtered, m.page, m.pageSize]);

  const openAdd  = () => { setEditRow(null); setFormData({ name: '', code: '', desc: '', status: 'active' }); setShowForm(true); };
  const openEdit = (row: any) => { setEditRow(row); setFormData({ name: row.name ?? '', code: row.code ?? '', desc: row.desc ?? '', status: row.status ?? 'active' }); setShowForm(true); };
  const save = async () => {
    setSaving(true);
    try {
      if (editRow?.id) await apiService.patch(`${ep}/${editRow.id}`, formData);
      else             await apiService.post(ep, formData);
      setShowForm(false); m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Products" onAdd={openAdd} addLabel="Add product" onRefresh={m.load} />
      {/* Search */}
      <View style={g.searchBar}>
        <Search size={16} color={C.textMut} />
        <TextInput style={g.searchInput} placeholder="Search here...." value={search}
          onChangeText={setSearch} placeholderTextColor={C.textMut} />
      </View>
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="prod"
              columns={[
                { key: '__index',      label: 'Sr. No',      width: 72 },
                { key: 'name',         label: 'Product Name',width: 220 },
                { key: 'code',         label: 'Product Code',width: 150 },
                { key: 'costPrice',    label: 'Cost Price',  width: 130, type: 'currency' },
                { key: 'desc',         label: 'Description', width: 260 },
                { key: 'status',       label: 'Status',      width: 110, type: 'badge' },
                { key: '__actions',    label: 'Action',      width: 96,  type: 'actions' },
              ]}
              rows={pagedFiltered.map(r => ({
                ...r,
                desc: r.desc ?? r.description ?? '-',
                costPrice: firstPath(r, ['pricing.costUnitPrice', 'costPrice', 'pricingModel.costUnitPrice'], 0),
                status: firstPath(r, ['status'], 'active'),
              }))}
              page={m.page} pageSize={m.pageSize} total={filtered.length} onPage={m.setPage}
              onEdit={openEdit} onDelete={m.handleDelete}
            />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)}
        title={editRow ? 'Edit Product' : 'Add Product'} fields={PRODUCT_FIELDS}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}
const pv = StyleSheet.create({
  card:       { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 12, overflow: 'hidden' },
  badgeRow:   { marginBottom: 10 },
  statusBadge:{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, alignSelf: 'flex-start' },
  statusTxt:  { fontSize: 12, fontWeight: '700' },
  fieldRow:   { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4, gap: 4 },
  fieldLabel: { fontSize: 12, color: C.textSec, fontWeight: '500', width: '100%' },
  fieldVal:   { fontSize: 12, color: C.text, fontWeight: '600', width: '100%' },
  actionRow:  { flexDirection: 'row', gap: 8, marginTop: 10, justifyContent: 'flex-end' },
  editBtn:    { padding: 6, borderRadius: 7, borderWidth: 1, borderColor: '#e3f0fb', backgroundColor: '#f0f8ff' },
  delBtn:     { padding: 6, borderRadius: 7, borderWidth: 1, borderColor: '#fde8e8', backgroundColor: '#fff5f5' },
});

// ─── PRE-MIX MODULE ───────────────────────────────────────────────────────────
const PREMIX_FIELDS: FieldDef[] = [
  { key: 'name',          label: 'Name',         type: 'text' },
  { key: 'description',   label: 'Description',  type: 'text' },
  { key: 'outputQuantity',label: 'Output (qty)', type: 'number' },
  { key: 'expiryDays',    label: 'Expiry (days)',type: 'number' },
];

function PreMixView() {
  const ep = '/admin/pre-mix';
  const m  = useModule(ep, 'pre_mix');
  const [search, setSearch]     = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showConsume, setShowConsume] = useState(false);
  const [editRow,  setEditRow]  = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [saving,   setSaving]   = useState(false);
  const [activeRow, setActiveRow] = useState<any>(null);
  const [genBatchName, setGenBatchName] = useState('');
  const [genQty, setGenQty] = useState('');
  const [consumeQty, setConsumeQty] = useState('');
  const [products, setProducts] = useState<{ label: string; value: string }[]>([]);
  const [packagingOptions, setPackagingOptions] = useState<{ label: string; value: string }[]>([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showPackagePicker, setShowPackagePicker] = useState(false);
  const [activeIngredientIndex, setActiveIngredientIndex] = useState<number>(-1);

  useEffect(() => {
    (async () => {
      try {
        const [pr, pkg] = await Promise.all([
          apiService.get('/inventory/product', { params: { status: 'all' } }),
          apiService.get('/inventory/product/packaging', { params: { isAll: true } }),
        ]);
        const plist: any[] = Array.isArray(pr?.data) ? pr.data : Array.isArray(pr?.data?.data) ? pr.data.data : Array.isArray(pr) ? pr : [];
        const packList: any[] = Array.isArray(pkg?.data) ? pkg.data : Array.isArray(pkg?.data?.data) ? pkg.data.data : Array.isArray(pkg) ? pkg : [];
        setProducts(plist.map(p => ({ label: p.name, value: p.id ?? p._id })));
        setPackagingOptions(packList.map(p => ({ label: p.name ?? p.primaryUnit ?? 'Unit', value: p.id ?? p._id })));
      } catch (_) {}
    })();
  }, []);

  const filtered = useMemo(() =>
    search.trim() ? m.data.filter(r => JSON.stringify(r).toLowerCase().includes(search.toLowerCase())) : m.data,
    [m.data, search]);

  const openAdd  = () => {
    setEditRow(null);
    setFormData({ name: '', description: '', outputQuantity: '', expiryDays: '', image: '' });
    setIngredients([{ productId: '', productName: '', packagingId: '', packagingName: '', quantity: '' }]);
    setShowForm(true);
  };
  const openEdit = (row: any) => {
    setEditRow(row);
    setFormData({
      name: row.name ?? '',
      description: row.description ?? row.desc ?? '',
      outputQuantity: String(firstPath(row, ['outputQuantity', 'output_quantity', 'output'], '')),
      expiryDays: String(firstPath(row, ['expiryDays', 'expiry_days'], '')),
      image: row.image ?? '',
    });
    const list = firstPath(row, ['preMixItems', 'items'], []) || [];
    setIngredients(
      Array.isArray(list) && list.length
        ? list.map((it: any) => ({
            productId: firstPath(it, ['productModel.id', 'product.id', 'product_id'], ''),
            productName: firstPath(it, ['productModel.name', 'product.name'], ''),
            packagingId: firstPath(it, ['productPackagingModel.id', 'packaging_type.id', 'packaging_type_id'], ''),
            packagingName: firstPath(it, ['productPackagingModel.name', 'packaging_type.name'], ''),
            quantity: String(firstPath(it, ['quantity'], '')),
          }))
        : [{ productId: '', productName: '', packagingId: '', packagingName: '', quantity: '' }],
    );
    setShowForm(true);
  };

  const setIngredient = (index: number, patch: any) => {
    setIngredients(prev => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };
  const addIngredient = () => {
    setIngredients(prev => [...prev, { productId: '', productName: '', packagingId: '', packagingName: '', quantity: '' }]);
  };
  const removeIngredient = (index: number) => {
    setIngredients(prev => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        output_quantity: Number(formData.outputQuantity || 0),
        expiry_days: Number(formData.expiryDays || 0),
        image: formData.image || undefined,
        items: ingredients
          .filter(it => it.productId && it.packagingId && Number(it.quantity) > 0)
          .map(it => ({
            product_id: it.productId,
            packaging_type_id: it.packagingId,
            quantity: Number(it.quantity),
          })),
      };
      if (editRow?.id) await apiService.patch(`${ep}/${editRow.id}`, payload);
      else             await apiService.post(ep, payload);
      setShowForm(false); m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleGenerate = async (row: any) => {
    setActiveRow(row);
    setGenBatchName(`${row.name ?? 'PreMix'} Batch`);
    setGenQty('');
    setShowGenerate(true);
  };

  const pickPreMixImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const imageValue = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        setFormData((prev: any) => ({ ...prev, image: imageValue }));
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Image selection failed');
    }
  };

  const handleConsume = async (row: any) => {
    setActiveRow(row);
    setConsumeQty('');
    setShowConsume(true);
  };

  const submitGenerate = async () => {
    if (!activeRow) return;
    try {
      const id = activeRow.id ?? activeRow._id;
      await apiService.post(`/admin/pre-mix/generate-batch/${id}`, {
        pre_mix_id: id,
        batch_name: genBatchName || `${activeRow.name ?? 'PreMix'} Batch`,
        quantity: Number(genQty || 0),
      });
      setShowGenerate(false);
      Alert.alert('Success', 'Generation started');
      m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Generate failed'); }
  };

  const submitConsume = async () => {
    if (!activeRow) return;
    try {
      const id = activeRow.id ?? activeRow._id;
      await apiService.post(`/admin/pre-mix/consume/${id}`, {
        quantity: Number(consumeQty || 0),
      });
      setShowConsume(false);
      Alert.alert('Success', 'Consumption recorded');
      m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Consume failed'); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Pre-Mix" onAdd={openAdd} addLabel="Add Pre-Mix" onRefresh={m.load} />
      <View style={g.searchBar}>
        <Search size={16} color={C.textMut} />
        <TextInput style={g.searchInput} placeholder="Search here...." value={search}
          onChangeText={setSearch} placeholderTextColor={C.textMut} />
      </View>
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            {filtered.map((item, i) => (
              <View key={i} style={mx.card}>
                <View style={mx.cardTop}>
                  {/* Icon box */}
                  <LinearGradient colors={[C.primary, C.primaryDark]} style={mx.iconBox}>
                    {item.image
                      ? <Image source={{ uri: item.image }} style={mx.previewImage} resizeMode="cover" />
                      : <Text style={mx.iconTxt}>{(item.name ?? 'P').charAt(0).toUpperCase()}</Text>}
                  </LinearGradient>
                  {/* Name + code */}
                  <View style={{ flex: 1 }}>
                    <Text style={mx.name}>{item.name ?? '-'}</Text>
                    <Text style={mx.codeTxt}>{item.description ?? item.desc ?? '-'}</Text>
                  </View>
                  {Number(firstPath(item, ['expiryDays', 'expiry_days'], 0)) > 0 && (
                    <View style={mx.perishBadge}>
                      <Text style={mx.perishTxt}>Perishable</Text>
                    </View>
                  )}
                </View>

                {/* Chips row */}
                <View style={mx.chipsRow}>
                  {[
                    { label: 'Output',      val: `${firstPath(item, ['outputQuantity', 'output_quantity', 'output'], 0)} units`, bg: C.successBg, fg: C.success },
                    { label: 'Ingredients', val: String(item.preMixItems?.length ?? item.items?.length ?? 0),      bg: C.infoBg,    fg: C.info    },
                    { label: 'Expiry',      val: `${firstPath(item, ['expiryDays', 'expiry_days'], 0)} days`,      bg: C.warningBg, fg: C.warning  },
                  ].map((chip, ci) => (
                    <View key={ci} style={[mx.chip, { backgroundColor: chip.bg }]}>
                      <Text style={[mx.chipLabel, { color: chip.fg }]}>{chip.label}</Text>
                      <Text style={[mx.chipVal, { color: chip.fg }]}>{chip.val}</Text>
                    </View>
                  ))}
                </View>

                {/* Last updated */}
                <View style={mx.footer}>
                  <View>
                    <Text style={mx.updLabel}>Last updated</Text>
                    <Text style={mx.updVal}>{firstPath(item, ['updatedAt', 'updated_at', 'createdAt', 'created_at']) ? fmtDate(firstPath(item, ['updatedAt', 'updated_at', 'createdAt', 'created_at'])) : 'Unknown'}</Text>
                  </View>
                  {/* Action buttons */}
                  <View style={mx.btnRow}>
                    <TouchableOpacity style={mx.actBtn} onPress={() => handleGenerate(item)}>
                      <Plus size={13} color={C.text} />
                      <Text style={mx.actTxt}>Generate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={mx.actBtn} onPress={() => handleConsume(item)}>
                      <Text style={mx.actTxt}>Consume</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={mx.editActBtn} onPress={() => openEdit(item)}>
                      <Edit2 size={13} color={C.info} />
                      <Text style={[mx.actTxt, { color: C.info }]}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={mx.delActBtn} onPress={() => m.handleDelete(item)}>
                      <Trash2 size={13} color={C.danger} />
                      <Text style={[mx.actTxt, { color: C.danger }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
            {filtered.length === 0 && !m.loading && <View style={g.emptyBox}><Text style={g.emptyTxt}>No pre-mix items</Text></View>}
          </ScrollView>
        )}

      <Modal visible={showForm} transparent animationType="fade" onRequestClose={() => setShowForm(false)}>
        <View style={pm.overlay}>
          <View style={pm.sheet}>
            <View style={pm.hdr}>
              <Text style={pm.hdrTitle}>{editRow ? 'Edit Pre-Mix' : 'Add New Pre-Mix'}</Text>
              <TouchableOpacity onPress={() => setShowForm(false)}><X size={22} color={C.danger} /></TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={pm.body}>
              <View style={pm.grid2}>
                <View style={[pm.group, pm.imageGroup]}>
                  <Text style={pm.label}>Image</Text>
                  <TouchableOpacity style={pm.imagePicker} onPress={pickPreMixImage}>
                    {formData.image
                      ? <Image source={{ uri: formData.image }} style={pm.imagePreview} resizeMode="cover" />
                      : <View style={pm.imagePlaceholderWrap}>
                          <Text style={pm.imagePlaceholderIcon}>⇪</Text>
                          <Text style={pm.imagePlaceholderTxt}>JPG, PNG or JPEG</Text>
                          <Text style={pm.imagePlaceholderSub}>Recommended size (1000px*1248px)</Text>
                        </View>}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={pm.grid2}>
                <View style={pm.group}><Text style={pm.label}>Pre-Mix Name</Text><TextInput style={pm.input} value={formData.name} onChangeText={v => setFormData({ ...formData, name: v })} /></View>
                <View style={pm.group}><Text style={pm.label}>Description</Text><TextInput style={pm.input} value={formData.description} onChangeText={v => setFormData({ ...formData, description: v })} /></View>
                <View style={pm.group}><Text style={pm.label}>Output Quantity (e.g., No. of pizzas)</Text><TextInput style={pm.input} value={String(formData.outputQuantity ?? '')} onChangeText={v => setFormData({ ...formData, outputQuantity: v })} keyboardType="numeric" /></View>
                <View style={pm.group}><Text style={pm.label}>Expiry Days</Text><TextInput style={pm.input} value={String(formData.expiryDays ?? '')} onChangeText={v => setFormData({ ...formData, expiryDays: v })} keyboardType="numeric" /></View>
              </View>

              <View style={pm.ingWrap}>
                <Text style={pm.ingTitle}>Ingredients List</Text>
                <View style={pm.ingHdrRow}>
                  <Text style={[pm.ingHdr, { flex: 2 }]}>Product Name</Text>
                  <Text style={[pm.ingHdr, { flex: 1.3 }]}>Unit</Text>
                  <Text style={[pm.ingHdr, { flex: 1 }]}>Quantity</Text>
                  <Text style={[pm.ingHdr, { width: 70, textAlign: 'center' }]}>Action</Text>
                </View>
                {ingredients.map((row, i) => (
                  <View key={i} style={pm.ingRow}>
                    <TouchableOpacity style={[pm.selector, { flex: 2 }]} onPress={() => { setActiveIngredientIndex(i); setShowProductPicker(true); }}>
                      <Text style={pm.selectorTxt} numberOfLines={1}>{row.productName || 'Select Product'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[pm.selector, { flex: 1.3 }]} onPress={() => { setActiveIngredientIndex(i); setShowPackagePicker(true); }}>
                      <Text style={pm.selectorTxt} numberOfLines={1}>{row.packagingName || 'Select Unit'}</Text>
                    </TouchableOpacity>
                    <TextInput style={[pm.input, { flex: 1, minWidth: 80 }]} value={String(row.quantity ?? '')} onChangeText={v => setIngredient(i, { quantity: v })} keyboardType="numeric" />
                    <TouchableOpacity style={pm.delSmall} onPress={() => removeIngredient(i)}><Trash2 size={14} color={C.danger} /></TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={pm.addRowBtn} onPress={addIngredient}><Plus size={16} color={C.primary} /><Text style={pm.addRowTxt}>Add Ingredient</Text></TouchableOpacity>
              </View>
            </ScrollView>
            <View style={pm.footer}>
              <TouchableOpacity style={pm.cancelBtn} onPress={() => setShowForm(false)}><Text style={pm.cancelTxt}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={pm.saveBtn} onPress={save} disabled={saving}>{saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={pm.saveTxt}>Save</Text>}</TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showGenerate} transparent animationType="fade" onRequestClose={() => setShowGenerate(false)}>
        <View style={pm.overlay}><View style={pm.prompt}><Text style={pm.promptTitle}>Generate Batch from {activeRow?.name ?? 'Pre-Mix'}</Text><Text style={pm.promptSub}>Enter batch details:</Text>
          <TextInput style={pm.input} placeholder="Batch Name" value={genBatchName} onChangeText={setGenBatchName} />
          <TextInput style={pm.input} placeholder="Quantity to Generate" value={genQty} onChangeText={setGenQty} keyboardType="numeric" />
          <View style={pm.promptFooter}><TouchableOpacity onPress={() => setShowGenerate(false)}><Text style={pm.linkBtn}>Cancel</Text></TouchableOpacity><TouchableOpacity onPress={submitGenerate}><Text style={pm.linkBtn}>Generate Batch</Text></TouchableOpacity></View>
        </View></View>
      </Modal>

      <Modal visible={showConsume} transparent animationType="fade" onRequestClose={() => setShowConsume(false)}>
        <View style={pm.overlay}><View style={pm.prompt}><Text style={pm.promptTitle}>Consume {activeRow?.name ?? 'Pre-Mix'}</Text><Text style={pm.promptSub}>Enter the quantity to consume:</Text>
          <TextInput style={pm.input} placeholder="Quantity" value={consumeQty} onChangeText={setConsumeQty} keyboardType="numeric" />
          <View style={pm.promptFooter}><TouchableOpacity onPress={() => setShowConsume(false)}><Text style={pm.linkBtn}>Cancel</Text></TouchableOpacity><TouchableOpacity onPress={submitConsume}><Text style={pm.linkBtn}>Consume</Text></TouchableOpacity></View>
        </View></View>
      </Modal>

      <PickerSheet visible={showProductPicker} onClose={() => setShowProductPicker(false)} title="Select Product"
        items={products} selectedValue={activeIngredientIndex >= 0 ? ingredients[activeIngredientIndex]?.productId : undefined}
        onSelect={(v, l) => { if (activeIngredientIndex >= 0) setIngredient(activeIngredientIndex, { productId: v, productName: l }); }} />
      <PickerSheet visible={showPackagePicker} onClose={() => setShowPackagePicker(false)} title="Select Unit"
        items={packagingOptions} selectedValue={activeIngredientIndex >= 0 ? ingredients[activeIngredientIndex]?.packagingId : undefined}
        onSelect={(v, l) => { if (activeIngredientIndex >= 0) setIngredient(activeIngredientIndex, { packagingId: v, packagingName: l }); }} />
    </View>
  );
}
const mx = StyleSheet.create({
  card:       { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 14 },
  cardTop:    { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  iconBox:    { width: 50, height: 50, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  previewImage:{ width: '100%', height: '100%', borderRadius: 12 },
  iconTxt:    { fontSize: 22, fontWeight: '800', color: '#fff' },
  name:       { fontSize: 17, fontWeight: '700', color: C.text },
  codeTxt:    { fontSize: 13, color: C.textSec, marginTop: 2 },
  perishBadge:{ backgroundColor: C.dangerBg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 14, alignSelf: 'flex-start' },
  perishTxt:  { fontSize: 12, color: C.danger, fontWeight: '600' },
  chipsRow:   { flexDirection: 'row', gap: 10, marginBottom: 14 },
  chip:       { flex: 1, borderRadius: 10, padding: 10, alignItems: 'center' },
  chipLabel:  { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  chipVal:    { fontSize: 15, fontWeight: '800', marginTop: 3 },
  footer:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 },
  updLabel:   { fontSize: 11, color: C.textMut },
  updVal:     { fontSize: 13, color: C.text, fontWeight: '600' },
  btnRow:     { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  actBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  editActBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#e3f0fb', backgroundColor: '#f0f8ff' },
  delActBtn:  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#fde8e8', backgroundColor: '#fff5f5' },
  actTxt:     { fontSize: 12, fontWeight: '600', color: C.textSec },
});

const pm = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 1200, maxHeight: '92%', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border },
  hdr: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderBottomColor: C.border },
  hdrTitle: { fontSize: 22, fontWeight: '700', color: C.text },
  body: { padding: 18 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  group: { width: '48%' },
  imageGroup: { width: '100%' },
  label: { fontSize: 13, color: C.textSec, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#bcc9d2', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: C.text, backgroundColor: '#fff' },
  imagePicker: { width: 264, height: 110, borderWidth: 1, borderColor: '#bcc9d2', borderRadius: 8, backgroundColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  imagePreview: { width: '100%', height: '100%' },
  imagePlaceholderWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  imagePlaceholderIcon: { fontSize: 30, color: C.primary, marginBottom: 4 },
  imagePlaceholderTxt: { fontSize: 12, color: C.textSec, fontWeight: '500' },
  imagePlaceholderSub: { fontSize: 11, color: C.textMut, marginTop: 4, textAlign: 'center' },
  ingWrap: { marginTop: 16, borderWidth: 1, borderColor: C.border, borderRadius: 14, overflow: 'hidden' },
  ingTitle: { fontSize: 18, fontWeight: '700', color: C.text, padding: 14, backgroundColor: '#f7f9fb', borderBottomWidth: 1, borderBottomColor: C.border },
  ingHdrRow: { flexDirection: 'row', backgroundColor: '#f8fafc', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border },
  ingHdr: { fontSize: 13, color: C.text, fontWeight: '700', textAlign: 'center' },
  ingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderBottomWidth: 1, borderBottomColor: '#edf2f5' },
  selector: { borderWidth: 1, borderColor: '#bcc9d2', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10, backgroundColor: '#fff' },
  selectorTxt: { fontSize: 13, color: C.textSec, fontWeight: '500' },
  delSmall: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: '#fde8e8', backgroundColor: '#fff5f5', alignItems: 'center', justifyContent: 'center' },
  addRowBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', margin: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  addRowTxt: { color: C.primary, fontWeight: '700', fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 40, padding: 16, borderTopWidth: 1, borderTopColor: C.border },
  cancelBtn: { minWidth: 120, paddingVertical: 11, borderRadius: 22, borderWidth: 1, borderColor: C.border, alignItems: 'center', backgroundColor: '#fff' },
  cancelTxt: { color: C.textSec, fontWeight: '700', fontSize: 14 },
  saveBtn: { minWidth: 120, paddingVertical: 11, borderRadius: 22, alignItems: 'center', backgroundColor: C.primary },
  saveTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  prompt: { width: '100%', maxWidth: 520, backgroundColor: C.card, borderRadius: 10, padding: 20, borderWidth: 1, borderColor: C.border },
  promptTitle: { fontSize: 26, fontWeight: '600', color: '#333', marginBottom: 8 },
  promptSub: { fontSize: 14, color: '#555', marginBottom: 10 },
  promptFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 22, marginTop: 12 },
  linkBtn: { fontSize: 16, color: C.primary, fontWeight: '600' },
});

// ─── PRICING MODULE ───────────────────────────────────────────────────────────
const PRICING_COLS: ColDef[] = [
  { key: '__index',         label: 'Sr. No',       width: 65 },
  { key: 'type',            label: 'Type',         width: 90 },
  { key: '__itemName',      label: 'Item',         width: 170 },
  { key: 'costUnitPrice',   label: 'Cost Price',   width: 110, type: 'number' },
  { key: 'sellingUnitPrice',label: 'Selling Price',width: 125, type: 'number' },
  { key: 'margin',          label: 'Margin',       width: 100, type: 'number' },
  { key: '__actions',       label: 'Action',       width: 80,  type: 'actions' },
];

function PricingView() {
  const ep = '/inventory/product/pricing';
  const m  = useModule(ep, 'pricing');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() =>
    search.trim() ? m.data.filter(r => JSON.stringify(r).toLowerCase().includes(search.toLowerCase())) : m.data,
    [m.data, search]);

  const pagedFiltered = useMemo(() =>
    filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize), [filtered, m.page, m.pageSize]);

  // Patch renderCell for __itemName
  const colsWithItemName: ColDef[] = PRICING_COLS.map(c =>
    c.key === '__itemName' ? { ...c, key: 'productModel.name' } : c);

  const enrichedCols = colsWithItemName.map(c => c.key === 'productModel.name'
    ? { ...c, key: '__itemName_resolved' } : c);

  return (
    <View style={g.root}>
      <ScreenHeader title="Pricing" onRefresh={m.load}
        extra={
          <View style={g.searchBar}>
            <Search size={14} color={C.textMut} />
            <TextInput style={[g.searchInput, { flex: 1, paddingVertical: 4 }]}
              placeholder="Search By Product" value={search} onChangeText={setSearch}
              placeholderTextColor={C.textMut} />
          </View>
        }
      />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="pricing"
              columns={[
                { key: '__index',          label: 'Sr. No',        width: 65 },
                { key: 'type',             label: 'Type',          width: 90 },
                { key: 'itemName',         label: 'Item',          width: 190 },
                { key: 'costUnitPrice',    label: 'Cost Price',    width: 110, type: 'number' },
                { key: 'sellingUnitPrice', label: 'Selling Price', width: 125, type: 'number' },
                { key: 'margin',           label: 'Margin',        width: 100, type: 'number' },
                { key: '__actions',        label: 'Action',        width: 75,  type: 'actions' },
              ]}
              rows={pagedFiltered.map(r => ({
                ...r,
                type:     String(r.type ?? '-').toUpperCase(),
                itemName: r.menuModel?.name ?? r.productModel?.name ?? r.product?.name ?? r.menu?.name ?? '-',
                margin:   r.margin ?? (Number(r.sellingUnitPrice ?? 0) - Number(r.costUnitPrice ?? 0)),
              }))}
              page={m.page} pageSize={m.pageSize} total={filtered.length} onPage={m.setPage}
              onDelete={m.handleDelete}
            />
          </ScrollView>
        )}
    </View>
  );
}

// ─── PACKAGE TYPE MODULE ──────────────────────────────────────────────────────
const PKG_FIELDS: FieldDef[] = [
  { key: 'name',             label: 'Package Name',     type: 'text' },
  { key: 'abbreviation',     label: 'Abbreviation',     type: 'text' },
  { key: 'conversionRate',   label: 'Conversion Rate',  type: 'number' },
  { key: 'conversionDetail', label: 'Conversion Detail',type: 'text' },
  { key: 'primaryUnit',      label: 'Primary Unit',     type: 'text' },
  { key: 'secondaryUnit',    label: 'Secondary Unit',   type: 'text' },
];

function PackageTypeView() {
  const ep = '/inventory/product/packaging-type';
  const m  = useModule(ep, 'package_type');
  const [showForm, setShowForm] = useState(false);
  const [editRow,  setEditRow]  = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving,   setSaving]   = useState(false);

  useEffect(() => { m.load({ isTax: true }); }, []);

  const openAdd  = () => { setEditRow(null); setFormData({ name: '', abbreviation: '', conversionRate: '', conversionDetail: '', primaryUnit: '', secondaryUnit: '' }); setShowForm(true); };
  const openEdit = (row: any) => { setEditRow(row); setFormData({ name: row.name ?? '', abbreviation: row.abbreviation ?? '', conversionRate: String(row.conversionRate ?? ''), conversionDetail: row.conversionDetail ?? '', primaryUnit: row.primaryUnit ?? '', secondaryUnit: row.secondaryUnit ?? '' }); setShowForm(true); };
  const save = async () => {
    setSaving(true);
    try {
      if (editRow?.id) await apiService.patch(`${ep}/${editRow.id}`, formData);
      else             await apiService.post(ep, formData);
      setShowForm(false); m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Package Type" onAdd={openAdd} addLabel="Add Package Type" onRefresh={m.load} />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="pkg"
              columns={[
                { key: '__index',          label: 'Sr. No',          width: 65 },
                { key: 'name',             label: 'Package name',    width: 130 },
                { key: 'abbreviation',     label: 'Abbreviation',    width: 110 },
                { key: 'conversionRate',   label: 'Conversion Rate', width: 130, type: 'number' },
                { key: 'conversionDetail', label: 'Conv. detail',    width: 150 },
                { key: 'primaryUnit',      label: 'Primary Unit',    width: 115 },
                { key: 'secondaryUnit',    label: 'Secondary Unit',  width: 125 },
                { key: '__actions',        label: 'Action',          width: 80, type: 'actions' },
              ]}
              rows={m.pagedData} page={m.page} pageSize={m.pageSize} total={m.data.length} onPage={m.setPage}
              onEdit={openEdit} onDelete={m.handleDelete}
            />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)}
        title={editRow ? 'Edit Package Type' : 'Add Package Type'} fields={PKG_FIELDS}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}

// ─── PURCHASE MODULE ──────────────────────────────────────────────────────────
function PurchaseView() {
  const ep = '/inventory/purchase';
  const m  = useModule(ep, 'purchase');
  const [showForm, setShowForm] = useState(false);
  const [editRow,  setEditRow]  = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving,   setSaving]   = useState(false);

  const openAdd  = () => { setEditRow(null); setFormData({ orderNumber: '', invoiceType: 'cash', finalAmount: '', paidAmount: '' }); setShowForm(true); };
  const openEdit = (row: any) => { setEditRow(row); setFormData({ orderNumber: row.orderNumber ?? '', invoiceType: row.invoiceType ?? 'cash', finalAmount: String(row.finalAmount ?? ''), paidAmount: String(row.paidAmount ?? '') }); setShowForm(true); };
  const save = async () => {
    setSaving(true);
    try {
      if (editRow?.id) await apiService.patch(`${ep}/${editRow.id}`, formData);
      else             await apiService.post(ep, formData);
      setShowForm(false); m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Purchase Report" subtitle="View and manage purchase orders"
        onAdd={openAdd} addLabel="Add Purchase" onRefresh={m.load}
        extra={
          <TouchableOpacity style={sh.iconBtn} onPress={() => Alert.alert('Print', 'Print preview coming soon')}>
            <Printer size={16} color={C.textSec} />
          </TouchableOpacity>
        }
      />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="pur"
              columns={[
                { key: 'date',          label: 'Date',            width: 110, type: 'date' },
                { key: 'orderNumber',   label: 'Order Number',    width: 140 },
                { key: 'vendorName',    label: 'Vendor Name',     width: 130 },
                { key: 'finalAmount',   label: 'Total Amount',    width: 120, type: 'number' },
                { key: 'paidAmount',    label: 'Paid Amount',     width: 115, type: 'number' },
                { key: 'invoiceType',   label: 'Invoice Type',    width: 100 },
                { key: 'paymentStatus', label: 'Payment Status',  width: 125, type: 'badge' },
                { key: 'status',        label: 'Receive Status',  width: 125, type: 'badge' },
                { key: '__actions',     label: 'Action',          width: 80,  type: 'actions' },
              ]}
              rows={m.pagedData.map(r => ({
                ...r,
                date: firstPath(r, ['date', 'createdAt', 'created_at'], null),
                orderNumber: firstPath(r, ['orderNumber', 'invoiceNumber', 'order_number'], '-'),
                vendorName: firstPath(r, ['vendorModel.name', 'vendor.name'], '-'),
                finalAmount: firstPath(r, ['finalAmount', 'amount', 'grandTotal'], 0),
                paidAmount: firstPath(r, ['paidAmount', 'payingAmount'], 0),
                invoiceType: cap(String(firstPath(r, ['invoiceType', 'type'], '') || '')),
                paymentStatus: firstPath(r, ['paymentStatus', 'status'], '-'),
                status: firstPath(r, ['status', 'receiveStatus'], '-'),
              }))}
              page={m.page} pageSize={m.pageSize} total={m.data.length} onPage={m.setPage}
              onEdit={openEdit} onDelete={m.handleDelete} onAction={() => Alert.alert('Print', 'Invoice preview')}
            />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)}
        title={editRow ? 'Edit Purchase' : 'Add Purchase'}
        fields={[
          { key: 'orderNumber', label: 'Order Number', type: 'text' },
          { key: 'invoiceType', label: 'Invoice Type', type: 'select', options: ['cash', 'credit'] },
          { key: 'finalAmount', label: 'Total Amount', type: 'number' },
          { key: 'paidAmount',  label: 'Paid Amount',  type: 'number' },
        ]}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}

// ─── PURCHASE RETURN MODULE ───────────────────────────────────────────────────
function PurchaseReturnView() {
  const ep          = '/inventory/purchase-return';
  const m           = useModule(ep, 'purchase_return');
  const [branch, setBranch] = useState('');
  const [vendor, setVendor] = useState('');
  const [branches,  setBranches]  = useState<{ label: string; value: string }[]>([]);
  const [vendors,   setVendors]   = useState<{ label: string; value: string }[]>([]);
  const [showForm,  setShowForm]  = useState(false);
  const [formData,  setFormData]  = useState<any>({});
  const [saving,    setSaving]    = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [br, vr] = await Promise.all([
          apiService.get('/admin/branch'),
          apiService.get('/inventory/vendor'),
        ]);
        const ba: any[] = Array.isArray(br?.data) ? br.data : Array.isArray(br) ? br : [];
        const va: any[] = Array.isArray(vr?.data) ? vr.data : Array.isArray(vr) ? vr : [];
        setBranches(ba.map(b => ({ label: b.name, value: b.id ?? b._id })));
        setVendors(va.map(v => ({ label: v.name, value: v.id ?? v._id })));
      } catch (_) {}
    })();
  }, []);

  const filtered = useMemo(() => {
    let d = m.data;
    if (branch) d = d.filter(r => (r.branchModel?.id ?? r.branch_id) === branch);
    if (vendor) d = d.filter(r => (r.vendorModel?.id ?? r.vendor_id) === vendor);
    return d;
  }, [m.data, branch, vendor]);

  const pagedFiltered = useMemo(() =>
    filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize), [filtered, m.page, m.pageSize]);

  const save = async () => {
    setSaving(true);
    try { await apiService.post(ep, formData); setShowForm(false); m.load(); }
    catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      {/* Filter bar */}
      <View style={g.filterBar}>
        <DropdownFilter label="Branch" value={branch} items={branches} onChange={(v) => setBranch(v)} />
        <DropdownFilter label="Vendor" value={vendor} items={vendors}  onChange={(v) => setVendor(v)} />
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={sh.iconBtn} onPress={() => Alert.alert('Export', 'Excel export coming soon')}>
          <Download size={16} color={C.textSec} />
        </TouchableOpacity>
        <TouchableOpacity style={sh.addBtn} onPress={() => { setFormData({ orderNumber: '', totalAmount: '' }); setShowForm(true); }}>
          <Plus size={16} color="#fff" />
          <Text style={sh.addTxt}>Add Purchase Return</Text>
        </TouchableOpacity>
      </View>
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="pr"
              columns={[
                { key: '__index',         label: 'Sr. No',    width: 65 },
                { key: 'date',            label: 'Date',      width: 110, type: 'date' },
                { key: 'orderNumber',     label: 'Order No',  width: 140 },
                { key: 'vendorName',      label: 'Vendor',    width: 130 },
                { key: 'totalAmount',     label: 'Amount',    width: 120, type: 'number' },
                { key: 'status',          label: 'Status',    width: 100, type: 'badge' },
                { key: '__actions',       label: 'Action',    width: 70,  type: 'actions' },
              ]}
              rows={pagedFiltered.map(r => ({
                ...r,
                date: firstPath(r, ['date', 'createdAt', 'created_at'], null),
                orderNumber: firstPath(r, ['orderNumber', 'order_number'], '-'),
                vendorName: firstPath(r, ['vendorModel.name', 'vendor.name'], '-'),
                totalAmount: firstPath(r, ['totalAmount', 'amount', 'finalAmount'], 0),
                status: firstPath(r, ['status'], '-'),
              }))}
              page={m.page} pageSize={m.pageSize} total={filtered.length} onPage={m.setPage}
              onDelete={m.handleDelete}
            />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)} title="Add Purchase Return"
        fields={[{ key: 'orderNumber', label: 'Order Number', type: 'text' }, { key: 'totalAmount', label: 'Total Amount', type: 'number' }]}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}

// ─── TRANSFER STOCK MODULE ────────────────────────────────────────────────────
function TransferStockView() {
  const ep = '/inventory/transfer-stock';
  const m  = useModule(ep, 'transfer_stock');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [saving,   setSaving]   = useState(false);

  const save = async () => {
    setSaving(true);
    try { await apiService.post(ep, formData); setShowForm(false); m.load(); }
    catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Transfer List" onAdd={() => { setFormData({ quantity: '', note: '' }); setShowForm(true); }} addLabel="Transfer" onRefresh={m.load} />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="ts"
              columns={[
                { key: '__index',          label: 'Sr. No',     width: 65 },
                { key: 'createdAt',        label: 'Date',       width: 110, type: 'date' },
                { key: 'fromBranchName',   label: 'From',       width: 140 },
                { key: 'toBranchName',     label: 'To',         width: 140 },
                { key: 'quantity',         label: 'Qty',        width: 80 },
                { key: 'status',           label: 'Status',     width: 100, type: 'badge' },
                { key: '__actions',        label: 'Action',     width: 70,  type: 'actions' },
              ]}
              rows={m.pagedData.map(r => ({
                ...r,
                createdAt: firstPath(r, ['date', 'createdAt', 'created_at'], null),
                fromBranchName: firstPath(r, ['fromBranchModel.name', 'fromBranch.name', 'from_branch.name'], '-'),
                toBranchName:   firstPath(r, ['toBranchModel.name', 'toBranch.name', 'to_branch.name'], '-'),
                quantity: firstPath(r, ['quantity'], firstPath(r, ['items.0.quantity', 'transfer_stock_item.0.quantity'], 0)),
                status: firstPath(r, ['status'], '-'),
              }))}
              page={m.page} pageSize={m.pageSize} total={m.data.length} onPage={m.setPage}
              onDelete={m.handleDelete}
            />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)} title="Add Transfer"
        fields={[{ key: 'quantity', label: 'Quantity', type: 'number' }, { key: 'note', label: 'Note', type: 'text' }]}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}

// ─── VENDOR MODULE ────────────────────────────────────────────────────────────
const VENDOR_FIELDS: FieldDef[] = [
  { key: 'name',      label: 'Vendor Name',      type: 'text' },
  { key: 'phone',     label: 'Phone Number',      type: 'text' },
  { key: 'email',     label: 'Email Id',          type: 'text' },
  { key: 'otherInfo', label: 'Other Information', type: 'text' },
];

function VendorView() {
  const ep = '/inventory/vendor';
  const m  = useModule(ep, 'vendor');
  const [showForm, setShowForm] = useState(false);
  const [editRow,  setEditRow]  = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving,   setSaving]   = useState(false);

  const openAdd  = () => { setEditRow(null); setFormData({ name: '', phone: '', email: '', otherInfo: '' }); setShowForm(true); };
  const openEdit = (row: any) => { setEditRow(row); setFormData({ name: row.name ?? '', phone: row.phone ?? '', email: row.email ?? '', otherInfo: row.otherInfo ?? row.info ?? '' }); setShowForm(true); };
  const save = async () => {
    setSaving(true);
    try {
      if (editRow?.id) await apiService.patch(`${ep}/${editRow.id}`, formData);
      else             await apiService.post(ep, formData);
      setShowForm(false); m.load();
    } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      <ScreenHeader title="Vendor" onAdd={openAdd} addLabel="Add vendor" onRefresh={m.load} />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="vendor"
              columns={[
                { key: 'name',      label: 'Vendor Name',      width: 155 },
                { key: 'phone',     label: 'Phone Number',     width: 135 },
                { key: 'email',     label: 'Email Id',         width: 185 },
                { key: 'otherInfo', label: 'Other Information',width: 200 },
                { key: '__actions', label: 'Action',           width: 80, type: 'actions' },
              ]}
              rows={m.pagedData.map(r => ({
                ...r,
                otherInfo: firstPath(r, ['otherInfo', 'info', 'desc'], '-'),
              }))}
              page={m.page} pageSize={m.pageSize} total={m.data.length} onPage={m.setPage}
              onEdit={openEdit} onDelete={m.handleDelete}
            />
          </ScrollView>
        )}
      <FormModal visible={showForm} onClose={() => setShowForm(false)}
        title={editRow ? 'Edit Vendor' : 'Add Vendor'} fields={VENDOR_FIELDS}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}

// ─── RECEIVE STOCK MODULE ─────────────────────────────────────────────────────
const RECEIVE_TYPES    = [{ label: 'Purchase', value: 'purchase' }, { label: 'Transfer', value: 'transfer' }];
const RECEIVE_STATUSES = [{ label: 'Pending',  value: 'pending'  }, { label: 'Received', value: 'received' }];

function ReceiveStockView() {
  const ep = '/inventory/receive-stock';
  const m  = useModule(ep, 'receive_stock');
  const [typeFilter,   setTypeFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [branches, setBranches] = useState<{ label: string; value: string }[]>([]);
  const { width } = useWindowDimensions();

  const resolveUserName = (value: any) => {
    const direct = String(firstPath(value, ['userName', 'user_name', 'name'], '') || '').trim();
    if (direct) return direct;

    const firstName = String(firstPath(value, [
      'adminDetail.firstName',
      'adminDetail.first_name',
      'admin_detail.firstName',
      'admin_detail.first_name',
      'adminModel.firstName',
      'admin_model.firstName',
      'employee.firstName',
      'employee.first_name',
      'employeeModel.firstName',
      'employee_model.firstName',
    ], '') || '').trim();
    const lastName = String(firstPath(value, [
      'adminDetail.lastName',
      'adminDetail.last_name',
      'admin_detail.lastName',
      'admin_detail.last_name',
      'adminModel.lastName',
      'admin_model.lastName',
      'employee.lastName',
      'employee.last_name',
      'employeeModel.lastName',
      'employee_model.lastName',
    ], '') || '').trim();

    return [firstName, lastName].filter(Boolean).join(' ');
  };

  useEffect(() => {
    (async () => {
      try {
        const resp = await apiService.get('/admin/branch');
        const list: any[] = Array.isArray(resp?.data) ? resp.data : Array.isArray(resp?.data?.data) ? resp.data.data : Array.isArray(resp) ? resp : [];
        setBranches(list.map((b: any) => ({ label: b.name, value: b.id ?? b._id })));
      } catch (_) {}
    })();
  }, []);

  const filtered = useMemo(() => {
    let d = m.data;
    if (typeFilter)   d = d.filter(r => (r.type ?? '').toLowerCase() === typeFilter);
    if (statusFilter) d = d.filter(r => (r.status ?? '').toLowerCase() === statusFilter);
    if (branchFilter) d = d.filter(r => firstPath(r, ['branchId', 'branch_id', 'purchaseModel.branchId', 'purchase.branch_id', 'transferStockModel.toBranchId', 'transfer_stock.to_branch_id'], '') === branchFilter);
    return d;
  }, [m.data, typeFilter, statusFilter, branchFilter]);

  const paged = useMemo(() => filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize), [filtered, m.page, m.pageSize]);
  const contentWidth = Math.max(width - 32, 280);
  const cardWidth = width >= 980
    ? (contentWidth - 24) / 3
    : width >= 700
      ? (contentWidth - 12) / 2
      : contentWidth;

  const handleAccept = async (row: any) => {
    const id = row?.id ?? row?._id;
    if (!id) return;
    Alert.alert('Accept', 'Mark this stock as received?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Accept', onPress: async () => {
          try {
            await apiService.patch(`${ep}/${id}`, { status: 'received' });
            m.load();
          } catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Failed'); }
        },
      },
    ]);
  };

  return (
    <View style={g.root}>
      {/* Filter bar */}
      <View style={g.filterBar}>
        <DropdownFilter label="Type"   value={typeFilter}   items={RECEIVE_TYPES}    onChange={v => setTypeFilter(v)} />
        <DropdownFilter label="Status" value={statusFilter} items={RECEIVE_STATUSES} onChange={v => setStatusFilter(v)} />
        <DropdownFilter label="Branch" value={branchFilter} items={branches} onChange={v => setBranchFilter(v)} />
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={sh.iconBtn} onPress={m.load}>
          <RefreshCw size={16} color={C.textSec} />
        </TouchableOpacity>
      </View>

      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : paged.length === 0
          ? <Center><Text style={g.emptyTxt}>No Data</Text></Center>
          : (
            <ScrollView contentContainerStyle={[g.pad, g.cardGrid]}>
              {paged.map((row, index) => {
                const status = String(firstPath(row, ['status'], 'pending') || 'pending').toLowerCase();
                const type = String(firstPath(row, ['type'], '-') || '-');
                const date = firstPath(row, ['createdAt', 'created_at', 'date'], null);
                const orderNumber = type === 'transfer'
                  ? firstPath(row, ['transferStockModel.transferNumber', 'transferStockModel.transfer_number', 'transfer_stock.transferNumber', 'transfer_stock.transfer_number'], '')
                  : firstPath(row, ['purchaseModel.orderNumber', 'purchaseModel.order_number', 'purchase.orderNumber', 'purchase.order_number', 'orderNumber', 'order_number'], '');
                const requestedBy = resolveUserName(firstPath(row, ['requestedBy', 'requested_by'], null));
                const receivedBy = resolveUserName(firstPath(row, ['receivedBy', 'received_by'], null));
                const fromBranch = firstPath(row, ['transferStockModel.fromBranch.name', 'transferStockModel.from_branch.name', 'transfer_stock.from_branch.name'], '');
                return (
                  <View key={`receive-card-${index}`} style={[rc.card, { width: cardWidth }]}>
                    <View style={rc.typeBand}>
                      <Text style={rc.typeLabel}>Request Type: </Text>
                      <Text style={rc.typeValue}>{type}</Text>
                    </View>
                    <View style={rc.metaWrap}>
                      <Text style={rc.metaText}>Date : <Text style={rc.metaStrong}>{date ? fmtDate(date) : ''}</Text></Text>
                      <Text style={rc.metaText}>Order Number : <Text style={rc.metaStrong}>{orderNumber}</Text></Text>
                      {type === 'transfer' ? <Text style={rc.metaText}>From Branch : <Text style={rc.metaStrong}>{fromBranch}</Text></Text> : null}
                      <Text style={rc.metaText}>Requested : <Text style={rc.metaStrong}>{requestedBy}</Text></Text>
                      {status !== 'pending' ? <Text style={rc.metaText}>Received By : <Text style={rc.metaStrong}>{receivedBy}</Text></Text> : null}
                      <Text style={rc.metaText}>Received Status <Text style={[rc.metaStrong, { color: status === 'pending' ? C.danger : C.primary }]}>{status}</Text></Text>
                    </View>
                    <TouchableOpacity style={rc.acceptBtn} onPress={() => handleAccept(row)} disabled={status === 'received'}>
                      <Text style={rc.acceptTxt}>{status === 'received' ? 'RECEIVED' : 'ACCEPT'}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
              <View style={[dt.pgRow, { width: '100%' }]}>
                <Text style={dt.pgTxt}>
                  {filtered.length > 0
                    ? `${(m.page - 1) * m.pageSize + 1} – ${Math.min(m.page * m.pageSize, filtered.length)} of ${filtered.length}`
                    : '0 results'}
                </Text>
                <View style={dt.pgCtrl}>
                  <TouchableOpacity style={[dt.pgBtn, m.page <= 1 && dt.pgBtnDis]} onPress={() => m.page > 1 && m.setPage(m.page - 1)} disabled={m.page <= 1}>
                    <ChevronLeft size={17} color={C.textSec} />
                  </TouchableOpacity>
                  <Text style={dt.pgNum}>{m.page} / {Math.max(1, Math.ceil(filtered.length / m.pageSize))}</Text>
                  <TouchableOpacity style={[dt.pgBtn, m.page >= Math.ceil(filtered.length / m.pageSize) && dt.pgBtnDis]} onPress={() => m.page < Math.ceil(filtered.length / m.pageSize) && m.setPage(m.page + 1)} disabled={m.page >= Math.ceil(filtered.length / m.pageSize)}>
                    <ChevronRight size={17} color={C.textSec} />
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          )
      }
    </View>
  );
}
const rc = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 6, borderWidth: 1, borderColor: C.border, padding: 10, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  typeBand: { height: 55, backgroundColor: '#e9f8f8', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginBottom: 10 },
  typeLabel: { fontSize: 14, color: C.textSec },
  typeValue: { fontSize: 16, fontWeight: '700', color: C.text },
  metaWrap: { alignItems: 'flex-start', gap: 5, marginBottom: 18 },
  metaText: { fontSize: 12, color: C.textSec, lineHeight: 18 },
  metaStrong: { color: C.text, fontWeight: '500' },
  acceptBtn: { backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', height: 30, opacity: 1 },
  acceptTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
});

// ─── BULK STOCK MODULE ────────────────────────────────────────────────────────
function BulkStockView() {
  const ep = '/inventory/used-ingredients';
  const m  = useModule(ep, 'bulk_stock');
  const { width, height } = useWindowDimensions();
  const [activeRow,  setActiveRow]  = useState<any>(null);
  const [showAction, setShowAction] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [detailData, setDetailData] = useState<any>(null);
  const [menuAnchor, setMenuAnchor] = useState({ x: 120, y: 120 });

  const getDetailPayload = async (row: any) => {
    const id = row?.id ?? row?._id;
    if (!id) return null;
    const resp = await apiService.get(`${ep}/${id}`);
    const data = resp?.data ?? resp;
    return data?.data ?? data;
  };

  const getDetailItems = (src: any): any[] => {
    const items = firstPath(src, ['ingredients', 'items', 'details'], []);
    return Array.isArray(items) ? items : [];
  };

  const buildRowPrintHtml = (row: any) => {
    const stamp = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const detailRows = getDetailItems(row).map((it: any) => {
      const name = firstPath(it, ['productModel.name', 'product.name', 'menuModel.name', 'menu.name', 'product_name'], '-');
      const pkg = firstPath(it, ['packageTypeModel.name', 'packaging_type.name', 'packaging_type_name'], '-');
      const qty = String(firstPath(it, ['quantity'], '-'));
      const reason = firstPath(it, ['resone', 'reason'], '-');
      return `<tr><td>${name}</td><td>${pkg}</td><td>${qty}</td><td>${reason}</td></tr>`;
    }).join('');

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Stock View</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 18px; color: #0f2333; }
    .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .brand { font-size: 22px; font-weight: 800; color: #1a4645; }
    .title { font-size: 22px; font-weight: 800; margin: 8px 0 10px; color: #1a4645; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th { background: #1a4645; color: #fff; text-align: left; font-size: 12px; padding: 8px; }
    td { border: 1px solid #8fb1b7; font-size: 12px; padding: 7px 8px; vertical-align: top; }
    tbody tr:nth-child(even) { background: #f4f8f9; }
    .footer { margin-top: 8px; font-size: 11px; color: #556c79; }
    @media print { body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="top"><div class="brand">RMS</div><div>${stamp}</div></div>
  <div class="title">Stock View</div>
  <table>
    <thead><tr><th style="width:30%">Date</th><th>Reason</th></tr></thead>
    <tbody><tr><td>${fmtDate(firstPath(row, ['date', 'createdAt', 'created_at'], ''))}</td><td>${firstPath(row, ['reason', 'desc', 'note'], '-')}</td></tr></tbody>
  </table>
  <table>
    <thead><tr><th>Product Name</th><th>Product Package</th><th>Quantity</th><th>Reason</th></tr></thead>
    <tbody>${detailRows || '<tr><td colspan="4">No details</td></tr>'}</tbody>
  </table>
  <div class="footer">Generated on ${stamp}</div>
</body>
</html>`;
  };

  const openPrintWindow = (html: string) => {
    const w: any = (globalThis as any)?.window;
    if (!w?.open) {
      Alert.alert('Print', 'Print is available on web view only.');
      return;
    }
    const printWin = w.open('', '_blank', 'width=1080,height=780');
    if (!printWin) {
      Alert.alert('Print', 'Popup blocked. Please allow popups to print.');
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  const handleView = async (row: any) => {
    try {
      const detail = await getDetailPayload(row);
      setDetailData(detail || row);
      setShowDetail(true);
    } catch {
      Alert.alert('Stock View', 'Failed to load details');
    }
  };

  const handlePrint = async (row: any) => {
    try {
      const detail = await getDetailPayload(row);
      openPrintWindow(buildRowPrintHtml(detail || row));
    } catch {
      Alert.alert('Print', 'Failed to generate print report');
    }
  };

  const actionLeft = Math.max(12, Math.min(menuAnchor.x - 115, width - 140));
  const actionTop = Math.max(12, Math.min(menuAnchor.y + 6, height - 120));

  return (
    <View style={g.root}>
      <ScreenHeader title="Bulk Stock Update" />
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="bs"
              columns={[
                { key: '__index',   label: 'Sr. No',     width: 65 },
                { key: 'createdAt', label: 'Date',        width: 130, type: 'date' },
                { key: 'quantity',  label: 'Quantity',    width: 90  },
                { key: 'reason',    label: 'Reason',      width: 210 },
                { key: '__actions', label: 'Action',      width: 80,  type: 'actions' },
              ]}
              rows={m.pagedData.map(r => ({
                ...r,
                createdAt: firstPath(r, ['date', 'createdAt', 'created_at'], null),
                quantity: firstPath(r, ['quantity'], 0),
                reason: firstPath(r, ['reason', 'desc', 'note'], '-'),
              }))}
              page={m.page} pageSize={m.pageSize} total={m.data.length} onPage={m.setPage}
              onAction={(row, anchor) => {
                setActiveRow(row);
                if (anchor) setMenuAnchor(anchor);
                setShowAction(true);
              }}
              actionVariant="menu"
              stretchColumns
            />
          </ScrollView>
        )}

      <Modal visible={showAction} transparent animationType="fade" onRequestClose={() => setShowAction(false)}>
        <TouchableOpacity style={wv.overlayTap} activeOpacity={1} onPress={() => setShowAction(false)}>
          <View style={[wv.actionMenu, { left: actionLeft, top: actionTop }]}> 
            <TouchableOpacity style={wv.actionItem} onPress={() => { setShowAction(false); if (activeRow) handleView(activeRow); }}>
              <Text style={wv.actionTxt}>View details</Text>
            </TouchableOpacity>
            <TouchableOpacity style={wv.actionItem} onPress={() => { setShowAction(false); if (activeRow) handlePrint(activeRow); }}>
              <Text style={wv.actionTxt}>Print</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showDetail} transparent animationType="fade" onRequestClose={() => setShowDetail(false)}>
        <View style={wv.overlayCenter}>
          <View style={wv.detailCard}>
            <View style={wv.detailHead}>
              <Text style={wv.detailTitle}>Stock View</Text>
              <TouchableOpacity onPress={() => setShowDetail(false)}>
                <X size={24} color={C.text} />
              </TouchableOpacity>
            </View>

            <View style={wv.infoTable}>
              <View style={wv.infoHeaderRow}>
                <Text style={wv.infoHeadCell}>Date</Text>
                <Text style={wv.infoHeadCell}>Reason</Text>
              </View>
              <View style={wv.infoBodyRow}>
                <Text style={wv.infoCell}>{fmtDate(firstPath(detailData, ['date', 'createdAt', 'created_at'], ''))}</Text>
                <Text style={wv.infoCell}>{firstPath(detailData, ['reason', 'desc', 'note'], '-')}</Text>
              </View>
            </View>

            <View style={wv.detailTable}>
              <View style={wv.detailHeaderRow}>
                <Text style={[wv.detailHdrCell, { flex: 2.2 }]}>Product Name</Text>
                <Text style={[wv.detailHdrCell, { flex: 1.8 }]}>Product Package</Text>
                <Text style={wv.detailHdrCell}>Quantity</Text>
                <Text style={[wv.detailHdrCell, { flex: 1.8 }]}>Reason</Text>
              </View>
              {(firstPath(detailData, ['ingredients', 'items', 'details'], []) as any[]).map((it: any, idx: number) => (
                <View key={`ing-${idx}`} style={wv.detailBodyRow}>
                  <Text style={[wv.detailCell, { flex: 2.2 }]}>{firstPath(it, ['productModel.name', 'product.name', 'menuModel.name', 'menu.name', 'product_name'], '-')}</Text>
                  <Text style={[wv.detailCell, { flex: 1.8 }]}>{firstPath(it, ['packageTypeModel.name', 'packaging_type.name', 'packaging_type_name'], '-')}</Text>
                  <Text style={wv.detailCell}>{firstPath(it, ['quantity'], '-')}</Text>
                  <Text style={[wv.detailCell, { flex: 1.8 }]}>{firstPath(it, ['resone', 'reason'], '-')}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── STOCK MODULE ─────────────────────────────────────────────────────────────
function StockView() {
  const ep = '/inventory/stock';
  const m  = useModule(ep, 'stock');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() =>
    search.trim() ? m.data.filter(r => JSON.stringify(r).toLowerCase().includes(search.toLowerCase())) : m.data,
    [m.data, search]);

  const paged = useMemo(() => filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize), [filtered, m.page, m.pageSize]);

  return (
    <View style={g.root}>
      {/* Filter bar */}
      <View style={[g.filterBar, { flexWrap: 'wrap', gap: 8 }]}>
        <DropdownFilter label="All Branches" value="" items={[]} onChange={() => {}} width={130} />
        <View style={g.searchBar}>
          <Search size={14} color={C.textMut} />
          <TextInput style={[g.searchInput, { flex: 1 }]} placeholder="Search Product..." value={search}
            onChangeText={setSearch} placeholderTextColor={C.textMut} />
        </View>
        <DropdownFilter label="All" value="" items={[]} onChange={() => {}} width={90} />
        <TouchableOpacity style={[sh.addBtn, { backgroundColor: C.primary }]}
          onPress={() => Alert.alert('Export', 'Excel export coming soon')}>
          <Download size={15} color="#fff" />
          <Text style={sh.addTxt}>Export Excel</Text>
        </TouchableOpacity>
      </View>

      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <DataTable
              keyPrefix="stock"
              columns={[
                { key: '__index',     label: 'Sr. No',         width: 72 },
                { key: 'productName', label: 'Product Name',   width: 210 },
                { key: 'totalStock',  label: 'Total Stock',    width: 170 },
                { key: 'soldStock',   label: 'Sold Stock',     width: 170 },
                { key: 'availStock',  label: 'Available Stock',width: 185 },
                { key: 'stockValue',  label: 'Stock Value',    width: 140, type: 'currency' },
                { key: 'status',      label: 'Status',         width: 110, type: 'badge' },
              ]}
              rows={paged.map(item => {
                const productName = firstPath(item, ['name', 'product.name', 'productModel.name'], '-');
                const stockObj = firstPath(item, ['totalStock', 'stock', 'total_stock'], {}) || {};
                const pkg = firstPath(stockObj, ['packagingModel', 'packaging'], {}) || {};
                const pUnit = firstPath(pkg, ['name', 'primaryUnit'], '');
                const sUnit = firstPath(pkg, ['secondaryUnit', 'name'], '');
                const fmtStock = (v: any, cv: any) =>
                  pUnit ? `${fmtNum(v, 3)} ${pUnit} (${fmtNum(cv, 3)} ${sUnit || pUnit})` : fmtNum(v, 3);
                return {
                  ...item,
                  productName,
                  totalStock: fmtStock(firstPath(stockObj, ['total'], 0), firstPath(stockObj, ['totalConversion'], 0)),
                  soldStock: fmtStock(firstPath(stockObj, ['sold'], 0), firstPath(stockObj, ['soldConversion'], 0)),
                  availStock: fmtStock(firstPath(stockObj, ['available'], 0), firstPath(stockObj, ['availableConversion'], 0)),
                  stockValue: firstPath(stockObj, ['stockValue'], 0),
                  status: firstPath(stockObj, ['status'], firstPath(item, ['status'], 'active')),
                };
              })}
              page={m.page}
              pageSize={m.pageSize}
              total={filtered.length}
              onPage={m.setPage}
            />
          </ScrollView>
        )}
    </View>
  );
}
const sk = StyleSheet.create({
  card:      { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  statusHdr: { paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.border },
  statusTxt: { fontSize: 14, fontWeight: '700' },
  body:      { padding: 12 },
  row:       { marginBottom: 5 },
  rowLabel:  { fontSize: 11, color: C.textSec, fontWeight: '500' },
  rowVal:    { fontSize: 12, color: C.text, fontWeight: '600' },
  viewBtn:   { backgroundColor: C.primary, paddingVertical: 9, alignItems: 'center' },
  viewTxt:   { color: '#fff', fontWeight: '700', fontSize: 13 },
});

// ─── EXPIRY STOCK MODULE ──────────────────────────────────────────────────────
const EXPIRY_TYPES = [
  { label: 'Expiring Soon', value: 'expiring_soon' },
  { label: 'Expired',       value: 'expired'       },
];

function ExpiryStockView() {
  const ep = '/inventory/expire-stock';
  const m  = useModule(ep, 'expiry_stock');
  const [typeFilter, setTypeFilter] = useState('expiring_soon');
  const [branchFilter, setBranchFilter] = useState('');
  const [branches, setBranches] = useState<{ label: string; value: string }[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const resp = await apiService.get('/admin/branch');
        const list: any[] = Array.isArray(resp?.data) ? resp.data : Array.isArray(resp?.data?.data) ? resp.data.data : Array.isArray(resp) ? resp : [];
        setBranches(list.map((b: any) => ({ label: b.name, value: b.id ?? b._id })));
      } catch (_) {}
    })();
  }, []);

  const filtered = useMemo(() => {
    let d = m.data;
    if (typeFilter) {
      d = d.filter(r => {
        const s = String(firstPath(r, ['status'], '') || '').toLowerCase();
        return typeFilter === 'expired' ? s.includes('expired') : (s.includes('expiring') || s.includes('soon'));
      });
    }
    if (branchFilter) {
      d = d.filter(r => firstPath(r, [
        'branchId',
        'branch_id',
        'warehouseModel.branchId',
        'warehouseModel.branch_id',
        'warehouse.branchId',
        'warehouse.branch_id',
      ], '') === branchFilter);
    }
    return d;
  }, [m.data, typeFilter, branchFilter]);

  const paged = useMemo(() => filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize), [filtered, m.page, m.pageSize]);

  return (
    <View style={g.root}>
      <View style={g.filterBar}>
        <DropdownFilter label="Expiring Soon" value={typeFilter} items={EXPIRY_TYPES} onChange={v => setTypeFilter(v)} width={155} mode="menu" />
        <DropdownFilter label="All Branches"  value={branchFilter} items={branches} onChange={v => setBranchFilter(v)} width={165} mode="menu" />
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={sh.iconBtn} onPress={m.load}><RefreshCw size={16} color={C.textSec} /></TouchableOpacity>
      </View>
      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <Text style={g.sectionTitle}>Expiry Stock</Text>
            <DataTable
              keyPrefix="ex"
              columns={[
                { key: '__index',            label: 'Sr. No',   width: 65 },
                { key: 'batchNo',            label: 'Batch No', width: 160 },
                { key: 'productName',        label: 'Product',  width: 140 },
                { key: 'quantity',           label: 'Qty',      width: 80 },
                { key: 'expiryDate',         label: 'Expiry',   width: 110, type: 'date' },
                { key: 'warehouseName',      label: 'Warehouse',width: 130 },
                { key: 'status',             label: 'Status',   width: 90,  type: 'badge' },
              ]}
              rows={paged.map(r => ({
                ...r,
                batchNo: firstPath(r, ['code', 'batchNo', 'batchNumber'], '-'),
                productName: firstPath(r, ['productModel.name', 'product.name', 'stock.productModel.name', 'stock.product.name'], '-'),
                quantity: firstPath(r, ['quantity'], 0),
                expiryDate: firstPath(r, ['expiryDate', 'expiry', 'date'], null),
                warehouseName: firstPath(r, ['warehouseModel.name', 'warehouse.name', 'stock.warehouseModel.name', 'stock.warehouse.name'], '-'),
                status: firstPath(r, ['status'], '-'),
              }))}
              page={m.page} pageSize={m.pageSize} total={filtered.length} onPage={m.setPage}
            />
          </ScrollView>
        )}
    </View>
  );
}

// ─── WASTAGE MODULE ───────────────────────────────────────────────────────────
const WASTAGE_TYPES = [
  { label: 'Order Waste', value: 'order' },
  { label: 'Bulk Waste',  value: 'bulk'  },
];

function WastageView() {
  const ep = '/inventory/wastage';
  const m  = useModule(ep, 'wastage');
  const { width, height } = useWindowDimensions();
  const [typeFilter, setTypeFilter] = useState('order');
  const [fromDate,   setFromDate]   = useState('');
  const [toDate,     setToDate]     = useState('');
  const [showForm,   setShowForm]   = useState(false);
  const [formData,   setFormData]   = useState<any>({});
  const [saving,     setSaving]     = useState(false);
  const [activeRow,  setActiveRow]  = useState<any>(null);
  const [showAction, setShowAction] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [detailData, setDetailData] = useState<any>(null);
  const [menuAnchor, setMenuAnchor] = useState({ x: 120, y: 120 });

  const cleanReason = (row: any) => {
    const orderNumber = firstPath(row, ['orderNumber', 'order_number'], '');
    if (orderNumber) return `Order waste for order number ${orderNumber}`;

    const raw = String(firstPath(row, ['reason', 'resone', 'note'], '-') || '-').trim();
    return String(raw.split(' on ')[0] ?? raw)
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  const filtered = useMemo(() => {
    let d = m.data;
    if (typeFilter) d = d.filter(r => (r.type ?? '').toLowerCase() === typeFilter);
    if (fromDate)   d = d.filter(r => new Date(r.date ?? r.createdAt) >= new Date(fromDate));
    if (toDate)     d = d.filter(r => new Date(r.date ?? r.createdAt) <= new Date(toDate));
    return d;
  }, [m.data, typeFilter, fromDate, toDate]);

  const paged = useMemo(() => filtered.slice((m.page - 1) * m.pageSize, m.page * m.pageSize), [filtered, m.page, m.pageSize]);

  const getDetailPayload = async (row: any) => {
    const id = row?.id ?? row?._id;
    if (!id) return null;
    const resp = await apiService.get(`${ep}/${id}`);
    const data = resp?.data ?? resp;
    return data?.data ?? data;
  };

  const getDetailItems = (src: any): any[] => {
    const items = firstPath(src, ['wastageList', 'items', 'details'], []);
    return Array.isArray(items) ? items : [];
  };

  const buildBulkPrintHtml = (rows: any[], title: string) => {
    const now = new Date();
    const dateStamp = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const safeRows = rows.map((r, i) => {
      const date = fmtDate(firstPath(r, ['date', 'createdAt', 'created_at'], ''));
      const type = cap(String(firstPath(r, ['type'], '-') || '-'));
      const qty = String(firstPath(r, ['wastageQTY', 'quantity'], 0));
      const reason = cleanReason(r) || '-';
      return `<tr><td>${i + 1}</td><td>${date}</td><td>${type}</td><td>${qty}</td><td>${reason}</td></tr>`;
    }).join('');

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 18px; color: #0f2333; }
    .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .brand { font-size: 22px; font-weight: 800; color: #1A5F5F; }
    .title { font-size: 22px; font-weight: 800; margin: 8px 0 10px; color: #193345; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #1A5F5F; color: #fff; text-align: left; font-size: 12px; padding: 8px; }
    td { border: 1px solid #c7d8dd; font-size: 12px; padding: 7px 8px; vertical-align: top; }
    tbody tr:nth-child(even) { background: #f4f8f9; }
    .footer { margin-top: 10px; font-size: 11px; color: #556c79; }
    @media print { body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="top"><div class="brand">RMS</div><div>${dateStamp}</div></div>
  <div class="title">${title}</div>
  <table>
    <thead>
      <tr><th>Sr No</th><th>Date</th><th>Type</th><th>Wastage Qty</th><th>Reason</th></tr>
    </thead>
    <tbody>${safeRows}</tbody>
  </table>
  <div class="footer">Generated on ${dateStamp}</div>
</body>
</html>`;
  };

  const buildRowPrintHtml = (row: any, title: string) => {
    const now = new Date();
    const dateStamp = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const headDate = fmtDate(firstPath(row, ['date', 'createdAt', 'created_at'], ''));
    const headReason = cleanReason(row) || '-';
    const detailRows = getDetailItems(row).map((it: any) => {
      const name = firstPath(it, ['productModel.name', 'product.name', 'menuModel.name', 'menu.name', 'product_name'], '-');
      const pkg = firstPath(it, ['packageTypeModel.name', 'packagingTypeModel.name', 'packaging_type.name', 'packaging_type_name'], '-');
      const qty = String(firstPath(it, ['quantity'], '-'));
      const price = firstPath(it, ['menuModel.sellingPrice', 'productModel.sellingPrice', 'unitPrice', 'unit_price'], 'NA');
      const reason = firstPath(it, ['resone', 'reason'], '-');
      return `<tr><td>${name}</td><td>${pkg}</td><td>${qty}</td><td>${price}</td><td>${reason}</td></tr>`;
    }).join('');

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 18px; color: #0f2333; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .company { font-size: 18px; font-weight: 700; color: #1a4645; }
    .subtitle { font-size: 11px; color: #4f6978; margin-top: 2px; }
    .title { font-size: 24px; font-weight: 800; margin: 10px 0 12px; color: #1a4645; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th { background: #1a4645; color: #fff; text-align: left; font-size: 12px; padding: 8px; }
    td { border: 1px solid #8fb1b7; font-size: 12px; padding: 7px 8px; vertical-align: top; }
    tbody tr:nth-child(even) { background: #f4f8f9; }
    .footer { margin-top: 10px; font-size: 11px; color: #556c79; }
    @media print { body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="top">
    <div>
      <div class="company">RMS</div>
      <div class="subtitle">Wastage Detail</div>
    </div>
    <div>${dateStamp}</div>
  </div>
  <div class="title">${title}</div>
  <table>
    <thead><tr><th style="width: 30%">Date</th><th>Reason</th></tr></thead>
    <tbody><tr><td>${headDate}</td><td>${headReason}</td></tr></tbody>
  </table>
  <table>
    <thead><tr><th>Product Name</th><th>Product Package</th><th>Quantity</th><th>Price</th><th>Reason</th></tr></thead>
    <tbody>${detailRows || '<tr><td colspan="5">No details</td></tr>'}</tbody>
  </table>
  <div class="footer">Generated on ${dateStamp}</div>
</body>
</html>`;
  };

  const openPrintWindow = (html: string) => {
    const w: any = (globalThis as any)?.window;
    if (!w?.open) {
      Alert.alert('Print', 'Print is available on web view only.');
      return;
    }
    const printWin = w.open('', '_blank', 'width=1080,height=780');
    if (!printWin) {
      Alert.alert('Print', 'Popup blocked. Please allow popups to print.');
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  const handleView = async (row: any) => {
    try {
      const detail = await getDetailPayload(row);
      setDetailData(detail || row);
      setShowDetail(true);
    } catch {
      Alert.alert('Wastage Detail', 'Failed to load wastage detail');
    }
  };

  const handleRowPrint = async (row: any) => {
    try {
      const detail = await getDetailPayload(row);
      const html = buildRowPrintHtml(detail || row, 'Wastage Report');
      openPrintWindow(html);
    } catch {
      Alert.alert('Print', 'Failed to generate print report');
    }
  };

  const handleBulkPrint = () => {
    if (!filtered.length) {
      Alert.alert('Print', 'No data found to print');
      return;
    }
    const html = buildBulkPrintHtml(filtered, 'Wastage Report');
    openPrintWindow(html);
  };

  const actionLeft = Math.max(12, Math.min(menuAnchor.x - 110, width - 140));
  const actionTop = Math.max(12, Math.min(menuAnchor.y + 6, height - 120));

  const save = async () => {
    setSaving(true);
    try { await apiService.post(ep, formData); setShowForm(false); m.load(); }
    catch (e: any) { Alert.alert('Error', e?.response?.data?.message ?? 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <View style={g.root}>
      {/* Top filter bar */}
      <View style={[g.filterBar, { flexWrap: 'wrap', gap: 8 }]}>
        <DropdownFilter label="Order Waste" value={typeFilter} items={WASTAGE_TYPES} onChange={v => setTypeFilter(v)} width={190} />
        <View style={wv.rangeShell}>
          <View style={wv.rangeInfo}>
            <Calendar size={16} color={C.textMut} />
            <TextInput style={wv.rangeInput} placeholder="From YYYY-MM-DD" value={fromDate}
              onChangeText={setFromDate} placeholderTextColor={C.textMut} />
            <Text style={wv.rangeDash}>-</Text>
            <TextInput style={wv.rangeInput} placeholder="To YYYY-MM-DD" value={toDate}
              onChangeText={setToDate} placeholderTextColor={C.textMut} />
          </View>
          <TouchableOpacity style={wv.rangeBtn} onPress={m.load}>
            <Text style={wv.rangeBtnTxt}>Select</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={wv.addBtn} onPress={() => { setFormData({ type: 'order', quantity: '', reason: '', date: '' }); setShowForm(true); }}>
          <Text style={wv.addBtnTxt}>Add Bulk Wastage</Text>
        </TouchableOpacity>
        <TouchableOpacity style={wv.printBtn} onPress={handleBulkPrint}>
          <Printer size={15} color="#fff" />
          <Text style={wv.printBtnTxt}>Bulk Print</Text>
        </TouchableOpacity>
      </View>

      {m.loading ? <Center><ActivityIndicator size="large" color={C.primary} /></Center>
        : m.error  ? <Center><Text style={g.err}>{m.error}</Text></Center>
        : (
          <ScrollView contentContainerStyle={g.pad}>
            <Text style={g.sectionTitle}>
              {cap(typeFilter)} Wastage
            </Text>
            <DataTable
              keyPrefix="wst"
              columns={[
                { key: '__index',  label: 'Sr. No',     width: 80 },
                { key: 'date',     label: 'Date',        width: 160, type: 'date' },
                { key: 'type',     label: 'Type',        width: 120 },
                { key: 'quantity', label: 'Wastage Qty', width: 160 },
                { key: 'reason',   label: 'Reason',      width: 420 },
                { key: '__actions',label: 'Action',      width: 90,  type: 'actions' },
              ]}
              rows={paged.map(r => ({
                ...r,
                date: firstPath(r, ['date', 'createdAt', 'created_at'], null),
                type: cap(String(firstPath(r, ['type'], '') || '')),
                quantity: firstPath(r, ['wastageQTY', 'quantity'], 0),
                reason: cleanReason(r),
              }))}
              page={m.page} pageSize={m.pageSize} total={filtered.length} onPage={m.setPage}
              onAction={(row, anchor) => {
                setActiveRow(row);
                if (anchor) setMenuAnchor(anchor);
                setShowAction(true);
              }}
              stretchColumns={false}
              actionVariant="menu"
            />
          </ScrollView>
        )}

      <Modal visible={showAction} transparent animationType="fade" onRequestClose={() => setShowAction(false)}>
        <TouchableOpacity style={wv.overlayTap} activeOpacity={1} onPress={() => setShowAction(false)}>
          <View style={[wv.actionMenu, { left: actionLeft, top: actionTop }]}> 
            <TouchableOpacity style={wv.actionItem} onPress={() => { setShowAction(false); if (activeRow) handleView(activeRow); }}>
              <Text style={wv.actionTxt}>View</Text>
            </TouchableOpacity>
            <TouchableOpacity style={wv.actionItem} onPress={() => { setShowAction(false); if (activeRow) handleRowPrint(activeRow); }}>
              <Text style={wv.actionTxt}>Print</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showDetail} transparent animationType="fade" onRequestClose={() => setShowDetail(false)}>
        <View style={wv.overlayCenter}>
          <View style={wv.detailCard}>
            <View style={wv.detailHead}>
              <Text style={wv.detailTitle}>Wastage Report</Text>
              <TouchableOpacity onPress={() => setShowDetail(false)}>
                <X size={24} color={C.text} />
              </TouchableOpacity>
            </View>
            <View style={wv.infoTable}>
              <View style={wv.infoHeaderRow}>
                <Text style={wv.infoHeadCell}>Date</Text>
                <Text style={wv.infoHeadCell}>Reason</Text>
              </View>
              <View style={wv.infoBodyRow}>
                <Text style={wv.infoCell}>{fmtDate(firstPath(detailData, ['date', 'createdAt', 'created_at'], ''))}</Text>
                <Text style={wv.infoCell}>{cleanReason(detailData || {}) || '-'}</Text>
              </View>
            </View>

            <View style={wv.detailTable}>
              <View style={wv.detailHeaderRow}>
                <Text style={[wv.detailHdrCell, { flex: 2 }]}>Product Name</Text>
                <Text style={[wv.detailHdrCell, { flex: 1.5 }]}>Product Package</Text>
                <Text style={wv.detailHdrCell}>Quantity</Text>
                <Text style={wv.detailHdrCell}>Price</Text>
                <Text style={[wv.detailHdrCell, { flex: 1.8 }]}>Reason</Text>
              </View>
              {(firstPath(detailData, ['wastageList', 'items', 'details'], []) as any[]).map((it: any, idx: number) => (
                <View key={`wd-${idx}`} style={wv.detailBodyRow}>
                  <Text style={[wv.detailCell, { flex: 2 }]}>{firstPath(it, ['productModel.name', 'product.name', 'product_name'], '-')}</Text>
                  <Text style={[wv.detailCell, { flex: 1.5 }]}>{firstPath(it, ['packageTypeModel.name', 'packagingTypeModel.name', 'packaging_type.name', 'packaging_type_name'], '-')}</Text>
                  <Text style={wv.detailCell}>{firstPath(it, ['quantity'], '-')}</Text>
                  <Text style={wv.detailCell}>{firstPath(it, ['menuModel.sellingPrice', 'productModel.sellingPrice', 'unitPrice', 'unit_price'], '-')}</Text>
                  <Text style={[wv.detailCell, { flex: 1.8 }]}>{firstPath(it, ['resone', 'reason'], '-')}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      <FormModal visible={showForm} onClose={() => setShowForm(false)} title="Add Bulk Wastage"
        fields={[
          { key: 'type',     label: 'Type',     type: 'select', options: ['order', 'bulk'] },
          { key: 'quantity', label: 'Quantity', type: 'number' },
          { key: 'reason',   label: 'Reason',   type: 'text'   },
          { key: 'date',     label: 'Date (YYYY-MM-DD)', type: 'text' },
        ]}
        formData={formData} setFormData={setFormData} onSave={save} saving={saving} />
    </View>
  );
}
const wv = StyleSheet.create({
  overlayTap:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  overlayCenter:{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  actionMenu:   { position: 'absolute', width: 120, backgroundColor: '#fff', borderRadius: 6, borderWidth: 1, borderColor: C.border, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  actionItem:   { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eef2f3' },
  actionTxt:    { color: C.text, fontSize: 15, fontWeight: '500' },

  detailCard:   { width: '95%', maxWidth: 1240, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 18 },
  detailHead:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  detailTitle:  { fontSize: 38, fontWeight: '700', color: C.primary },

  infoTable:    { borderWidth: 1, borderColor: '#80aeb5', marginBottom: 16 },
  infoHeaderRow:{ flexDirection: 'row', backgroundColor: '#2b7474' },
  infoHeadCell: { flex: 1, color: '#fff', fontSize: 18, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 10 },
  infoBodyRow:  { flexDirection: 'row', backgroundColor: '#fff' },
  infoCell:     { flex: 1, color: C.text, fontSize: 17, paddingHorizontal: 12, paddingVertical: 12 },

  detailTable:     { borderWidth: 1, borderColor: '#7ca7ae' },
  detailHeaderRow: { flexDirection: 'row', backgroundColor: '#2b7474' },
  detailBodyRow:   { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#dbe6e9', backgroundColor: '#fff' },
  detailHdrCell:   { flex: 1, color: '#fff', fontSize: 15, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 8 },
  detailCell:      { flex: 1, color: C.text, fontSize: 14, paddingHorizontal: 10, paddingVertical: 9 },

  rangeShell:   { minHeight: 40, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.card, overflow: 'hidden' },
  rangeInfo:    { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 8, gap: 8 },
  rangeInput:   { minWidth: 116, paddingVertical: 9, fontSize: 13, color: C.text },
  rangeDash:    { color: C.textMut, fontSize: 14, fontWeight: '600' },
  rangeBtn:     { backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, alignSelf: 'stretch' },
  rangeBtnTxt:  { color: '#fff', fontWeight: '700', fontSize: 12 },
  addBtn:       { height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#d7dcdd', alignItems: 'center', justifyContent: 'center' },
  addBtnTxt:    { color: '#57676b', fontWeight: '700', fontSize: 13 },
  printBtn:     { height: 40, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 6, backgroundColor: C.primary },
  printBtnTxt:  { color: '#fff', fontWeight: '700', fontSize: 13 },
});

// ─── Shared Helpers ───────────────────────────────────────────────────────────
const Center = ({ children }: { children: React.ReactNode }) => (
  <View style={g.center}>{children}</View>
);

const g = StyleSheet.create({
  root:         { flex: 1, backgroundColor: C.bg },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  pad:          { padding: 16, paddingBottom: 40 },
  cardGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  searchBar:    { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border, paddingHorizontal: 16, paddingVertical: 10 },
  searchInput:  { flex: 1, fontSize: 14, color: C.text },
  filterBar:    { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border },
  emptyBox:     { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyTxt:     { fontSize: 16, color: C.textMut },
  err:          { fontSize: 15, color: C.danger, textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 14 },
});

// ─── Main InventoryViewer ─────────────────────────────────────────────────────
export function InventoryViewer({ moduleCode }: { moduleCode: string }) {
  switch (moduleCode) {
    case 'batch':           return <BatchView />;
    case 'products':        return <ProductsView />;
    case 'pre_mix':         return <PreMixView />;
    case 'pricing':         return <PricingView />;
    case 'package_type':    return <PackageTypeView />;
    case 'purchase':        return <PurchaseView />;
    case 'purchase_return': return <PurchaseReturnView />;
    case 'transfer_stock':  return <TransferStockView />;
    case 'vendor':          return <VendorView />;
    case 'receive_stock':   return <ReceiveStockView />;
    case 'bulk_stock':      return <BulkStockView />;
    case 'stock':           return <StockView />;
    case 'expiry_stock':    return <ExpiryStockView />;
    case 'wastage':         return <WastageView />;
    default:                return <BatchView />;
  }
}
