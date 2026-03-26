import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
  Alert,
  Modal,
  Switch,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Search, MoreVertical, X, Edit, Trash2, UploadCloud, ChevronDown } from 'lucide-react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import { apiService } from '../../services/api.service';

const { width, height } = Dimensions.get('window');

// --- Configs & Helpers (Mirroring Web App) ---

interface ModuleConfig {
  title: string;
  subtitle: string;
  actionLabel: string;
  emptyLabel: string;
  kind: 'tile' | 'menu-card' | 'addon-card' | 'combo-card';
  endpointCandidates: string[];
}

const MENU_MODULES: Record<string, ModuleConfig> = {
  category: {
    title: 'Category',
    subtitle: 'Create and manage menu categories',
    actionLabel: 'Add Category',
    emptyLabel: 'No categories found',
    kind: 'tile',
    endpointCandidates: ['/category', '/menu/category'],
  },
  sub_category: {
    title: 'Sub Category',
    subtitle: 'Create and manage menu sub-categories',
    actionLabel: 'Add Sub Category',
    emptyLabel: 'No sub-categories found',
    kind: 'tile',
    endpointCandidates: ['/menu/subcategory', '/subcategory', '/sub-category', '/sub_category', '/menu/sub-category'],
  },
  menu: {
    title: 'Menu',
    subtitle: 'Create and manage menu items and pricing',
    actionLabel: 'Add Menu Item',
    emptyLabel: 'No menu items found',
    kind: 'menu-card',
    endpointCandidates: ['/menu', '/product', '/menu/item'],
  },
  addon_management: {
    title: 'Manage Add-ons',
    subtitle: 'Create and manage optional extras and add-ons',
    actionLabel: 'Add New Add-on',
    emptyLabel: 'No add-ons found',
    kind: 'addon-card',
    endpointCandidates: ['/addons', '/add-on', '/addon', '/menu/addon'],
  },
  combo_offers: {
    title: 'Combo Offers',
    subtitle: 'Create and manage promotional combo offers',
    actionLabel: 'Add Combo Offer',
    emptyLabel: 'No combo offers found',
    kind: 'combo-card',
    endpointCandidates: ['/combo-offers', '/combo-offer', '/combo', '/menu/combo-offer'],
  },
};

const normalizeListResponse = (response: any) => {
  if (Array.isArray(response?.addons)) return response.addons;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.addons)) return response.data.addons;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.data?.addons)) return response.data.data.addons;
  if (Array.isArray(response?.response?.data)) return response.response.data;
  if (Array.isArray(response?.response?.data?.addons)) return response.response.data.addons;
  if (Array.isArray(response?.response?.data?.data)) return response.response.data.data;
  if (Array.isArray(response?.response?.data?.data?.addons)) return response.response.data.data.addons;
  if (Array.isArray(response?.result)) return response.result;
  if (Array.isArray(response?.rows)) return response.rows;
  if (Array.isArray(response)) return response;
  return [];
};

const normalizeBoolean = (value: any) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const next = value.trim().toLowerCase();
    return ['true', '1', 'yes', 'active', 'enabled'].includes(next);
  }
  return false;
};

