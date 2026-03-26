import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  ScrollView,
  Platform,
  Dimensions,
  Alert,
  Image,
} from 'react-native';
import { apiService } from '../../services/api.service';
import { GlassContainer } from '../ui/GlassContainer';
import { GlassButton } from '../ui/GlassButton';
import { Edit2, X, Search, Plus, Trash2, Camera, User } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { EmployeeDetailView } from './EmployeeDetailView';

const { width } = Dimensions.get('window');

const getEmployeeName = (employee: any) => {
  const firstName = employee?.firstName || employee?.first_name || '';
  const lastName = employee?.lastName || employee?.last_name || '';
  return [employee?.fullName, employee?.name, `${firstName} ${lastName}`]
    .find((v) => !!v);
};

const formatDate = (value: any) => {
  if (!value) return 'N/A';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toISOString().slice(0, 10);
};

const statusText = (value: any) => (String(value || 'active').toLowerCase() === 'active' ? 'Active' : 'Inactive');

const emptyEmployeeForm = {
  greet: 'mr',
  firstName: '',
  middleName: '',
  lastName: '',
  gender: 'male',
  maritalStatus: 'single',
  dob: '',
  civilId: '',
  phoneNo: '',
  phoneCc: '91',
  officialEmail: '',
  personalEmail: '',
  empId: '',
  password: '',
  status: 'active',
  branch_id: '',
  department_id: '',
  designation_id: '',
  shift_id: '',
  hiringDate: '',
  joiningDate: '',
  wage: '',
  salaryFrequency: 'monthly',
  house: '',
  street: '',
  area: '',
  zipCode: '',
  city: '',
  country: '',
};

const normalizeListResponse = (resp: any) => {
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp?.data)) return resp.data;
  if (Array.isArray(resp?.data?.data)) return resp.data.data;
  if (Array.isArray(resp?.result)) return resp.result;
  if (Array.isArray(resp?.rows)) return resp.rows;
  return [];
};

const formatPayload = (data: any) => ({
  greet: data.greet,
  firstName: data.firstName,
  middleName: data.middleName,
  lastName: data.lastName,
  gender: data.gender,
  maritalStatus: data.maritalStatus,
  dob: data.dob,
  civilId: data.civilId,
  phoneNo: data.phoneNo,
  phoneCc: data.phoneCc,
  officialEmail: data.officialEmail,
  personalEmail: data.personalEmail,
  empId: data.empId,
  password: data.password || undefined,
  status: data.status,
  professional: {
    branch_id: data.branch_id,
    department_id: data.department_id,
    designation_id: data.designation_id,
    shift_id: data.shift_id,
    hiringDate: data.hiringDate,
    joiningDate: data.joiningDate,
  },
  wage: {
    salaryFrequency: data.salaryFrequency,
    wage: Number(data.wage || 0),
  },
  address: {
    home: data.house,
    street: data.street,
    area: data.area,
    zipCode: data.zipCode,
    city: data.city,
    country: data.country,
  },
});

