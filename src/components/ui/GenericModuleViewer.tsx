import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Dimensions,
} from 'react-native';
import { apiService } from '../../services/api.service';
import { GlassContainer } from './GlassContainer';
import { GlassButton } from './GlassButton';
import { GlassInput } from './GlassInput';
import { LinearGradient } from 'expo-linear-gradient';
import { Edit2, Trash2, X, Plus, Search } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

// Generic helper to deeply read object properties ('branch.name')
const readPath = (source: any, path: string) => {
  if (!source || !path) return undefined;
  if (!path.includes('.')) return source[path];
  return path.split('.').reduce((acc: any, key: string) => (acc ? acc[key] : undefined), source);
};

export interface ModuleConfig {
  title: string;
  subtitle?: string;
  endpoint: string;
  actionLabel?: string;
  columns?: any[];
}

interface GenericModuleProps {
  moduleConfig: ModuleConfig;
  moduleCode: string;
  emptyFormTemplate?: any;
  formatPayload?: (data: any) => any;
  mapRowToForm?: (row: any) => any;
}

export function GenericModuleViewer({
  moduleConfig,
  moduleCode,
  emptyFormTemplate,
  formatPayload,
  mapRowToForm,
}: GenericModuleProps) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  
  // Modal Data
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState('');
  const [formData, setFormData] = useState(emptyFormTemplate || {});

  const loadData = useCallback(async () => {
    if (!moduleConfig?.endpoint) return;
    setLoading(true);
    setError('');
    try {
      const response = await apiService.get(moduleConfig.endpoint);
      // Normalize array response (handles direct array or data payload)
      const data = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.data)
            ? response.data.data
            : [];
      setRows(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to fetch data');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [moduleConfig?.endpoint]);

  useEffect(() => {
    loadData();
    setSearchText('');
  }, [loadData, moduleCode]);

  const filteredRows = useMemo(() => {
    if (!searchText.trim()) return rows;
    const lowerSearch = searchText.toLowerCase();
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(lowerSearch));
  }, [rows, searchText]);

  const openCreateModal = () => {
    setEditId('');
    setFormData(emptyFormTemplate || {});
    setModalVisible(true);
  };

  const openEditModal = (row: any) => {
    setEditId(row?.id || '');
    setFormData(mapRowToForm ? mapRowToForm(row) : row);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditId('');
    setSaving(false);
  };

  const handleSave = async () => {
    if (!moduleConfig?.endpoint) return;
    setSaving(true);
    try {
      const payload = formatPayload ? formatPayload(formData) : formData;
      if (editId) {
        await apiService.patch(`${moduleConfig.endpoint}/${editId}`, payload);
      } else {
        await apiService.post(moduleConfig.endpoint, payload);
      }
      closeModal();
      loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to save');
      setSaving(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    if (!id || !moduleConfig?.endpoint) return;
    try {
      await apiService.delete(`${moduleConfig.endpoint}/${id}`);
      loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to delete');
    }
  };

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const columns = moduleConfig.columns || [];
    return (
      <GlassContainer intensity={30} tint="light" style={styles.card} borderRadius={16} glowColor="rgba(25, 92, 91, 0.1)">
        <View style={styles.cardHeader}>
           <Text style={styles.cardIndex}>#{index + 1}</Text>
           <View style={styles.actionRow}>
             <TouchableOpacity style={styles.iconBtn} onPress={() => openEditModal(item)}>
               <Edit2 size={16} color="#2a6e70" />
             </TouchableOpacity>
             <TouchableOpacity style={styles.iconBtn} onPress={() => handleDelete(item.id)}>
               <Trash2 size={16} color="#d32f2f" />
             </TouchableOpacity>
           </View>
        </View>
        <View style={styles.dataGrid}>
          {columns.filter((c: any) => c.key !== '__index' && c.type !== 'actions').map((col: any) => {
            const value = readPath(item, col.key);
            let displayValue = String(value || '-');
            if (col.type === 'boolean') {
               displayValue = value ? 'Yes' : 'No';
            }
            if (col.type === 'currency') {
               displayValue = `${Number(value || 0).toFixed(3)} KWD`;
            }
            
            return (
              <View key={col.key} style={styles.dataCell}>
                <Text style={styles.dataLabel}>{col.label}</Text>
                <Text style={styles.dataValue} numberOfLines={2}>{displayValue}</Text>
              </View>
            );
          })}
        </View>
      </GlassContainer>
    );
  };

  if (!moduleConfig) return null;

  return (
    <View style={styles.container}>
      {/* Header section with title and search */}
      <View style={styles.headerArea}>
         <View>
           <Text style={styles.pageTitle}>{moduleConfig.title}</Text>
           {moduleConfig.subtitle && <Text style={styles.pageSubtitle}>{moduleConfig.subtitle}</Text>}
         </View>
         <GlassButton 
           title={moduleConfig.actionLabel || 'Create New'} 
           icon={<Plus color="#fff" size={18} />} 
           onPress={openCreateModal}
           colors={['#195c5b', '#0f3e3f']}
           style={styles.headerBtn}
         />
      </View>

      <GlassContainer intensity={20} tint="light" style={styles.searchBar}>
        <Search color="#556677" size={20} style={styles.searchIcon} />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search records..."
          placeholderTextColor="#7a8f9a"
          value={searchText}
          onChangeText={setSearchText}
        />
      </GlassContainer>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#195c5b" />
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRows}
          keyExtractor={(item, index) => item.id || String(index)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          numColumns={width > 768 ? 2 : 1}
          key={width > 768 ? 'grid' : 'list'}
          ListEmptyComponent={
            <View style={styles.centerBox}>
               <Text style={styles.emptyText}>No data records found</Text>
            </View>
          }
        />
      )}

      {/* Dynamic Modal Form */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <GlassContainer intensity={60} tint="light" style={styles.modalContent} glowColor="rgba(255,255,255,0.2)">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editId ? 'Edit' : 'Create'} {moduleConfig.title}</Text>
              <TouchableOpacity onPress={closeModal}>
                <X color="#223344" size={24} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
               {/* Extremely generic form renderer. Maps over all keys in formData assuming they are simple text fields unless explicitly skipped. */}
               {Object.keys(formData).map((key: string) => {
                 if (key === 'id' || key === 'status' || key === 'branch_id') return null; // Skip non-editable or hidden fields dynamically
                 if (typeof formData[key] === 'object' && formData[key] !== null) return null; // Skip nested objects for generic renderer
                 
                 const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
                 const isBool = typeof formData[key] === 'boolean';
                 
                 return (
                   <View key={key} style={styles.formGroup}>
                     <GlassInput 
                       label={label}
                       value={isBool ? (formData[key] ? 'Yes' : 'No') : String(formData[key] || '')}
                       onChangeText={(text) => setFormData((prev: any) => ({ 
                         ...prev, 
                         [key]: isBool ? (text.toLowerCase() === 'yes' || text.toLowerCase() === 'true') : text 
                       }))}
                       placeholder={`Enter ${label}`}
                     />
                   </View>
                 );
               })}
            </ScrollView>
            <View style={styles.modalActions}>
               <GlassButton title="Cancel" onPress={closeModal} colors={['rgba(255,255,255,0.5)', 'rgba(255,255,255,0.7)']} textStyle={{color: '#333'}} style={{flex: 1, marginRight: 10}} />
               <GlassButton title={saving ? "Saving..." : "Save"} onPress={handleSave} colors={['#195c5b', '#0f3e3f']} style={{flex: 1}} disabled={saving} />
            </View>
          </GlassContainer>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 16,
  },
  pageTitle: { fontSize: 26, fontWeight: '800', color: '#132a3f' },
  pageSubtitle: { fontSize: 14, color: '#54697f', marginTop: 4 },
  headerBtn: { minWidth: 140 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 25,
    marginBottom: 24,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, height: '100%', fontSize: 16, color: '#223344', fontFamily: 'System' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  errorText: { color: '#d32f2f', fontSize: 16, fontWeight: '500' },
  emptyText: { color: '#7a8f9a', fontSize: 16 },
  listContent: { paddingBottom: 40, gap: 16 },
  card: { padding: 16, flex: 1, margin: 8, minWidth: width > 768 ? '45%' : '100%' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.3)', paddingBottom: 8 },
  cardIndex: { fontSize: 14, fontWeight: '700', color: '#195c5b' },
  actionRow: { flexDirection: 'row', gap: 12 },
  iconBtn: { padding: 4 },
  dataGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dataCell: { width: '45%', marginBottom: 8 },
  dataLabel: { fontSize: 12, color: '#54697f', fontWeight: '600', marginBottom: 2, textTransform: 'uppercase' },
  dataValue: { fontSize: 15, color: '#132a3f', fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxWidth: 500, maxHeight: '80%', padding: 24, borderRadius: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#223344' },
  modalScroll: { flexGrow: 1, paddingBottom: 20 },
  formGroup: { marginBottom: 16 },
  modalActions: { flexDirection: 'row', marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.3)' }
});