const getImageUrl = (row: any) => row?.image || row?.image_url || row?.logo || row?.icon || row?.thumbnail || row?.photo || row?.url || null;
const toCleanText = (value: any) => (value == null ? '' : String(value).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim());
const toTitleCase = (value: any) => {
  const clean = toCleanText(value);
  if (!clean) return '';
  return clean.split(' ').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

const getName = (row: any) => toTitleCase(row?.name || row?.title || row?.categoryName || row?.subCategoryName || 'Untitled');
const getDescription = (row: any) => toCleanText(row?.description || row?.desc || row?.note || '');
const getStatus = (row: any) => normalizeBoolean(row?.status ?? row?.is_active ?? row?.isActive ?? row?.active ?? row?.enabled ?? true);
const getPrice = (row: any) => {
  const value = row?.price ?? row?.amount ?? row?.finalAmount ?? row?.totalAmount;
  const amount = Number(value ?? 0);
  return Number.isNaN(amount) ? '0.000' : amount.toFixed(3);
};
const getId = (row: any) => row?.id || row?._id || row?.uuid || '';

const tryFetchRows = async (endpointCandidates: string[]) => {
  const errors = [];
  for (const endpoint of endpointCandidates) {
    try {
      const response = await apiService.get(endpoint, { params: { isAll: true } });
      return { endpoint, rows: normalizeListResponse(response) };
    } catch (err) {
      errors.push(err);
    }
  }
  throw errors[errors.length - 1] || new Error('Failed to load data');
};

const DEFAULT_FORM = {
  name: '',
  description: '',
  status: true,
  price: '0',
  image: null as string | null,
};

// --- Main Component ---

export default function MenuModuleScreen({ moduleCode }: { moduleCode: string }) {
  const config = MENU_MODULES[moduleCode] || MENU_MODULES.category;
  
  const [rows, setRows] = useState<any[]>([]);
  const [resolvedEndpoint, setResolvedEndpoint] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  
  // Editor Modal State
  const [showEditor, setShowEditor] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [activeRowId, setActiveRowId] = useState('');
  const [formState, setFormState] = useState(DEFAULT_FORM);

  // Kebab Menu Action State
  const [openActionId, setOpenActionId] = useState('');

  const loadRows = useCallback(async () => {
    setLoading(true);
    setOpenActionId('');
    try {
      const result = await tryFetchRows(config.endpointCandidates);
      setResolvedEndpoint(result.endpoint);
      setRows(result.rows);
    } catch (err) {
      setRows([]);
      setResolvedEndpoint('');
      console.warn(`Failed to load ${moduleCode}`, err);
    } finally {
      setLoading(false);
    }
  }, [config.endpointCandidates, moduleCode]);

  useEffect(() => {
    setSearch('');
    setShowEditor(false);
    setEditorMode('create');
    setActiveRowId('');
    setFormState(DEFAULT_FORM);
    loadRows();
  }, [moduleCode, loadRows]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const lower = search.toLowerCase();
    return rows.filter((r) => {
      const str = `${getName(r)} ${getDescription(r)}`.toLowerCase();
      return str.includes(lower);
    });
  }, [rows, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const active = rows.filter(getStatus).length;
    return { total, active, inactive: Math.max(0, total - active) };
  }, [rows]);

  // Actions
  const handleCreate = () => {
    setEditorMode('create');
    setActiveRowId('');
    setFormState(DEFAULT_FORM);
    setShowEditor(true);
    setOpenActionId('');
  };

  const handleEdit = (row: any) => {
    setEditorMode('edit');
    setActiveRowId(getId(row));
    setFormState({
      name: getName(row),
      description: getDescription(row),
      status: getStatus(row),
      price: row?.price?.toString() ?? '0',
      image: getImageUrl(row),
    });
    setShowEditor(true);
    setOpenActionId('');
  };

  const handleDelete = (row: any) => {
    const rowId = getId(row);
    setOpenActionId('');
    
    // In React Native web we use window.confirm, otherwise Alert
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete this ${config.title}?`)) {
        executeDelete(rowId);
      }
    } else {
      Alert.alert(`Delete ${config.title}`, 'Are you sure you want to delete this item?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => executeDelete(rowId) },
      ]);
    }
  };

  const executeDelete = async (rowId: string) => {
    if (!resolvedEndpoint) return;
    try {
      await apiService.delete(`${resolvedEndpoint}/${rowId}`);
      loadRows();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Delete failed';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
    }
  };

  const submitEditor = async () => {
    if (!resolvedEndpoint) return;
    const payload: any = {
      name: formState.name.trim(),
      description: formState.description.trim(),
      status: formState.status,
      image: formState.image,
    };
    if (!payload.name) {
      Platform.OS === 'web' ? window.alert('Name is required') : Alert.alert('Error', 'Name is required');
      return;
    }
    if (config.kind !== 'tile') {
      const p = Number(formState.price);
      payload.price = isNaN(p) ? 0 : p;
    }

    setSaving(true);
    try {
      if (editorMode === 'edit' && activeRowId) {
        await apiService.patch(`${resolvedEndpoint}/${activeRowId}`, payload);
      } else {
        await apiService.post(resolvedEndpoint, payload);
      }
      setShowEditor(false);
      loadRows();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Save failed';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const toggleActionMenu = (id: string) => {
    setOpenActionId(openActionId === id ? '' : id);
  };

  // --- Renderers ---

  const renderActionMenuOverlay = (row: any) => {
    const isShowing = openActionId === getId(row);
    if (!isShowing) return null;
    return (
      <View style={styles.actionMenuGlass}>
        <TouchableOpacity style={styles.actionMenuItem} onPress={() => handleEdit(row)}>
          <Edit size={16} color="#2a4d51" />
          <Text style={styles.actionMenuText}>Edit</Text>
        </TouchableOpacity>
        <View style={styles.actionMenuDivider} />
        <TouchableOpacity style={[styles.actionMenuItem]} onPress={() => handleDelete(row)}>
          <Trash2 size={16} color="#cb4f4f" />
          <Text style={[styles.actionMenuText, { color: '#cb4f4f' }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderKebab = (row: any) => (
    <View style={styles.kebabWrap}>
      <TouchableOpacity style={styles.kebabBtn} onPress={() => toggleActionMenu(getId(row))}>
        <MoreVertical size={18} color="#456668" />
      </TouchableOpacity>
      {renderActionMenuOverlay(row)}
    </View>
  );

  const renderItem = (row: any, index: number) => {
    const id = getId(row) || `${index}`;
    const img = getImageUrl(row);
    const active = getStatus(row);
    const delay = index * 50;

    if (config.kind === 'tile') {
      return (
        <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
          <BlurView intensity={35} tint="light" style={styles.cardGlass}>
            {renderKebab(row)}
            <View style={styles.cardImageRing}>
              <View style={styles.cardImageInner}>
                {img ? (
                  <Image source={{ uri: img }} style={styles.cardImage} />
                ) : (
                  <Text style={styles.cardPlaceholderTxt}>{getName(row).charAt(0)}</Text>
                )}
              </View>
            </View>
            <Text style={styles.cardTitle} numberOfLines={2}>{getName(row)}</Text>
          </BlurView>
        </Animated.View>
      );
    }

    if (config.kind === 'menu-card') {
      return (
        <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
          <BlurView intensity={35} tint="light" style={[styles.cardGlass, { minHeight: 210 }]}>
            {renderKebab(row)}
            <View style={[styles.statusDot, active ? styles.statusActive : styles.statusInactive]} />
            <View style={styles.cardImageRing}>
              <View style={styles.cardImageInner}>
                {img ? (
                  <Image source={{ uri: img }} style={styles.cardImage} />
                ) : (
                  <Text style={styles.cardPlaceholderTxt}>{getName(row).charAt(0)}</Text>
                )}
              </View>
            </View>
            <Text style={styles.cardTitle} numberOfLines={1}>{getName(row)}</Text>
            <Text style={styles.cardPrice}>{getPrice(row)} KD</Text>
            <Text style={[styles.statusText, active ? styles.txtActive : styles.txtInactive]}>
              {active ? 'Active' : 'Inactive'}
            </Text>
          </BlurView>
        </Animated.View>
      );
    }

    if (config.kind === 'addon-card') {
      const minL = row?.min ?? row?.minQty ?? row?.minimumQty ?? 0;
      const maxL = row?.max ?? row?.maxQty ?? row?.maximumQty ?? 0;
      return (
        <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
          <BlurView intensity={35} tint="light" style={styles.addonCardGlass}>
            <View style={styles.addonHeader}>
              <Text style={styles.addonTitle} numberOfLines={1}>{getName(row)}</Text>
              <View style={styles.inlineActions}>
                <TouchableOpacity onPress={() => handleEdit(row)} style={styles.miniBtn}><Edit size={14} color="#306064" /></TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(row)} style={[styles.miniBtn, { borderColor: '#fcdada' }]}><Trash2 size={14} color="#cb4f4f" /></TouchableOpacity>
              </View>
            </View>
            <Text style={styles.addonPrice}>{getPrice(row)} KD</Text>
            <Text style={styles.addonLimits}>Min: {minL}  Max: {maxL}</Text>
          </BlurView>
        </Animated.View>
      );
    }

    if (config.kind === 'combo-card') {
      const count = row?.itemCount || row?.items?.length || row?.productCount || 0;
      return (
        <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
          <BlurView intensity={35} tint="light" style={styles.comboCardGlass}>
            <View style={styles.comboHeader}>
              <View style={styles.comboBrand}>
                {img ? (
                  <Image source={{ uri: img }} style={styles.comboThumb} />
                ) : (
                  <View style={styles.comboThumbPlaceholder}><Text style={{color:'#8bbec1',fontWeight:'800',fontSize:20}}>{getName(row).charAt(0)}</Text></View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.comboTitle} numberOfLines={1}>{getName(row)}</Text>
                  <Text style={styles.comboSubtitle} numberOfLines={1}>{getDescription(row) || 'Combo selection'}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleEdit(row)} style={styles.miniBtn}><Edit size={14} color="#306064" /></TouchableOpacity>
            </View>
            <View style={styles.comboPricing}>
              <Text style={styles.comboPrice}>{getPrice(row)} KD</Text>
              <Text style={styles.comboLimits}>{count} items</Text>
            </View>
            <View style={styles.comboFooter}>
              <TouchableOpacity style={styles.comboFooterBtn} onPress={() => handleEdit(row)}><Text style={styles.comboFooterBtnTxt}>Edit</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.comboFooterBtn, { borderColor: '#fcdada' }]} onPress={() => handleDelete(row)}><Text style={[styles.comboFooterBtnTxt, { color: '#cb4f4f' }]}>Delete</Text></TouchableOpacity>
            </View>
          </BlurView>
        </Animated.View>
      );
    }
    return null;
  };

  return (
    <View style={styles.container} onStartShouldSetResponder={() => { setOpenActionId(''); return false; }}>
      <LinearGradient colors={['#84c4c9', '#5da5aa', '#a4d6d8', '#cfe9e9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={styles.starryOverlay} />
      <View style={styles.ambientOrbTop} />
      <View style={styles.ambientOrbBottom} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <BlurView intensity={45} tint="light" style={styles.headerGlass}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>{config.title}</Text>
              <Text style={styles.subtitle}>{config.subtitle}</Text>
              <View style={styles.statsRow}>
                <View style={styles.statPill}><Text style={styles.statText}>Total: {stats.total}</Text></View>
                <View style={styles.statPill}><Text style={styles.statText}>Active: {stats.active}</Text></View>
                <View style={styles.statPill}><Text style={styles.statText}>Inactive: {stats.inactive}</Text></View>
              </View>
            </View>

            <View style={styles.actionsBox}>
              <View style={styles.searchGlass}>
                <TextInput style={styles.searchInput} placeholder={`Search ${config.title}...`} placeholderTextColor="#5a787b" value={search} onChangeText={setSearch} />
                <Search size={18} color="#5a787b" style={{ marginRight: 12 } as any} />
              </View>
              <TouchableOpacity activeOpacity={0.8} onPress={handleCreate}>
                <LinearGradient colors={['#4eb5b1', '#2f817f']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btnPrimary}>
                  <Text style={styles.btnText}>{config.actionLabel}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>

        {loading ? (
          <View style={styles.centerBox}><ActivityIndicator size="large" color="#ffffff" /></View>
        ) : (
          <View style={[styles.grid, config.kind === 'tile' || config.kind === 'menu-card' ? styles.gridTile : config.kind === 'addon-card' ? styles.gridAddon : styles.gridCombo ]}>
            {filtered.map((row, i) => renderItem(row, i))}
            {filtered.length === 0 && !loading && (
              <Text style={styles.emptyText}>{config.emptyLabel}</Text>
            )}
          </View>
        )}
      </ScrollView>

      <Modal visible={showEditor} transparent animationType="fade" onRequestClose={() => setShowEditor(false)}>
        <View style={styles.modalBackdrop}>
          <BlurView intensity={65} tint="light" style={styles.modalGlass}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editorMode === 'create' ? 'Add' : 'Edit'} {config.title}</Text>
              <TouchableOpacity onPress={() => setShowEditor(false)} style={styles.modalClose}>
                <X size={24} color="#ca5353" />
              </TouchableOpacity>
            </View>
            
            <ScrollView contentContainerStyle={styles.modalForm}>
              {/* Row 1: Image and Status */}
              <View style={styles.modalRow}>
                <View style={styles.uploadGroup}>
                  <Text style={styles.label}>Image</Text>
                  <TouchableOpacity style={styles.uploadBox} activeOpacity={0.7}>
                    {formState.image ? (
                      <Image source={{ uri: formState.image }} style={styles.uploadPreview} />
                    ) : (
                      <View style={styles.uploadInner}>
                         <UploadCloud size={32} color="#195c5b" />
                         <Text style={styles.uploadHint}>JPG, PNG or JPEG</Text>
                         <Text style={styles.uploadSubHint}>Recommended size (1000px*1248px)</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.statusGroup}>
                  <Text style={styles.label}>Status</Text>
                  <TouchableOpacity style={styles.statusPicker} activeOpacity={0.7} onPress={() => setFormState(p => ({...p, status: !p.status}))}>
                    <Text style={styles.pickerText}>{formState.status ? 'Active' : 'Inactive'}</Text>
                    <ChevronDown size={20} color="#195c5b" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Row 2: Name */}
              <View style={styles.fullInputGroup}>
                <Text style={styles.label}>{config.title} Name</Text>
                <TextInput 
                  style={styles.input} 
                  value={formState.name} 
                  onChangeText={(t) => setFormState(p => ({...p, name: t}))} 
                  placeholder={`Enter ${config.title.toLowerCase()} name`} 
                />
              </View>

              {config.kind !== 'tile' && (
                <View style={styles.fullInputGroup}>
                  <Text style={styles.label}>Price (KD)</Text>
                  <TextInput 
                    style={styles.input} 
                    value={formState.price} 
                    onChangeText={(t) => setFormState(p => ({...p, price: t}))} 
                    keyboardType="numeric" 
                    placeholder="0.00" 
                  />
                </View>
              )}

              {/* Row 3: Description */}
              <View style={styles.fullInputGroup}>
                <Text style={styles.label}>Description</Text>
                <TextInput 
                  style={[styles.input, { height: 100, textAlignVertical: 'top' }]} 
                  multiline 
                  numberOfLines={4} 
                  value={formState.description} 
                  onChangeText={(t) => setFormState(p => ({...p, description: t}))} 
                  placeholder="Enter description (optional)" 
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowEditor(false)}>
                <Text style={styles.modalCancelTxt}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSaveBtn, saving && { opacity: 0.7 }]} onPress={submitEditor} disabled={saving}>
                <Text style={styles.modalSaveTxt}>{saving ? 'SAVING...' : 'SAVE'}</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </Modal>
    </View>
  );
}

const styles: any = StyleSheet.create({
  container: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  starryOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.1)' },
  ambientOrbTop: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    top: -120,
    right: -110,
    backgroundColor: 'rgba(255,255,255,0.26)',
  },
  ambientOrbBottom: {
    position: 'absolute',
    width: 380,
    height: 380,
    borderRadius: 190,
    left: -150,
    bottom: -180,
    backgroundColor: 'rgba(30,109,115,0.14)',
  },
  scrollContent: { padding: 20, gap: 20, paddingBottom: 100 },
  headerGlass: { borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', overflow: 'hidden' },
  headerTop: { flexDirection: width > 768 ? 'row' : 'column', justifyContent: 'space-between', alignItems: width > 768 ? 'flex-start' : 'stretch', gap: 16 },
  title: { fontSize: 28, fontWeight: '800', color: '#153f43', letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: '#466b6d', marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  statPill: { backgroundColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)' },
  statText: { fontSize: 12, fontWeight: '700', color: '#2a6a6c' },
  actionsBox: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  searchGlass: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', borderRadius: 24, height: 44, minWidth: 260 },
  searchInput: { flex: 1, height: '100%', paddingHorizontal: 16, fontSize: 14, color: '#1e4245' },
  btnPrimary: { height: 44, paddingHorizontal: 20, borderRadius: 22, justifyContent: 'center', alignItems: 'center', shadowColor: '#1d5e5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  centerBox: { minHeight: 200, justifyContent: 'center', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  gridTile: { },
  gridAddon: { },
  gridCombo: { },
  cardGlass: { width: width > 1024 ? 180 : width > 768 ? 160 : width > 480 ? 150 : (width - 60)/2, minHeight: 196, borderRadius: 20, padding: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', overflow: 'visible' },
  addonCardGlass: { width: width > 1024 ? 300 : width > 768 ? 250 : width > 480 ? (width - 60)/2 : '100%', minHeight: 132, borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', justifyContent: 'space-between' },
  comboCardGlass: { width: width > 1024 ? 350 : width > 768 ? 300 : '100%', minHeight: 186, borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', justifyContent: 'space-between' },
  
  cardImageRing: { 
    width: 110, 
    height: 110, 
    borderRadius: 55, 
    backgroundColor: 'rgba(255,255,255,0.5)', 
    padding: 8, 
    marginTop: 5, 
    borderWidth: 2, 
    borderColor: 'rgba(255,255,255,0.9)',
    shadowColor: '#1d5e5c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  cardImageInner: { 
    flex: 1, 
    borderRadius: 50, 
    backgroundColor: '#ffffff', 
    overflow: 'hidden', 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  cardImage: { 
    width: '90%', 
    height: '90%', 
    resizeMode: 'contain', 
  },
  cardPlaceholderTxt: { fontSize: 32, fontWeight: '800', color: '#8bbec1' },
  cardTitle: { 
    fontSize: 16, 
    fontWeight: '900', 
    color: '#1a4345', 
    marginTop: 12, 
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  cardPrice: { 
    fontSize: 18, 
    color: '#195c5b', 
    fontWeight: '800', 
    marginTop: 6,
    letterSpacing: 0.5,
  },
  
  statusDot: { position: 'absolute', top: 12, right: 12, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  statusActive: { backgroundColor: '#56bd62' },
  statusInactive: { backgroundColor: '#ec665b' },
  statusText: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  txtActive: { color: '#1ea553' },
  txtInactive: { color: '#d15a5a' },

  kebabWrap: { position: 'absolute', top: 10, right: 10, zIndex: 10 },
  kebabBtn: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    backgroundColor: 'rgba(255,255,255,0.8)', 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1, 
    borderColor: 'rgba(255,255,255,1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionMenuGlass: { position: 'absolute', top: 36, right: 0, width: 130, borderRadius: 14, padding: 6, backgroundColor: 'rgba(240,248,248,0.98)', borderWidth: 1, borderColor: '#d2e3e5', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 8 },
  actionMenuItem: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10, borderRadius: 10 },
  actionMenuDivider: { height: 1, backgroundColor: '#d2e3e5', marginVertical: 3 },
  actionMenuText: { fontSize: 14, color: '#2a4d51', fontWeight: '600' },

  addonHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  addonTitle: { fontSize: 17, fontWeight: '700', color: '#1f3d40', flex: 1, marginRight: 8 },
  addonPrice: { fontSize: 19, fontWeight: '700', color: '#266469', marginVertical: 8 },
  addonLimits: { fontSize: 12, color: '#6f898d', fontWeight: '600' },
  
  inlineActions: { flexDirection: 'row', gap: 6 },
  miniBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: '#d4e2e4', alignItems: 'center', justifyContent: 'center' },

  comboHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  comboBrand: { flexDirection: 'row', gap: 12, flex: 1 },
  comboThumb: { width: 54, height: 54, borderRadius: 12, resizeMode: 'contain' },
  comboThumbPlaceholder: { width: 54, height: 54, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  comboTitle: { fontSize: 18, fontWeight: '700', color: '#1f3d40' },
  comboSubtitle: { fontSize: 13, color: '#6d878a', marginTop: 2 },
  comboPricing: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginVertical: 12 },
  comboPrice: { fontSize: 22, fontWeight: '700', color: '#1f676a' },
  comboLimits: { fontSize: 13, color: '#6a8588', fontWeight: '600' },
  comboFooter: { flexDirection: 'row', gap: 10 },
  comboFooterBtn: { flex: 1, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: '#c4d9db', alignItems: 'center', justifyContent: 'center' },
  comboFooterBtnTxt: { fontSize: 14, fontWeight: '700', color: '#2d6668' },

  emptyText: { width: '100%', textAlign: 'center', color: '#154146', fontSize: 16, fontWeight: '600', marginTop: 40 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18, 37, 40, 0.42)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalGlass: { width: '100%', maxWidth: 600, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#1f4043' },
  modalClose: { padding: 4 },
  modalForm: { paddingBottom: 20 },
  modalRow: { flexDirection: 'row', gap: 20, marginBottom: 20 },
  uploadGroup: { flex: 2, gap: 8 },
  uploadBox: { 
    height: 120, 
    borderRadius: 16, 
    borderWidth: 2, 
    borderColor: '#195c5b', 
    borderStyle: 'dashed', 
    backgroundColor: 'rgba(25, 92, 91, 0.05)',
    overflow: 'hidden',
    alignItems: 'center', 
    justifyContent: 'center',
  },
  uploadInner: { alignItems: 'center', justifyContent: 'center', padding: 10 },
  uploadHint: { fontSize: 13, fontWeight: '800', color: '#195c5b', marginTop: 8 },
  uploadSubHint: { fontSize: 11, color: '#567579', marginTop: 4, textAlign: 'center' },
  uploadPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  statusGroup: { flex: 1, gap: 8 },
  statusPicker: { 
    height: 52, 
    borderRadius: 14, 
    borderWidth: 1.5, 
    borderColor: '#d0e0e2', 
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 'auto',
  },
  pickerText: { fontSize: 15, fontWeight: '700', color: '#1a4345' },
  fullInputGroup: { width: '100%', gap: 8, marginBottom: 20 },
  modalFooter: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    gap: 16, 
    marginTop: 10,
    paddingTop: 10,
  },
  modalCancelBtn: { 
    minWidth: 130, 
    height: 48, 
    borderRadius: 24, 
    backgroundColor: '#3d5153', 
    alignItems: 'center', 
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  modalCancelTxt: { fontSize: 14, fontWeight: '900', color: '#fff', letterSpacing: 1 },
  modalSaveBtn: { 
    minWidth: 130, 
    height: 48, 
    borderRadius: 24, 
    backgroundColor: '#195c5b', 
    alignItems: 'center', 
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  modalSaveTxt: { fontSize: 14, fontWeight: '900', color: '#fff', letterSpacing: 1 },
});