export default function ManageEmployeeScreen() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState('');
  const [formData, setFormData] = useState<Record<string, any>>({ ...emptyEmployeeForm });
  
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);

  const [branches, setBranches] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);

  const fetchMeta = useCallback(async () => {
    try {
      const [b, d, des, s] = await Promise.all([
        apiService.get('/admin/branch'),
        apiService.get('/admin/department'),
        apiService.get('/admin/designation'),
        apiService.get('/admin/shift'),
      ]);
      setBranches(normalizeListResponse(b));
      setDepartments(normalizeListResponse(d));
      setDesignations(normalizeListResponse(des));
      setShifts(normalizeListResponse(s));
    } catch (e) {
      console.log('Meta failed', e);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    fetchMeta();
    try {
      const resp = await apiService.get('/employee/profile');
      setRows(normalizeListResponse(resp));
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? 'Failed to load employees');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditId('');
    setFormData({ ...emptyEmployeeForm });
    setModalVisible(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id || item._id || '');
    setFormData({
      ...emptyEmployeeForm,
      greet: item.greet ?? emptyEmployeeForm.greet,
      firstName: item.firstName ?? item.first_name ?? '',
      middleName: item.middleName ?? item.middle_name ?? '',
      lastName: item.lastName ?? item.last_name ?? '',
      gender: item.gender ?? 'male',
      maritalStatus: item.maritalStatus ?? item.marital_status ?? 'single',
      dob: item.dob ?? '',
      civilId: item.civilId ?? item.civil_id ?? '',
      phoneNo: item.phoneNo ?? item.phone_no ?? '',
      phoneCc: item.phoneCc ?? item.phone_cc ?? '91',
      officialEmail: item.officialEmail ?? item.official_email ?? '',
      personalEmail: item.personalEmail ?? item.personal_email ?? '',
      empId: item.empId ?? item.emp_id ?? '',
      password: '',
      status: item.status ?? 'active',
      branch_id: item.professional?.branch_id ?? item.branch_id ?? '',
      department_id: item.professional?.department_id ?? '',
      designation_id: item.professional?.designation_id ?? '',
      shift_id: item.professional?.shift_id ?? '',
      hiringDate: item.professional?.hiringDate ?? item.professional?.hiring_date ?? '',
      joiningDate: item.professional?.joiningDate ?? item.professional?.joining_date ?? '',
      wage: item.wage?.wage ?? item?.wage ?? '',
      salaryFrequency: item.wage?.salaryFrequency ?? item.salaryFrequency ?? 'monthly',
      house: item.address?.home ?? '',
      street: item.address?.street ?? '',
      area: item.address?.area ?? '',
      zipCode: item.address?.zipCode ?? item.address?.zip_code ?? '',
      city: item.address?.city ?? '',
      country: item.address?.country ?? '',
    });
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditId('');
    setSaving(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = formatPayload(formData);
      // Include image if present
      if (formData.photograph) {
        (payload as any).document = { ...(payload as any).document, photograph: formData.photograph };
      }

      if (editId) {
        await apiService.patch(`/employee/profile/${editId}`, payload);
      } else {
        await apiService.post('/employee/profile', payload);
      }
      closeModal();
      loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message ?? err?.message ?? 'Failed to save employee');
      setSaving(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setFormData(prev => ({ ...prev, photograph: `data:image/jpeg;base64,${result.assets[0].base64}` }));
    }
  };

  const handleDelete = async (id: any) => {
    if (!id) return;
    try {
      await apiService.delete(`/employee/profile/${id}`);
      loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message ?? err?.message ?? 'Failed to delete');
    }
  };

  const filtered = useMemo(() => {
    if (!searchText.trim()) return rows;
    const term = searchText.toLowerCase();
    return rows.filter((row) => {
      const name = getEmployeeName(row)?.toLowerCase() ?? '';
      return (
        name.includes(term) ||
        String(row.empId ?? row.emp_id ?? '').toLowerCase().includes(term) ||
        String(row.officialEmail ?? row.official_email ?? '').toLowerCase().includes(term) ||
        String(row.phoneNo ?? row.phone_no ?? '').toLowerCase().includes(term)
      );
    });
  }, [rows, searchText]);

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const fullName = getEmployeeName(item) || 'N/A';
    const designation = 
      item.professional?.designation?.name || 
      item.professional?.designationModel?.name || 
      item.designation?.name || 
      'Staff';
    const phone = item.phoneNo ?? item.phone_no ?? 'N/A';
    const empId = item.empId ?? item.emp_id ?? 'N/A';
    const email = item.officialEmail ?? item.official_email ?? 'N/A';
    const hired = item.professional?.hiringDate ?? item.professional?.hiring_date ?? item.hiringDate;
    const joined = item.professional?.joiningDate ?? item.professional?.joining_date ?? item.joiningDate;
    const state = statusText(item.status);
    const photo = item.document?.photograph || '';
    const avatarText = String(fullName || 'E').trim().charAt(0).toUpperCase();

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={styles.avatarCircle}>
             {photo ? (
               <Image source={{ uri: photo }} style={styles.cardAvatarImage} />
             ) : (
               <Text style={styles.avatarText}>{avatarText}</Text>
             )}
          </View>

          <View style={styles.nameBlock}>
            <Text style={styles.cardTitle} numberOfLines={1}>{fullName}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>{designation || 'Staff'}</Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <View style={[styles.statusPill, state === 'Active' ? styles.statusPillActive : styles.statusPillInactive]}>
              <Text style={styles.statusPillText}>{state}</Text>
            </View>
            <TouchableOpacity style={styles.editPill} onPress={() => openEdit(item)}>
              <Edit2 size={13} color="#2b6e68" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.detailPanel}>
          <View style={styles.detailRow}><Text style={styles.detailTag}>PH</Text><Text style={styles.detailText}>{phone}</Text></View>
          <View style={styles.detailRow}><Text style={styles.detailTag}>ID</Text><Text style={styles.detailText}>{empId}</Text></View>
          <View style={styles.detailRow}><Text style={styles.detailTag}>EM</Text><Text style={styles.detailText} numberOfLines={1}>{email}</Text></View>
          <View style={styles.detailRow}><Text style={styles.detailTag}>HI</Text><Text style={styles.detailText}>{formatDate(hired)}</Text></View>
          <View style={styles.detailRow}><Text style={styles.detailTag}>JO</Text><Text style={styles.detailText}>{formatDate(joined)}</Text></View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity 
            style={styles.trashBtn} 
            onPress={() => {
              Alert.alert(
                'Delete Employee',
                'Are you sure you want to delete this employee?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => handleDelete(item.id || item._id) }
                ]
              );
            }}
          >
            <Trash2 size={18} color="#c52f2f" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.viewBtn} 
            onPress={() => {
              setSelectedEmployee(item);
              setDetailOpen(true);
            }}
          >
            <Text style={styles.viewBtnText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (detailOpen && selectedEmployee) {
    return (
      <EmployeeDetailView 
        employee={selectedEmployee} 
        onBack={() => setDetailOpen(false)} 
        onEdit={() => {
          setDetailOpen(false);
          openEdit(selectedEmployee);
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.headerArea}>
        <View style={styles.searchBar}>
          <Search size={20} color="#708f90" style={{ marginRight: 12 }} />
          <TextInput
            value={searchText}
            placeholder="Search employee by name, id, email"
            placeholderTextColor="#7d9ba7"
            style={styles.searchInput}
            onChangeText={setSearchText}
          />
        </View>

        <View style={styles.headerActionButtons}>
          <GlassButton
            title="Add employee"
            icon={<Plus color="#fff" size={18} />}
            onPress={openCreate}
            colors={['#2a8b7e', '#2f6d68']}
            style={styles.headerBtn}
          />
          <TouchableOpacity style={styles.filterBtn}>
            <Text style={styles.filterBtnText}>Filter</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}><ActivityIndicator size="large" color="#156b69" /></View>
      ) : error ? (
        <View style={styles.centerBox}><Text style={styles.error}>{error}</Text></View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item.id || item._id || String(idx))}
          renderItem={renderItem}
          numColumns={width > 1200 ? 3 : width > 768 ? 2 : 1}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={width > 768 ? styles.listRow : undefined}
          ListEmptyComponent={<View style={styles.centerBox}><Text style={styles.empty}>No employees found</Text></View>}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <GlassContainer intensity={65} tint="light" style={styles.modalContent} borderRadius={24}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editId ? 'Edit' : 'Add'} Employee</Text>
              <TouchableOpacity onPress={closeModal}><X size={24} color="#1c3741" /></TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll} contentContainerStyle={{ paddingBottom: 20 }}>
               {/* Photo Picker */}
               <View style={styles.photoPickerContainer}>
                 <TouchableOpacity onPress={pickImage} style={styles.photoPicker}>
                   {formData.photograph ? (
                     <Image source={{ uri: formData.photograph }} style={styles.photoPreview} />
                   ) : (
                     <View style={styles.photoPickerPlaceholder}>
                       <Camera size={32} color="#708f90" />
                       <Text style={styles.photoPickerText}>Add Photo</Text>
                     </View>
                   )}
                 </TouchableOpacity>
               </View>

              <Text style={styles.sectionTitle}>Personal Details</Text>
              <View style={styles.formGrid}>
                <View style={styles.inputWrap}><Text style={styles.label}>First Name</Text><TextInput value={formData.firstName} onChangeText={(v) => setFormData(p => ({ ...p, firstName: v }))} style={styles.input} /></View>
                <View style={styles.inputWrap}><Text style={styles.label}>Last Name</Text><TextInput value={formData.lastName} onChangeText={(v) => setFormData(p => ({ ...p, lastName: v }))} style={styles.input} /></View>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Gender</Text>
                  <View style={styles.radioGroup}>
                    {['male', 'female'].map(g => (
                      <TouchableOpacity key={g} onPress={() => setFormData(p => ({ ...p, gender: g }))} style={[styles.radio, formData.gender === g && styles.radioActive]}>
                        <Text style={[styles.radioText, formData.gender === g && styles.radioTextActive]}>{g.charAt(0).toUpperCase() + g.slice(1)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <Text style={styles.sectionTitle}>Professional Information</Text>
              <View style={styles.formGrid}>
                <View style={styles.inputWrap}><Text style={styles.label}>Employee ID</Text><TextInput value={formData.empId} onChangeText={(v) => setFormData(p => ({ ...p, empId: v }))} style={styles.input} /></View>
                {!editId && <View style={styles.inputWrap}><Text style={styles.label}>Password</Text><TextInput value={formData.password} onChangeText={(v) => setFormData(p => ({ ...p, password: v }))} style={styles.input} secureTextEntry /></View>}
                
                <View style={styles.inputWrap}><Text style={styles.label}>Branch</Text><TextInput value={formData.branch_id} placeholder="Enter Branch ID" onChangeText={(v) => setFormData(p => ({ ...p, branch_id: v }))} style={styles.input} /></View>
                <View style={styles.inputWrap}><Text style={styles.label}>Department</Text><TextInput value={formData.department_id} placeholder="Enter Dept ID" onChangeText={(v) => setFormData(p => ({ ...p, department_id: v }))} style={styles.input} /></View>
                <View style={styles.inputWrap}><Text style={styles.label}>Designation</Text><TextInput value={formData.designation_id} placeholder="Enter Design. ID" onChangeText={(v) => setFormData(p => ({ ...p, designation_id: v }))} style={styles.input} /></View>
              </View>

              <Text style={styles.sectionTitle}>Official Information</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.label}>Official Email</Text>
                <TextInput value={formData.officialEmail} onChangeText={(v) => setFormData(p => ({ ...p, officialEmail: v }))} style={styles.input} keyboardType="email-address" />
              </View>
            </ScrollView>
            <View style={styles.modalActions}>
              <GlassButton title="Cancel" onPress={closeModal} colors={[ 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0.8)' ]} textStyle={{ color: '#1f4c56' }} style={{ flex: 1, marginRight: 10 }} />
              <GlassButton title={saving ? 'Saving...' : 'Save'} onPress={handleSave} colors={[ '#1e6f6f', '#125153' ]} style={{ flex: 1 }} disabled={saving} />
            </View>
          </GlassContainer>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 14, backgroundColor: '#eef3f5' },
  headerArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
    backgroundColor: '#dce9e2',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#cde0d7',
  },
  searchBar: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f6f4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#afcfc1',
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, height: 40, fontSize: 14, color: '#355258', paddingVertical: Platform.OS === 'android' ? 4 : 10 },
  headerActionButtons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerBtn: { minWidth: 140, borderRadius: 18 },
  filterBtn: {
    height: 38,
    minWidth: 82,
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: '#ecf3ef',
    borderWidth: 1,
    borderColor: '#afc7be',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnText: { color: '#316c63', fontSize: 16, fontWeight: '700' },
  centerBox: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 180 },
  error: { color: '#c52f2f', fontSize: 15 },
  empty: { color: '#667f8b', fontSize: 15 },
  listContent: { paddingBottom: 36, gap: 12 },
  listRow: { gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    backgroundColor: '#fcfdfd',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1dbe0',
    padding: 16,
    shadowColor: '#153f43',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#ffd7e7',
    backgroundColor: '#d8dee4',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardAvatarImage: { width: '100%', height: '100%' },
  avatarText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#13393c',
  },
  nameBlock: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '900', color: '#13393c' },
  rolePill: {
    marginTop: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#efeafe',
  },
  rolePillText: { fontSize: 12, color: '#7668cc', fontWeight: '600' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPillActive: { backgroundColor: '#e6fff1', borderColor: '#b8edd2' },
  statusPillInactive: { backgroundColor: '#fff1f1', borderColor: '#fcc7c7' },
  statusPillText: { color: '#39a849', fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  editPill: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b8cbc2',
    backgroundColor: '#f1f7f3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailPanel: {
    backgroundColor: '#f5f8f9',
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailTag: {
    width: 28,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '900',
    color: '#708f90',
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#e4f0f1',
  },
  detailText: { flex: 1, fontSize: 14, color: '#1b4c53', fontWeight: '700' },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  trashBtn: { padding: 8 },
  viewBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#b5cfc1',
    backgroundColor: '#fff',
  },
  viewBtnText: { color: '#2b6e68', fontSize: 15, fontWeight: '800' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  modalContent: { width: '100%', maxWidth: 740, maxHeight: '90%', padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#13393c' },
  modalScroll: { flexGrow: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#13393c', marginTop: 24, marginBottom: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  formGrid: { gap: 12 },
  inputWrap: { marginBottom: 12 },
  label: { marginBottom: 6, color: '#708f90', fontSize: 13, fontWeight: '800' },
  input: { height: 48, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1e0e1', borderRadius: 12, paddingHorizontal: 14, color: '#13393c', fontWeight: '600' },
  radioGroup: { flexDirection: 'row', gap: 12 },
  radio: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#d1e0e1' },
  radioActive: { backgroundColor: '#13393c', borderColor: '#13393c' },
  radioText: { fontWeight: '800', color: '#708f90' },
  radioTextActive: { color: '#fff' },
  
  photoPickerContainer: { alignItems: 'center', marginBottom: 12 },
  photoPicker: { width: 100, height: 100, borderRadius: 50, borderStyle: 'dashed', borderWidth: 2, borderColor: '#13393c', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f8f9', overflow: 'hidden' },
  photoPreview: { width: '100%', height: '100%' },
  photoPickerPlaceholder: { alignItems: 'center' },
  photoPickerText: { fontSize: 12, color: '#708f90', marginTop: 4, fontWeight: '700' },

  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
});
