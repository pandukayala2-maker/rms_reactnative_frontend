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
import { Search, MoreVertical, X, Edit, Trash2, Building2, Server, LayoutPanelTop, FileKey, ShieldCheck, CreditCard, CheckCircle2, Building, ChevronDown, Plus, Key, RefreshCw, Grid, Box, Coffee, Clock } from 'lucide-react-native';
import Animated, { FadeInDown, Layout, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence } from 'react-native-reanimated';
import { apiService } from '../../services/api.service';

const { width } = Dimensions.get('window');

interface AdminModuleConfig {
  code: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  emptyLabel: string;
  endpoint: string;
  icon: any;
  formFields: FormField[];
}

interface FormField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'dropdown';
  endpoint?: string; // for dropdown options
  dropdownLabelKey?: string;
  dropdownValueKey?: string;
}

const ADMIN_MODULES: Record<string, AdminModuleConfig> = {
  branch: {
    code: 'branch',
    title: 'Branches',
    subtitle: 'Manage organizational branches',
    actionLabel: 'Add Branch',
    emptyLabel: 'No branches found',
    endpoint: 'admin/branch',
    icon: Grid,
    formFields: [
      { key: 'name', label: 'Branch Name', type: 'text' },
      { key: 'code', label: 'Branch Code', type: 'text' },
      { key: 'phone', label: 'Phone Number', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'country_id', label: 'Country', type: 'dropdown', endpoint: 'setting/country', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'state', label: 'State', type: 'text' },
      { key: 'city', label: 'City', type: 'text' },
      { key: 'area', label: 'Area', type: 'text' },
      { key: 'street', label: 'Street', type: 'text' },
      { key: 'apartment', label: 'Apartment/Unit', type: 'text' },
      { key: 'postalCode', label: 'Postal/Zip Code', type: 'text' },
      { key: 'governorate', label: 'Governorate', type: 'text' },
      { key: 'additionalInfo', label: 'Additional Info', type: 'text' },
      { key: 'latitude', label: 'Latitude', type: 'text' },
      { key: 'longitude', label: 'Longitude', type: 'text' },
      { key: 'isHead', label: 'Make it head Branch', type: 'boolean' },
    ],
  },
  storage_location: {
    code: 'storage_location',
    title: 'Storage Points',
    subtitle: 'Inventory storage warehouses',
    actionLabel: 'Add Warehouse',
    emptyLabel: 'No storage locations',
    endpoint: 'inventory/warehouse',
    icon: Box,
    formFields: [
      { key: 'name', label: 'Warehouse Name', type: 'text' },
      { key: 'code', label: 'Warehouse Code', type: 'text' },
      { key: 'branch_id', label: 'Branch', type: 'dropdown', endpoint: 'branch', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'desc', label: 'Description', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
    ],
  },
  tables: {
    code: 'tables',
    title: 'Dining Tables',
    subtitle: 'Restaurant floor plan tables',
    actionLabel: 'Add Table',
    emptyLabel: 'No tables configured',
    endpoint: 'admin/table',
    icon: Coffee,
    formFields: [
      { key: 'name', label: 'Table Name', type: 'text' },
      { key: 'seats', label: 'Total Seats', type: 'number' },
      { key: 'branch_id', label: 'Branch', type: 'dropdown', endpoint: 'branch', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
    ],
  },
  passcode: {
    code: 'passcode',
    title: 'Passcodes',
    subtitle: 'Manage access passcodes',
    actionLabel: 'Add Passcode',
    emptyLabel: 'No passcodes found',
    endpoint: 'security/passcode',
    icon: FileKey,
    formFields: [
      { key: 'employee_id', label: 'Select Employee', type: 'dropdown', endpoint: 'employee/profile', dropdownLabelKey: 'fullName', dropdownValueKey: 'id' },
      { key: 'code', label: '6-Digit Passcode', type: 'number' },
    ],
  },
  role_management: {
    code: 'role_management',
    title: 'Roles',
    subtitle: 'Manage user roles and permissions',
    actionLabel: 'Assign Permissions',
    emptyLabel: 'No roles found',
    endpoint: 'security/role',
    icon: ShieldCheck,
    formFields: [
      { key: 'employee_id', label: 'Select Employee', type: 'dropdown', endpoint: 'employee/profile', dropdownLabelKey: 'fullName', dropdownValueKey: 'id' },
    ],
  },
  payment_method: {
    code: 'payment_method',
    title: 'Payment Methods',
    subtitle: 'Manage accepted payment types',
    actionLabel: 'Add Payment Method',
    emptyLabel: 'No payment methods found',
    endpoint: 'payment/method',
    icon: CreditCard,
    formFields: [
      { key: 'name', label: 'Method Name', type: 'text' },
      { key: 'code', label: 'Method Code', type: 'text' },
      { key: 'ledgerAccountId', label: 'Ledger Account', type: 'dropdown', endpoint: 'accounts/chart', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'status', label: 'Active Status', type: 'boolean' },
    ],
  },
  subscription: {
    code: 'subscription',
    title: 'Subscriptions',
    subtitle: 'Manage and renew active plans',
    actionLabel: 'Renew Subscription',
    emptyLabel: 'No subscription history',
    endpoint: 'super-admin/subscription',
    icon: CreditCard,
    formFields: [],
  },
  department: {
    code: 'department',
    title: 'Departments',
    subtitle: 'Manage organizational departments',
    actionLabel: 'Add Department',
    emptyLabel: 'No departments found',
    endpoint: 'admin/department',
    icon: Building2,
    formFields: [
      { key: 'name', label: 'Department Name', type: 'text' },
      { key: 'code', label: 'Department Code', type: 'text' },
      { key: 'branch_id', label: 'Branch', type: 'dropdown', endpoint: 'admin/branch', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'status', label: 'Active Status', type: 'boolean' },
    ],
  },
  designation: {
    code: 'designation',
    title: 'Designations',
    subtitle: 'Manage job titles and roles',
    actionLabel: 'Add Designation',
    emptyLabel: 'No designations found',
    endpoint: 'admin/designation',
    icon: ShieldCheck,
    formFields: [
      { key: 'name', label: 'Designation Name', type: 'text' },
      { key: 'code', label: 'Designation Code', type: 'text' },
      { key: 'department_id', label: 'Department', type: 'dropdown', endpoint: 'admin/department', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'status', label: 'Active Status', type: 'boolean' },
    ],
  },
  shift: {
    code: 'shift',
    title: 'Shift Slots',
    subtitle: 'Manage work shift schedules',
    actionLabel: 'Add Shift Slot',
    emptyLabel: 'No shift slots found',
    endpoint: 'admin/shift',
    icon: Clock,
    formFields: [
      { key: 'name', label: 'Shift Name', type: 'text' },
      { key: 'fromTime', label: 'From Time', type: 'text' },
      { key: 'toTime', label: 'To Time', type: 'text' },
      { key: 'branch_id', label: 'Branch', type: 'dropdown', endpoint: 'admin/branch', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'status', label: 'Active Status', type: 'boolean' },
    ],
  },
  cashier_counter: {
    code: 'cashier_counter',
    title: 'Cashier Counters',
    subtitle: 'Manage POS cashier counter stations',
    actionLabel: 'Add Cashier Counter',
    emptyLabel: 'No cashier counters found',
    endpoint: 'admin/counter',
    icon: Coffee,
    formFields: [
      { key: 'counterNumber', label: 'Counter Number', type: 'text' },
      { key: 'name', label: 'Counter Name', type: 'text' },
      { key: 'branch_id', label: 'Branch', type: 'dropdown', endpoint: 'admin/branch', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'status', label: 'Active Status', type: 'boolean' },
    ],
  },
  waiter_counter: {
    code: 'waiter_counter',
    title: 'Waiter Counters',
    subtitle: 'Manage mobile waiter terminal stations',
    actionLabel: 'Add Waiter Counter',
    emptyLabel: 'No waiter counters found',
    endpoint: 'admin/waiter-counter',
    icon: Coffee,
    formFields: [
      { key: 'counterNumber', label: 'Counter Number', type: 'text' },
      { key: 'name', label: 'Counter Name', type: 'text' },
      { key: 'branch_id', label: 'Branch', type: 'dropdown', endpoint: 'admin/branch', dropdownLabelKey: 'name', dropdownValueKey: 'id' },
      { key: 'status', label: 'Active Status', type: 'boolean' },
    ],
  },
};

const normalizeListResponse = (resp: any): any[] => {
  if (Array.isArray(resp)) return resp;
  const root = resp?.data || resp;
  // Deep extraction for various backend patterns
  const list = Array.isArray(root) ? root : 
               (root?.data && Array.isArray(root.data)) ? root.data :
               (root?.result && Array.isArray(root.result)) ? root.result :
               (root?.rows && Array.isArray(root.rows)) ? root.rows :
               (root?.results && Array.isArray(root.results)) ? root.results : [];
  
  if (list.length === 0) {
    console.log('[normalizeListResponse] Empty or unextractable list from:', JSON.stringify(resp).substring(0, 200));
  }
  return list;
};

const getId = (row: any) => row?.id || row?._id || row?.uuid || '';
const getName = (row: any) => row?.name || row?.title || row?.login_id || 'N/A';

const getEmployeeDisplayName = (row: any, employees: any[] = []) => {
  const emp = row?.employee || row?.employeeModel || row?.employee_profile || {};
  const firstName = emp?.firstName || emp?.first_name || row?.firstName || row?.first_name || '';
  const lastName = emp?.lastName || emp?.last_name || row?.lastName || row?.last_name || '';
  const fullName = emp?.fullName || emp?.full_name || row?.fullName || row?.full_name || row?.employee_name || '';
  
  if (fullName) return fullName;
  if (firstName || lastName) return `${firstName} ${lastName}`.trim();
  
  // Try matching by employee_id if we have a list
  const empId = row?.employee_id || row?.employeeId || emp?.id;
  if (empId && employees.length > 0) {
    const matched = employees.find(e => String(e.id) === String(empId));
    if (matched) {
      const mFull = matched.fullName || matched.full_name || matched.name;
      if (mFull) return mFull;
      const mFirst = matched.firstName || matched.first_name;
      const mLast = matched.lastName || matched.last_name;
      if (mFirst || mLast) return `${mFirst || ''} ${mLast || ''}`.trim();
    }
  }

  return row?.name || row?.login_id || 'Unnamed Employee';
};

const getEmployeeDisplayCode = (row: any) => {
  const emp = row?.employee || row?.employeeModel || row?.employee_profile || {};
  return emp?.empId || emp?.emp_id || emp?.code || emp?.employee_code || emp?.id || row?.employee_id || '---';
};

const getStatus = (row: any) => {
  const v = row?.status ?? row?.is_active ?? row?.isActive ?? true;
  return v === true || v === 'true' || v === 1;
};

export default function AdminModuleScreen({ moduleCode }: { moduleCode: string }) {
  const config = ADMIN_MODULES[moduleCode] || ADMIN_MODULES.branch;

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Dropdown States cache
  const [dropdownOptions, setDropdownOptions] = useState<Record<string, any[]>>({});

  // Editor Modal State
  const [showEditor, setShowEditor] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [activeRowId, setActiveRowId] = useState('');
  const [formState, setFormState] = useState<Record<string, any>>({});

  const [openActionId, setOpenActionId] = useState('');

  // Specialized Module States
  const [roleAssets, setRoleAssets] = useState<{ modules: any[], permissions: any[] }>({ modules: [], permissions: [] });
  const [roleState, setRoleState] = useState<Record<string, Record<string, string>>>({}); // { module_id: { submodule_id: permission_id } }
  
  const [subscriptionPackages, setSubscriptionPackages] = useState<any[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [extraUnits, setExtraUnits] = useState<Record<string, boolean>>({ counter: false, storage: false, waiter: false });

  const loadRows = useCallback(async () => {
    setLoading(true);
    setOpenActionId('');
    try {
      const resp = await apiService.get(config.endpoint, { params: { isAll: true } });
      setRows(normalizeListResponse(resp));
    } catch (err) {
      setRows([]);
      console.warn(`Failed to load ${moduleCode}`, err);
    } finally {
      setLoading(false);
    }
  }, [config.endpoint, moduleCode]);

  const loadDropdowns = useCallback(async () => {
    const toFetch = config.formFields.filter(f => f.type === 'dropdown' && f.endpoint);
    for (const field of toFetch) {
      if (!dropdownOptions[field.key]) {
        try {
          const res = await apiService.get(field.endpoint!, { params: { isAll: true } });
          setDropdownOptions(prev => ({
            ...prev,
            [field.key]: normalizeListResponse(res)
          }));
        } catch (e) {
          console.log(`Failed to load dropdown for ${field.key}`, e);
        }
      }
    }

    if (moduleCode === 'role_management') {
      try {
        const [modRes, permRes] = await Promise.all([
          apiService.get('security/module'),
          apiService.get('setting/access-level')
        ]);
        setRoleAssets({
          modules: normalizeListResponse(modRes),
          permissions: normalizeListResponse(permRes)
        });
      } catch (e) { console.log('Failed to load role assets', e); }
    }

    if (moduleCode === 'subscription') {
      try {
        const res = await apiService.get('super-admin/package');
        setSubscriptionPackages(normalizeListResponse(res));
      } catch (e) { console.log('Failed to load subscription packages', e); }
    }
  }, [config.formFields, moduleCode, dropdownOptions]);

  useEffect(() => {
    setSearch('');
    setShowEditor(false);
    loadDropdowns();
    loadRows();
  }, [moduleCode, loadRows, loadDropdowns]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const lower = search.toLowerCase();
    return rows.filter((r) => {
      const str = JSON.stringify(r).toLowerCase();
      return str.includes(lower);
    });
  }, [rows, search]);

  const handleCreate = () => {
    setEditorMode('create');
    setActiveRowId('');
    
    const defaultForm: Record<string, any> = {};
    config.formFields.forEach(f => {
      if (f.type === 'boolean') defaultForm[f.key] = true;
      else if (f.type === 'number') defaultForm[f.key] = '0';
      else defaultForm[f.key] = '';
    });

    setFormState(defaultForm);
    setShowEditor(true);
    setOpenActionId('');
  };

  const handleEdit = (row: any) => {
    setEditorMode('edit');
    setActiveRowId(getId(row));

    const stateToEdit: Record<string, any> = {};
    const branchAddress = row?.addressModel || row?.address || {};

    config.formFields.forEach(f => {
      if (f.key === 'branch_id') {
         stateToEdit[f.key] = row?.branchModel?.id || row?.branch?.id || row?.branchId || row?.branch_id || '';
      } else if (f.key === 'ledgerAccountId') {
         stateToEdit[f.key] = row?.ledgerAccount?.id || row?.ledgerAccountId || '';
      } else if (moduleCode === 'branch' && f.key === 'country_id') {
         stateToEdit[f.key] = row?.country_id || row?.country?.id || row?.countryModel?.id || '';
      } else if (moduleCode === 'branch' && ['street', 'apartment', 'area', 'city', 'state', 'postalCode', 'governorate', 'additionalInfo', 'latitude', 'longitude', 'email', 'phone', 'name', 'code', 'isHead'].includes(f.key)) {
         if (['street', 'apartment', 'area', 'city', 'state', 'postalCode', 'governorate', 'additionalInfo', 'latitude', 'longitude'].includes(f.key)) {
           stateToEdit[f.key] = branchAddress[f.key] ?? branchAddress[f.key === 'postalCode' ? 'postalCode' : f.key] ?? '';
         } else {
           // Common top-level branch fields
           stateToEdit[f.key] = row[f.key] !== undefined ? row[f.key] : row[f.key === 'isHead' ? 'is_head' : f.key] ?? '';
         }
      } else {
         stateToEdit[f.key] = row[f.key] !== undefined ? row[f.key] : '';
      }

      if (f.type === 'number') stateToEdit[f.key] = String(stateToEdit[f.key] || '0');
      if (f.type === 'boolean') stateToEdit[f.key] = normalizeBoolean(stateToEdit[f.key]);
    });

    setFormState(stateToEdit);
    setShowEditor(true);
    setOpenActionId('');
  };

  const normalizeBoolean = (val: any) => {
    if (typeof val === 'boolean') return val;
    return val === 'true' || val === 1 || val === true;
  };

  const handleDelete = (row: any) => {
    const rowId = getId(row);
    setOpenActionId('');
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete this ${config.title}?`)) executeDelete(rowId);
    } else {
      Alert.alert(`Delete ${config.title}`, 'Are you sure?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => executeDelete(rowId) },
      ]);
    }
  };

  const executeDelete = async (rowId: string) => {
    try {
      await apiService.delete(`${config.endpoint}/${rowId}`);
      loadRows();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Delete failed';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
    }
  };

  const submitEditor = async () => {
    let payload: any = { ...formState };
    
    // Handle nested address structure for Branch module
    if (moduleCode === 'branch') {
      payload = {
        ...payload,
        addressModel: {
          street: formState.street,
          apartment: formState.apartment,
          area: formState.area,
          city: formState.city,
          state: formState.state,
          postalCode: formState.postalCode,
          governorate: formState.governorate,
          additionalInfo: formState.additionalInfo,
          latitude: formState.latitude,
          longitude: formState.longitude,
        }
      };
      // Optional: clean up top-level address fields if needed, 
      // but usually the backend ignores unexpected fields.
    }

    // Convert number inputs properly
    config.formFields.forEach(f => {
      if (f.type === 'number') {
        payload[f.key] = Number(payload[f.key]) || 0;
      }
    });

    setSaving(true);
    try {
      if (moduleCode === 'role_management') {
         // Specialized role payload
         const rolesList = Object.entries(roleState).flatMap(([modId, subs]: [string, any]) => 
            Object.entries(subs).map(([subId, accessId]) => ({
              module_id: modId,
              sub_module_id: subId,
              access_id: accessId
            }))
         );
         const rolePayload = { employee_id: formState.employee_id, roles: rolesList };
         await apiService.post('security/role', rolePayload);
      } 
      else if (moduleCode === 'subscription') {
         // Specialized subscription payload — convert boolean add-ons to 1/0
         const subPayload = {
            package_id: selectedPackageId || rows[0]?.package_id,
            counter: extraUnits.counter ? 1 : 0,
            storage: extraUnits.storage ? 1 : 0,
            waiter: extraUnits.waiter ? 1 : 0,
            fromDate: new Date().toISOString().split('T')[0],
         };
         await apiService.post('super-admin/subscription', subPayload);
      }
      else {
        // Generic logic
        if (moduleCode === 'passcode') {
          payload.type = 'employee';
        }

        if (editorMode === 'edit' && activeRowId) {
          await apiService.put(config.endpoint, { id: activeRowId, ...payload });
        } else {
          await apiService.post(config.endpoint, payload);
        }
      }
      setShowEditor(false);
      loadRows();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Save failed';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const toggleActionMenu = (id: string) => setOpenActionId(openActionId === id ? '' : id);

  const getCardSubtitle = (row: any) => {
     if (moduleCode === 'branch') return `Code: ${row?.code || 'N/A'}`;
     if (moduleCode === 'storage_location') return `Branch: ${row?.branch?.name || row?.branchModel?.name || '---'}`;
     if (moduleCode === 'tables') return `Seats: ${row?.seats || 0}`;
     if (moduleCode === 'passcode') return `Code: ${row?.code || '***'}`;
     if (moduleCode === 'payment_method') return `Code: ${row?.code || 'N/A'}`;
      if (moduleCode === 'cashier_counter') return `Branch: ${row?.branch?.name || row?.branchModel?.name || '---'} | Counter: ${row?.counterNumber || 'N/A'}`;
      if (moduleCode === 'waiter_counter') return `Branch: ${row?.branch?.name || row?.branchModel?.name || '---'} | Counter: ${row?.counterNumber || 'N/A'}`;
     return `ID: ${getId(row).substring(0,8)}`;
  };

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

  const renderSubscriptionDashboard = () => {
    // Take the first row as "Current Plan" if it exists, otherwise use a placeholder
    const current = rows[0] || {};
    const pkg = subscriptionPackages.find(p => p.id === current.package_id) || subscriptionPackages[0] || {};

    return (
      <View style={styles.subPage}>
        <View style={styles.subCardContainer}>
          <View style={styles.subPageHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24, flex: 1 }}>
              <Text style={styles.subPageTitle}>Subscription</Text>
              <TouchableOpacity style={styles.updatePlanBtn} onPress={handleCreate}>
                <Text style={styles.updatePlanText}>Update plan</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <Text style={styles.subPageDesc}>You want update your subscription plan</Text>

          <View style={styles.currentPlanCard}>
            {/* CURRENT PLAN badge */}
            <View style={styles.planStatusBadge}>
              <Text style={styles.planStatusText}>CURRENT PLAN</Text>
            </View>

            {/* Type pill */}
            <View style={styles.planTypePill}>
              <Text style={styles.planTypeText}>{pkg?.name || 'Monthly'}</Text>
            </View>

            {/* Price */}
            <Text style={styles.planPrice}>$ {pkg?.discountedPrice || pkg?.price || '20.99'}</Text>
            <Text style={styles.planSubPrice}>Base: ${pkg?.price || '20.99'} + Extensions: $0</Text>

            {/* Features */}
            <View style={styles.planFeatures}>
              <Text style={styles.featureTitle}>Feature :</Text>
              {[
                '1 Controller',
                '1 Counter + Added',
                '1 Waiter Counter + Added',
                '5 GB Storage + Added',
                'Employee Access',
              ].map(f => (
                <View key={f} style={styles.featureItem}>
                  <CheckCircle2 size={16} color="#2a8a87" />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>

            <View style={styles.planDivider} />

            {/* Plan details */}
            <View style={styles.planDetailsBlock}>
              <Text style={styles.planDetailsLabel}>Plan details :</Text>
              <View style={styles.planDetailsRows}>
                <View style={styles.detailItem}>
                  <Text style={styles.detKey}>Duration :</Text>
                  <Text style={styles.detVal}>{pkg?.type || 'Monthly'}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detKey}>Start Date :</Text>
                  <Text style={styles.detVal}>{current.fromDate || '2025-08-21'}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detKey}>Expiry Date :</Text>
                  <Text style={styles.detVal}>{current.toDate || '2026-09-29'}</Text>
                </View>
              </View>
            </View>

            {/* Action buttons */}
            <View style={styles.planActionRow}>
              <TouchableOpacity style={styles.planRenewalBtn} onPress={handleCreate}>
                <Text style={styles.planRenewalText}>Renew Plan</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.planChangeBtn} onPress={handleCreate}>
                <Text style={styles.planChangeText}>Change Plan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderBranchTable = () => {
    return (
      <BlurView intensity={40} tint="light" style={styles.tableGlass}>
        <LinearGradient colors={['#1a5e5c', '#247c79']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.tableHeaderGreen}>
          <Text style={[styles.tableHeadCell, { width: 60, textAlign: 'center' }]}>SR. NO</Text>
          <Text style={[styles.tableHeadCell, { flex: 2 }]}>BRANCH NAME</Text>
          <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>BRANCH CODE</Text>
          <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>PHONE NUMBER</Text>
          <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>IS HEAD BRANCH.</Text>
          <Text style={[styles.tableHeadCell, { width: 80, textAlign: 'center' }]}>ACTION</Text>
        </LinearGradient>
        <ScrollView style={{ maxHeight: 600 }}>
          {filtered.map((row, i) => (
            <View key={getId(row) || i} style={styles.tableRow}>
              <Text style={[styles.tableCell, { width: 60, textAlign: 'center', fontWeight: '900' }]}>{i + 1}</Text>
              <Text style={[styles.tableCell, { flex: 2, fontWeight: '800', color: '#1a5e5c' }]}>{row.name}</Text>
              <Text style={[styles.tableCell, { flex: 1.5, color: '#3d6164' }]}>{row.code}</Text>
              <Text style={[styles.tableCell, { flex: 1.5, color: '#3d6164' }]}>{row.phone || row.phoneNumber || '---'}</Text>
              <View style={[styles.tableCell, { flex: 1.5 }]}>
                <View style={[styles.statusPill, normalizeBoolean(row.isHead) ? styles.statusPillActive : styles.statusPillInactive]}>
                  <Text style={[styles.statusPillText, normalizeBoolean(row.isHead) ? styles.statusTextActive : styles.statusTextInactive]}>
                    {normalizeBoolean(row.isHead) ? 'true' : 'false'}
                  </Text>
                </View>
              </View>
              <View style={{ width: 80, alignItems: 'center' }}>
                <TouchableOpacity style={styles.tableActionBtn} onPress={() => handleEdit(row)}>
                  <Edit size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={styles.paginationRow}>
           <Text style={styles.paginationText}>1 - {rows.length} of {rows.length}</Text>
           <ChevronDown size={18} color="#5a787b" style={{ transform: [{ rotate: '90deg' }] } as any} />
           <ChevronDown size={18} color="#5a787b" style={{ transform: [{ rotate: '-90deg' }] } as any} />
        </View>
      </BlurView>
    );
  };

  const TableIllustration = () => {
    const translateY = useSharedValue(0);

    useEffect(() => {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-6, { duration: 1500 }),
          withTiming(0, { duration: 1500 })
        ),
        -1,
        true
      );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: translateY.value }],
    }));

    return (
      <View style={styles.tableIllustration}>
        {/* Background table (smaller, offset) */}
        <Animated.View style={[styles.tableIllustrationInner, animatedStyle, { opacity: 0.6, transform: [{ translateY: translateY.value }, { scale: 0.8 }, { translateX: -40 }] }]}>
          <LinearGradient colors={['#cbd5e1', '#94a3b8']} style={[styles.tableTop3D, { width: 80, height: 40 }]} />
          <View style={{ flexDirection: 'row', gap: 24, marginTop: -2 }}>
            <LinearGradient colors={['#94a3b8', '#64748b']} style={[styles.tableLeg3D, { height: 45 }]} />
            <LinearGradient colors={['#94a3b8', '#64748b']} style={[styles.tableLeg3D, { height: 45 }]} />
          </View>
        </Animated.View>

        {/* Foreground table */}
        <Animated.View style={[styles.tableIllustrationInner, animatedStyle, { position: 'absolute', zIndex: 2 }]}>
          <LinearGradient colors={['#94a3b8', '#64748b']} style={styles.tableTop3D} />
          <View style={{ flexDirection: 'row', gap: 32, marginTop: -2 }}>
            <LinearGradient colors={['#64748b', '#475569']} style={styles.tableLeg3D} />
            <LinearGradient colors={['#64748b', '#475569']} style={styles.tableLeg3D} />
          </View>
          <View style={styles.tableBackSupport} />
          
          {/* Subtle reflection/glass effect on top */}
          <View style={{ position: 'absolute', top: 4, left: 10, width: 40, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 }} />
        </Animated.View>
      </View>
    );
  };

  const renderItem = (row: any, index: number) => {
    const id = getId(row) || `${index}`;
    const delay = index * 50;
    const IconComponent = config.icon;

    if (moduleCode === 'tables') {
      return (
        <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
          <BlurView intensity={40} tint="light" style={styles.tableCard}>
            <TouchableOpacity style={styles.cardKebab} onPress={() => toggleActionMenu(id)}>
              <MoreVertical size={16} color="#456668" />
            </TouchableOpacity>
            {renderActionMenuOverlay(row)}
            
            <View style={styles.tableImageContainer}>
               <TableIllustration />
            </View>
            <View style={styles.tableCardContent}>
              <Text style={styles.tableCardName}>{row.name || 'N/A'}</Text>
              <Text style={styles.tableCardSeats}>total seats : {row.seats || 0}</Text>
            </View>
          </BlurView>
        </Animated.View>
      );
    }

     if (moduleCode === 'passcode' || moduleCode === 'role_management') {
        const isRole = moduleCode === 'role_management';
        const employeeList = dropdownOptions['employee_id'] || [];
        const empName = getEmployeeDisplayName(row, employeeList);

        return (
          <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
             <BlurView intensity={65} tint="light" style={styles.beautifulGlassCard}>
                <View style={[styles.cardIconRing, { position: 'absolute', top: -16, left: 24, width: 48, height: 48, padding: 4, zIndex: 10 }]}>
                    <View style={styles.cardIconInner}>
                       {isRole ? <ShieldCheck size={20} color="#245a5e" /> : <FileKey size={20} color="#245a5e" />}
                    </View>
                </View>
                
                <View style={styles.beautifulGlassHeader}>
                  <Text style={styles.beautifulGlassName} numberOfLines={1}>{empName}</Text>
                  <TouchableOpacity onPress={() => handleEdit(row)} style={styles.roleEditBtn}>
                    <Edit size={18} color="#245a5e" />
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.beautifulGlassSub}>
                  {isRole 
                    ? `Assigned Sub-Modules : ${row?.roles?.length || row?.total_sub_modeles || row?.totalSubModules || row?.total_modules || 0}` 
                    : `Employee ID : ${getEmployeeDisplayCode(row)}`}
                </Text>

                <TouchableOpacity activeOpacity={0.8} onPress={() => (isRole ? handleEdit(row) : handleEdit(row))} style={{ marginTop: 'auto' }}>
                  <LinearGradient colors={['#245a5e', '#1c474a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.beautifulGlassBtn}>
                    <Text style={styles.beautifulGlassBtnTxt}>View Details</Text>
                  </LinearGradient>
                </TouchableOpacity>
             </BlurView>
          </Animated.View>
        );
     }

    return (
      <Animated.View key={id} entering={FadeInDown.delay(delay).springify()} layout={Layout.springify()}>
        <BlurView intensity={65} tint="light" style={styles.cardGlass}>
          <View style={styles.kebabWrap}>
            <TouchableOpacity style={styles.kebabBtn} onPress={() => toggleActionMenu(id)}>
              <MoreVertical size={18} color="#456668" />
            </TouchableOpacity>
            {renderActionMenuOverlay(row)}
          </View>
          
          <LinearGradient colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.3)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cardIconRing}>
            <View style={styles.cardIconInner}>
              <IconComponent size={28} color="#245a5e" />
            </View>
          </LinearGradient>
          <Text style={styles.cardTitle} numberOfLines={2}>{getName(row)}</Text>
          <Text style={styles.cardSubtitle} numberOfLines={1}>{getCardSubtitle(row)}</Text>
        </BlurView>
      </Animated.View>
    );
  };

  const renderRoleEditor = () => {
    return (
      <View style={{ gap: 20, marginTop: 10 }}>
        <View style={styles.roleInfoBox}>
          <ShieldCheck size={18} color="#1a4345" />
          <View style={{ flex: 1 }}>
            <Text style={styles.roleInfoTitle}>Access Level Mapping</Text>
            <Text style={styles.roleInfoText}>Define specific permissions for each module and submodule.</Text>
          </View>
        </View>

        {roleAssets.modules.map(mod => (
          <View key={mod.id} style={styles.roleModuleCard}>
            <View style={styles.roleModuleHeader}>
              <Text style={styles.roleModuleName}>{mod.name}</Text>
            </View>
            <View style={styles.roleSubList}>
              {(mod.sub_module || []).map((sub: any) => {
                const currentPerm = roleState[mod.id]?.[sub.id] || '';
                return (
                  <View key={sub.id} style={styles.roleSubRow}>
                    <Text style={styles.roleSubName}>{sub.name}</Text>
                    <View style={[styles.dropdownWrap, { height: 40, width: 140 }]}>
                      <select 
                        style={styles.webSelect}
                        value={currentPerm}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRoleState(prev => {
                            const next = { ...prev };
                            if (!next[mod.id]) next[mod.id] = {};
                            if (!val) delete next[mod.id][sub.id];
                            else next[mod.id][sub.id] = val;
                            return next;
                          });
                        }}
                      >
                        <option value="">No Access</option>
                        {roleAssets.permissions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderSubscriptionEditor = () => {
    const current = rows[0] || {};
    const pkg = subscriptionPackages.find(p => p.id === current.package_id) || subscriptionPackages[0] || {};

    const nextStart = current.toDate || new Date().toISOString().split('T')[0];
    const nextEnd = (() => {
      try {
        const d = new Date(nextStart);
        d.setMonth(d.getMonth() + 1);
        return d.toISOString().split('T')[0];
      } catch { return ''; }
    })();

    const extensionTotal =
      (extraUnits.counter ? (pkg?.extension_pricing?.counterPrice || 5) : 0) +
      (extraUnits.waiter ? (pkg?.extension_pricing?.waiterPrice || 2) : 0) +
      (extraUnits.storage ? (pkg?.extension_pricing?.storagePrice || 10) : 0);

    return (
      <View style={styles.subEditorWrap}>
        <View style={styles.subPlanDetailSec}>
          <Text style={styles.subPlanSecTitle}>Plan Detail</Text>
          <View style={styles.subPlanDetailRow}>
            <Text style={styles.subPlanDetailKey}>Duration:</Text>
            <Text style={styles.subPlanDetailVal}>{pkg?.type || 'Monthly'}</Text>
          </View>
          <View style={styles.subPlanDetailRow}>
            <Text style={styles.subPlanDetailKey}>Validity:</Text>
            <Text style={styles.subPlanDetailVal}>{nextStart} to {nextEnd}</Text>
          </View>
          <View style={styles.subPlanDetailRow}>
            <Text style={styles.subPlanDetailKey}>Total Amount:</Text>
            <Text style={styles.subPlanDetailVal}>${extensionTotal.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.subPlanDivider} />

        <View style={styles.subAddonRow}>
          {[
            { key: 'counter', label: 'Add Counter' },
            { key: 'waiter', label: 'Add Waiter Counter' },
            { key: 'storage', label: 'Add Storage' },
          ].map(item => (
            <TouchableOpacity
              key={item.key}
              style={[styles.subAddonBtn, extraUnits[item.key] && styles.subAddonBtnActive]}
              onPress={() => setExtraUnits(p => ({ ...p, [item.key]: !p[item.key] }))}
            >
              <Text style={[styles.subAddonLabel, extraUnits[item.key] && styles.subAddonLabelActive]}>
                {item.label}
              </Text>
              <View style={[styles.subAddonCheck, extraUnits[item.key] && styles.subAddonCheckActive]}>
                {extraUnits[item.key] && <Text style={styles.subAddonCheckMark}>✓</Text>}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, moduleCode === 'subscription' && styles.subscriptionContainer]} onStartShouldSetResponder={() => { setOpenActionId(''); return false; }}>
      {moduleCode !== 'subscription' && (
        <LinearGradient colors={['#eef7f8', '#cce5e7', '#a5d3d6', '#86c2c6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      )}
      {moduleCode !== 'subscription' && <View style={styles.starryOverlay} />}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {moduleCode === 'role_management' ? (
          <View style={styles.roleTopbar}>
            <View style={styles.roleTitlePill}>
              <Text style={styles.roleTitlePillText}>{config.title}</Text>
            </View>
            <TouchableOpacity activeOpacity={0.8} onPress={handleCreate} style={styles.roleAddBtn}>
              <Text style={styles.roleAddBtnText}>{config.actionLabel}</Text>
            </TouchableOpacity>
          </View>
        ) : moduleCode !== 'subscription' ? (
          <BlurView intensity={55} tint="light" style={styles.headerGlass}>
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.title}>{config.title}</Text>
                <Text style={styles.subtitle}>{config.subtitle}</Text>
              </View>

              <View style={styles.actionsBox}>
                <View style={styles.searchGlass}>
                  <TextInput style={styles.searchInput} placeholder={`Search ${config.title}...`} placeholderTextColor="#5a787b" value={search} onChangeText={setSearch} />
                  <Search size={18} color="#5a787b" style={{ marginRight: 12 } as any} />
                </View>
                <TouchableOpacity activeOpacity={0.8} onPress={handleCreate}>
                  <LinearGradient colors={['#245a5e', '#1c474a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btnPrimary}>
                    <Text style={styles.btnText}>{config.actionLabel}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </BlurView>
        ) : null}

        {loading ? (
          <View style={styles.centerBox}><ActivityIndicator size="large" color="#ffffff" /></View>
        ) : (
          <View>
            {moduleCode === 'subscription' && renderSubscriptionDashboard()}
            {moduleCode !== 'subscription' && (
              moduleCode === 'branch' ? (
                renderBranchTable()
              ) : (
                <View style={styles.grid}>
                  {filtered.map((row, i) => renderItem(row, i))}
                  {filtered.length === 0 && !loading && (
                    <Text style={styles.emptyText}>{config.emptyLabel}</Text>
                  )}
                </View>
              )
            )}
          </View>
        )}
      </ScrollView>

      <Modal visible={showEditor} transparent animationType="fade" onRequestClose={() => setShowEditor(false)}>
        <View style={styles.modalBackdrop}>
          <BlurView intensity={85} tint="light" style={styles.modalGlass}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{moduleCode === 'subscription' ? 'Update Subscription Plan' : editorMode === 'create' ? config.actionLabel : `Edit ${config.title.slice(0,-1)}`}</Text>
              <TouchableOpacity onPress={() => setShowEditor(false)} style={styles.modalClose}>
                <X size={24} color="#ca5353" />
              </TouchableOpacity>
            </View>
            
            <ScrollView contentContainerStyle={styles.modalScrollContent}>
              <View style={styles.formGrid}>
                {config.formFields.map((field, idx) => {
                  // Show section header right before country_id field for branch module
                  const showAddressSection = moduleCode === 'branch' && field.key === 'country_id';
                  
                  return (
                    <React.Fragment key={field.key}>
                      {showAddressSection && (
                        <View style={[styles.formSectionGroup, { width: '100%' }]}>
                          <Text style={styles.formSectionTitle}>Company Address</Text>
                        </View>
                      )}
                      
                      <View style={field.type === 'boolean' ? styles.formGroupFull : styles.formGroupHalf}>
                        <Text style={styles.label}>{field.label}</Text>
                        {field.type === 'dropdown' ? (
                          <View style={styles.dropdownWrap}>
                            <select
                              style={styles.webSelect}
                              value={formState[field.key] || ''}
                              onChange={(e) => setFormState({ ...formState, [field.key]: e.target.value })}
                            >
                              <option value="">Select {field.label}</option>
                              {(dropdownOptions[field.key] || []).map((opt: any) => (
                                <option key={opt[field.dropdownValueKey || 'id']} value={opt[field.dropdownValueKey || 'id']}>
                                  {opt[field.dropdownLabelKey || 'name'] || opt.fullName || opt.title}
                                </option>
                              ))}
                            </select>
                          </View>
                        ) : field.type === 'boolean' ? (
                          <View style={styles.switchRow}>
                            <Text style={styles.switchLabel}>{field.label}</Text>
                            <Switch
                              value={!!formState[field.key]}
                              onValueChange={(val) => setFormState({ ...formState, [field.key]: val })}
                              trackColor={{ false: '#d1d1d1', true: '#245a5e' }}
                            />
                          </View>
                        ) : (
                          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                            <TextInput
                              style={[styles.input, { flex: 1 }, field.type === 'number' && { textAlign: 'right' }]}
                              placeholder={`Enter ${field.label.toLowerCase()}`}
                              placeholderTextColor="#94a3b8"
                              value={String(formState[field.key] || '')}
                              onChangeText={(text) => setFormState({ ...formState, [field.key]: text })}
                              keyboardType={field.type === 'number' ? 'numeric' : 'default'}
                            />
                            {moduleCode === 'passcode' && field.key === 'code' && (
                               <TouchableOpacity 
                                 style={styles.genBtn} 
                                 onPress={() => {
                                   const rnd = Math.floor(100000 + Math.random() * 900000).toString();
                                   setFormState(p => ({...p, code: rnd}));
                                 }}
                               >
                                 <RefreshCw size={18} color="#fff" />
                               </TouchableOpacity>
                            )}
                          </View>
                        )}
                      </View>
                    </React.Fragment>
                  );
                })}
              </View>

              {moduleCode === 'role_management' && renderRoleEditor()}
              {moduleCode === 'subscription' && renderSubscriptionEditor()}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowEditor(false)}>
                <Text style={styles.modalCancelTxt}>{moduleCode === 'subscription' ? 'BACK' : 'CANCEL'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSaveBtn, saving && { opacity: 0.7 }]} onPress={submitEditor} disabled={saving}>
                <Text style={styles.modalSaveTxt}>{saving ? 'PROCESSING...' : moduleCode === 'subscription' ? 'PAY' : 'SAVE'}</Text>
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
  starryOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { padding: 20, gap: 20, paddingBottom: 100 },
  headerGlass: { borderRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', overflow: 'hidden' },
  headerTop: { flexDirection: width > 768 ? 'row' : 'column', justifyContent: 'space-between', alignItems: width > 768 ? 'flex-start' : 'stretch', gap: 16 },
  title: { fontSize: 32, fontWeight: '800', color: '#13393c', letterSpacing: 0.5 },
  subtitle: { fontSize: 15, color: '#396366', marginTop: 4 },

  actionsBox: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  searchGlass: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.6)', borderWidth: 1, borderColor: '#fff', borderRadius: 24, height: 48, minWidth: 280 },
  searchInput: { flex: 1, height: '100%', paddingHorizontal: 18, fontSize: 15, color: '#1e4245' },
  btnPrimary: { height: 48, paddingHorizontal: 24, borderRadius: 24, justifyContent: 'center', alignItems: 'center', shadowColor: '#1d5e5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnText: { color: '#ffffff', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  centerBox: { minHeight: 250, justifyContent: 'center', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  
  cardGlass: { width: width > 1024 ? 240 : (width - 60)/2, minHeight: 220, borderRadius: 28, padding: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)', overflow: 'visible', shadowColor: '#3c797d', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 8 },
  cardIconRing: { width: 88, height: 88, borderRadius: 44, padding: 6, borderWidth: 2, borderColor: '#fff', elevation: 5, shadowColor: '#3c797d', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  cardIconInner: { flex: 1, borderRadius: 40, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '900', color: '#113538', marginTop: 18, textAlign: 'center', letterSpacing: 0.5 },
  cardSubtitle: { fontSize: 14, color: '#3d6164', fontWeight: '700', marginTop: 6, textAlign: 'center' },
  
  kebabWrap: { position: 'absolute', top: 12, right: 12, zIndex: 10 },
  kebabBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#fff' },
  actionMenuGlass: { position: 'absolute', top: 40, right: 0, width: 140, borderRadius: 16, padding: 8, backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 8 },
  actionMenuItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12, borderRadius: 10 },
  actionMenuDivider: { height: 1, backgroundColor: '#e2eff0', marginVertical: 4 },
  actionMenuText: { fontSize: 15, color: '#2a4d51', fontWeight: '700' },
  
  emptyText: { width: '100%', textAlign: 'center', color: '#154146', fontSize: 18, fontWeight: '700', marginTop: 60 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(9, 28, 30, 0.5)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalGlass: { width: '100%', maxWidth: width > 1024 ? 800 : width > 768 ? 700 : width - 32, maxHeight: '90%', borderRadius: 28, padding: 32, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', overflow: 'hidden', flexDirection: 'column' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(21, 63, 67, 0.08)' },
  modalTitle: { fontSize: 28, fontWeight: '900', color: '#113538', flex: 1 },
  modalClose: { padding: 8, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  modalScrollContent: { paddingHorizontal: 4, paddingVertical: 12, gap: 20 },
  
  formSectionGroup: { marginBottom: 16, paddingBottom: 14, borderBottomWidth: 1.5, borderBottomColor: 'rgba(21, 63, 67, 0.1)', width: '100%' },
  formSectionTitle: { fontSize: 18, fontWeight: '800', color: '#1a5e5c', marginBottom: 4, letterSpacing: 0.3 },

  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 20, paddingTop: 24, borderTopWidth: 1, borderTopColor: 'rgba(21, 63, 67, 0.08)' },
  modalCancelBtn: { minWidth: 140, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)' },
  modalCancelTxt: { fontSize: 15, fontWeight: '800', color: '#3d7078' },
  modalSaveBtn: { minWidth: 160, height: 52, borderRadius: 26, backgroundColor: '#1a5e5c', alignItems: 'center', justifyContent: 'center', shadowColor: '#1d5e5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  modalSaveTxt: { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },

  genBtn: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#245a5e', alignItems: 'center', justifyContent: 'center' },
  
  roleInfoBox: { flexDirection: 'row', gap: 12, backgroundColor: 'rgba(21,63,67,0.05)', padding: 16, borderRadius: 16, marginBottom: 10 },
  roleInfoTitle: { fontSize: 15, fontWeight: '800', color: '#13393c' },
  roleInfoText: { fontSize: 13, color: '#396366', marginTop: 2 },
  roleModuleCard: { backgroundColor: 'rgba(255,255,255,0.4)', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', marginBottom: 12 },
  roleModuleHeader: { marginBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(21,63,67,0.05)', paddingBottom: 8 },
  roleModuleName: { fontSize: 16, fontWeight: '900', color: '#13393c' },
  roleSubList: { gap: 10 },
  roleSubRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roleSubName: { fontSize: 14, color: '#396366', fontWeight: '700' },
  
  subDetailBox: { backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#fff' },
  subDetailTitle: { fontSize: 17, fontWeight: '900', color: '#13393c', marginBottom: 12 },
  subInclusionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  subInclusionText: { fontSize: 14, color: '#396366', fontWeight: '600' },
  extraSection: { gap: 14 },
  extraTitle: { fontSize: 14, fontWeight: '800', color: '#13393c', textTransform: 'uppercase', letterSpacing: 1 },
  extraRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  extraLabel: { fontSize: 15, fontWeight: '700', color: '#1a4345' },
  extraPrice: { fontSize: 12, color: '#5a787b' },
  qtyBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#c8e1e3', padding: 4 },
  qtyBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qtyText: { width: 30, textAlign: 'center', fontSize: 15, fontWeight: '900', color: '#13393c' },
  totalBox: { marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(21,63,67,0.1)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 16, fontWeight: '800', color: '#5a787b' },
  totalValue: { fontSize: 24, fontWeight: '900', color: '#245a5e' },

  // Specialized Styles
  tableGlass: { borderRadius: 24, padding: 0, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)', overflow: 'hidden', shadowColor: '#3c797d', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 5 },
  tableHeaderGreen: { flexDirection: 'row', paddingVertical: 18, backgroundColor: '#1a5e5c', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.2)' },
  tableHeadCell: { fontSize: 13, fontWeight: '900', color: '#ffffff', textTransform: 'uppercase', letterSpacing: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: 'rgba(21,63,67,0.08)', backgroundColor: 'rgba(255,255,255,0.5)' },
  tableCell: { fontSize: 14, color: '#13393c', fontWeight: '500' },
  statusPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, minWidth: 60, alignItems: 'center' },
  statusPillActive: { backgroundColor: 'rgba(26, 94, 92, 0.1)' },
  statusPillInactive: { backgroundColor: 'rgba(202, 83, 83, 0.1)' },
  statusPillText: { fontSize: 12, fontWeight: '900', textTransform: 'lowercase' },
  statusTextActive: { color: '#1a5e5c' },
  statusTextInactive: { color: '#ca5353' },
  tableActionBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#1a5e5c', alignItems: 'center', justifyContent: 'center', shadowColor: '#1d5e5c', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },

  tableCard: { width: width > 1024 ? 260 : (width - 60)/2, height: 280, borderRadius: 28, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)', shadowColor: '#3c797d', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  cardKebab: { position: 'absolute', top: 12, right: 12, zIndex: 10, padding: 6, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 12 },
  tableImageContainer: { height: 160, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.5)' },
  tableIllustration: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  tableIllustrationInner: { alignItems: 'center', justifyContent: 'center' },
  tableTop3D: { width: 100, height: 50, borderRadius: 8, transform: [{ skewX: '-10deg' }, { perspective: 100 }], borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: '#94a3b8' },
  tableLeg3D: { width: 10, height: 60, borderRadius: 2, backgroundColor: '#64748b' },
  tableBackSupport: { position: 'absolute', top: 30, right: 10, width: 80, height: 40, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 8, zIndex: -1 },
  tableCardContent: { padding: 20, alignItems: 'center', flex: 1, justifyContent: 'center' },
  tableCardName: { fontSize: 20, fontWeight: '900', color: '#13393c', letterSpacing: 0.5 },
  tableCardSeats: { fontSize: 14, color: '#3d6164', marginTop: 8, fontWeight: '800', textTransform: 'uppercase', opacity: 0.8 },

  // Master glass cards for Role, Passcode and Shift (3D aesthetics)
  beautifulGlassCard: { 
    width: width > 1024 ? 320 : width > 640 ? '47%' : '100%', 
    minHeight: 180,
    borderRadius: 24, 
    padding: 24, 
    borderWidth: 1.5, 
    borderColor: 'rgba(255,255,255,0.9)', 
    shadowColor: '#3c797d', 
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 20, 
    elevation: 8,
    marginTop: 16,
    overflow: 'visible',
    justifyContent: 'flex-start',
  },
  beautifulGlassHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 8 },
  beautifulGlassName: { fontSize: 20, fontWeight: '900', color: '#13393c', flex: 1, marginRight: 8, letterSpacing: 0.5 },
  beautifulGlassSub: { fontSize: 13, color: '#3d6164', fontWeight: '700', marginBottom: 24, textTransform: 'uppercase', letterSpacing: 0.8 },
  beautifulGlassBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#1d5e5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  beautifulGlassBtnTxt: { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 1 },

  roleTopbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, marginTop: 10 },
  roleTitlePill: { backgroundColor: 'rgba(255,255,255,0.6)', paddingVertical: 10, paddingHorizontal: 22, borderRadius: 999, borderWidth: 1, borderColor: '#fff' },
  roleTitlePillText: { fontSize: 16, fontWeight: '900', color: '#1a4345', letterSpacing: 1 },
  roleAddBtn: { backgroundColor: '#1a4345', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 999, shadowColor: '#1d5e5c', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4  },
  roleAddBtnText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 0.8 },
  roleEditBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 12 },

  // Subscription editor (Flutter-style)
  subEditorWrap: { gap: 24 },
  subPlanDetailSec: { gap: 10 },
  subPlanSecTitle: { fontSize: 17, fontWeight: '800', color: '#1a4345', marginBottom: 6 },
  subPlanDetailRow: { flexDirection: 'row', gap: 10 },
  subPlanDetailKey: { fontSize: 14, color: '#5a787b', fontWeight: '600', width: 120 },
  subPlanDetailVal: { fontSize: 14, color: '#13393c', fontWeight: '700', flex: 1 },
  subPlanDivider: { height: 1, backgroundColor: '#d8e8ea', marginVertical: 8 },
  subAddonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  subAddonBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 8, backgroundColor: '#f2f6f7', borderWidth: 1.5, borderColor: '#c8dfe1' },
  subAddonBtnActive: { backgroundColor: '#1a4345', borderColor: '#1a4345' },
  subAddonLabel: { fontSize: 14, fontWeight: '700', color: '#396366' },
  subAddonLabelActive: { color: '#fff' },
  subAddonCheck: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: '#a0b8bb', alignItems: 'center', justifyContent: 'center' },
  subAddonCheckActive: { backgroundColor: 'rgba(255,255,255,0.25)', borderColor: 'rgba(255,255,255,0.5)' },
  subAddonCheckMark: { color: '#fff', fontSize: 11, fontWeight: '900' },

  subDashboard: { gap: 20 },
  subPage: { flex: 1, paddingBottom: 40 },
  subCardContainer: { 
    alignItems: 'flex-start',
    width: '100%',
    paddingLeft: width > 1024 ? 40 : 10
  },
  subPageHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 10,
  },
  subPageTitle: { fontSize: 32, fontWeight: '800', color: '#13393c' },
  subPageDesc: { fontSize: 15, color: '#5a787b', marginBottom: 24, paddingLeft: 2 },
  updatePlanBtn: { backgroundColor: '#13393c', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, height: 40, justifyContent: 'center' },
  updatePlanText: { color: '#fff', fontWeight: '800', fontSize: 13, textTransform: 'uppercase' },

  currentPlanCard: {
    width: width > 768 ? 440 : '100%',
    height: 600,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 24,
    padding: 32,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: '#3c797d',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  planStatusBadge: { backgroundColor: '#00adef', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 20 },
  planStatusText: { color: '#fff', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  planTypePill: { backgroundColor: '#f2f5f6', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#dce8ea', alignSelf: 'center', marginBottom: 16 },
  planTypeText: { fontSize: 15, fontWeight: '700', color: '#245a5e', textAlign: 'center' },
  planPrice: { fontSize: 40, fontWeight: '900', color: '#13393c', textAlign: 'center', marginBottom: 4 },
  planSubPrice: { fontSize: 13, color: '#7a9098', textAlign: 'center', marginBottom: 24 },
  planFeatures: { gap: 10, marginBottom: 8 },
  featureTitle: { fontSize: 15, fontWeight: '800', color: '#13393c', marginBottom: 8 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 14, color: '#13393c', fontWeight: '500' },
  planDivider: { width: '100%', height: 1, backgroundColor: '#eaeff2', marginVertical: 20 },
  planDetailsBlock: { flexDirection: 'row', gap: 16, marginBottom: 8 },
  planDetailsLabel: { fontSize: 14, fontWeight: '800', color: '#13393c', minWidth: 110 },
  planDetailsRows: { flex: 1, gap: 8 },
  detailItem: { flexDirection: 'row', gap: 8 },
  detKey: { fontSize: 13, color: '#7a9098', minWidth: 90 },
  detVal: { fontSize: 13, color: '#13393c', fontWeight: '700', flex: 1 },
  planActionRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
  planRenewalBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#c8dde0', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  planRenewalText: { fontSize: 14, fontWeight: '700', color: '#13393c' },
  planChangeBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#c8dde0', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  planChangeText: { fontSize: 14, fontWeight: '700', color: '#13393c' },

  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 20, gap: 12 },
  paginationText: { fontSize: 13, color: '#5a787b', fontWeight: '600' },

  inputGroup: { width: '100%', gap: 10 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.5)', padding: 18, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  switchLabel: { fontSize: 15, fontWeight: '800', color: '#1a4345' },
  switchGroup: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  label: { fontSize: 14, fontWeight: '800', color: '#1a4345', marginBottom: 10, marginLeft: 2 },
  input: { height: 56, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 14, paddingHorizontal: 18, fontSize: 15, color: '#113538', borderWidth: 1.5, borderColor: '#d0e2e4' },
  
  dropdownWrap: { height: 56, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: '#d0e2e4' },
  webSelect: { width: '100%', height: '100%', backgroundColor: 'transparent', borderWidth: 0, paddingLeft: 18, paddingRight: 18, fontSize: 15, color: '#113538' },

  formGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 20, marginBottom: 12 },
  formGroupHalf: { width: '48%', marginBottom: 24 },
  formGroupFull: { width: '100%', marginBottom: 24 },
});
