import React, { useMemo } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { View, StyleSheet, ScrollView } from 'react-native';
import Dashboard from './dashboard';
import { GenericModuleViewer, ModuleConfig } from '../../src/components/ui/GenericModuleViewer';
import { ReportsViewer } from '../../src/components/ui/ReportsViewer';
import { SuperAdminViewer } from '../../src/components/ui/SuperAdminViewer';
import POSCounterScreen from '../../src/components/pos/POSCounterScreen';
import MenuModuleScreen from '../../src/components/menu/MenuModuleScreen';
import AdminModuleScreen from '../../src/components/admin/AdminModuleScreen';
import ManageEmployeeScreen from '../../src/components/hr/ManageEmployeeScreen';
import InventoryDashboardScreen from '../../src/components/inventory/InventoryDashboardScreen';
import { InventoryViewer } from '../../src/components/ui/InventoryViewer';

// ---- Admin Configs ----
const ADMIN_MODULES: Record<string, ModuleConfig> = {
  branch: {
    title: 'Branch Management',
    endpoint: '/admin/branch',
    actionLabel: 'Add Branch',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Branch Name' },
      { key: 'code', label: 'Branch Code' },
      { key: 'phone', label: 'Phone Number' },
      { key: 'isHead', label: 'Is Head Branch', type: 'boolean' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  storage_location: {
    title: 'Storage Points',
    endpoint: '/inventory/warehouse',
    actionLabel: 'Add Warehouse',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Storage Name' },
      { key: 'code', label: 'Storage Code' },
      { key: 'branch.name', label: 'Branch' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  tables: {
    title: 'Tables',
    endpoint: '/admin/table',
    actionLabel: 'Add Table',
  },
  payment_method: {
    title: 'Payment Methods',
    endpoint: '/payment/method',
    actionLabel: 'Add Payment Method',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'code', label: 'Code' },
      { key: 'status', label: 'Status', type: 'boolean' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
};

const HR_MODULES: Record<string, ModuleConfig> = {
  manage_employee: {
    title: 'Manage Employee',
    endpoint: '/employee/profile',
    actionLabel: 'Add Employee',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'empId', label: 'Employee ID' },
      { key: 'officialEmail', label: 'Email' },
      { key: 'professional.designation.name', label: 'Designation' },
      { key: 'professional.department.name', label: 'Department' },
      { key: 'professional.branch.name', label: 'Branch' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  department: {
    title: 'Departments',
    endpoint: '/admin/department',
    actionLabel: 'Add Department',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Department Name' },
      { key: 'code', label: 'Code' },
      { key: 'branch.name', label: 'Branch' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  designation: {
    title: 'Designations',
    endpoint: '/admin/designation',
    actionLabel: 'Add Designation',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Designation' },
      { key: 'department.name', label: 'Department' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  shift: {
    title: 'Shift Slots',
    endpoint: '/admin/shift',
    actionLabel: 'Add Shift Slot',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Shift Name' },
      { key: 'fromTime', label: 'From' },
      { key: 'toTime', label: 'To' },
      { key: 'branch.name', label: 'Branch' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
};

const MENU_MODULES: Record<string, ModuleConfig> = {
  category: {
    title: 'Categories',
    endpoint: '/category',
    actionLabel: 'Add Category',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'description', label: 'Description' },
      { key: 'status', label: 'Status', type: 'boolean' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  sub_category: {
    title: 'Sub Categories',
    endpoint: '/menu/subcategory',
    actionLabel: 'Add Sub Category',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'description', label: 'Description' },
      { key: 'status', label: 'Status', type: 'boolean' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  menu: {
    title: 'Menu Items',
    endpoint: '/menu',
    actionLabel: 'Add Menu Item',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'price', label: 'Price', type: 'currency' },
      { key: 'status', label: 'Status', type: 'boolean' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  addon_management: {
    title: 'Add-ons',
    endpoint: '/addons',
    actionLabel: 'Add Add-on',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'price', label: 'Price', type: 'currency' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  combo_offers: {
    title: 'Combo Offers',
    endpoint: '/combo-offers',
    actionLabel: 'Add Combo',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Combo Name' },
      { key: 'price', label: 'Price', type: 'currency' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
};

const INVENTORY_MODULES: Record<string, ModuleConfig> = {
  batch: {
    title: 'Batch',
    endpoint: '/inventory/batch',
    actionLabel: 'Add Batch',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'batchNo', label: 'Batch No' },
      { key: 'product.name', label: 'Product' },
      { key: 'qty', label: 'Quantity' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  products: {
    title: 'Products',
    endpoint: '/inventory/product',
    actionLabel: 'Add Product',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'code', label: 'Code' },
      { key: 'status', label: 'Status', type: 'boolean' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  pre_mix: {
    title: 'Pre-Mix',
    endpoint: '/inventory/product-type',
    actionLabel: 'Add Pre-Mix',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Type' },
      { key: 'code', label: 'Code' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  pricing: {
    title: 'Pricing',
    endpoint: '/inventory/product/pricing',
    actionLabel: 'Add Pricing',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'product.name', label: 'Product' },
      { key: 'costPrice', label: 'Cost Price', type: 'currency' },
      { key: 'sellingUnitPrice', label: 'Selling Price', type: 'currency' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  package_type: {
    title: 'Package Type',
    endpoint: '/inventory/product/packaging-type',
    actionLabel: 'Add Package Type',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'code', label: 'Code' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  purchase: {
    title: 'Purchase',
    endpoint: '/inventory/purchase',
    actionLabel: 'Add Purchase',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'invoiceNo', label: 'Invoice No' },
      { key: 'vendor.name', label: 'Vendor' },
      { key: 'finalAmount', label: 'Final Amount', type: 'currency' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  purchase_return: {
    title: 'Purchase Return',
    endpoint: '/inventory/purchase-return',
    actionLabel: 'Add Purchase Return',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'invoiceNo', label: 'Invoice No' },
      { key: 'vendor.name', label: 'Vendor' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  transfer_stock: {
    title: 'Transfer Stock',
    endpoint: '/inventory/transfer-stock',
    actionLabel: 'Add Transfer',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'fromBranch.name', label: 'From Branch' },
      { key: 'toBranch.name', label: 'To Branch' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  vendor: {
    title: 'Vendor',
    endpoint: '/inventory/vendor',
    actionLabel: 'Add Vendor',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  receive_stock: {
    title: 'Receive Stock',
    endpoint: '/inventory/receive-stock',
    actionLabel: 'Add Receive Stock',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'invoiceNo', label: 'Invoice No' },
      { key: 'branch.name', label: 'Branch' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
  bulk_stock: {
    title: 'Bulk Stock',
    endpoint: '/inventory/stock',
    actionLabel: 'Add Stock',
    columns: [
      { key: '__index', label: 'Sr. No' },
      { key: 'product.name', label: 'Product' },
      { key: 'availableQty', label: 'Available Qty' },
      { key: '__actions', label: 'Action', type: 'actions' },
    ],
  },
};

// Simple empty forms mapping
const EMPTY_FORMS: Record<string, any> = {
  branch: { name: '', code: '', phone: '', isHead: false },
  department: { name: '', code: '', status: true },
  designation: { name: '', code: '', status: true },
  shift: { name: '', fromTime: '', toTime: '', status: true },
  manage_employee: {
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
  },
  category: { name: '', description: '', status: true },
  sub_category: { name: '', description: '', status: true },
  menu: { name: '', description: '', price: '0', status: true },
  addon_management: { name: '', price: '0' },
  combo_offers: { name: '', price: '0', description: '' },
  storage_location: { name: '', code: '', desc: '', location: '' },
  payment_method: { name: '', code: '', status: true },
  batch: { batchNo: '', qty: '' },
  products: { name: '', code: '', status: true },
  pre_mix: { name: '', code: '' },
  pricing: { costPrice: '', sellingUnitPrice: '' },
  package_type: { name: '', code: '' },
  purchase: { invoiceNo: '', finalAmount: '' },
  purchase_return: { invoiceNo: '' },
  transfer_stock: {},
  vendor: { name: '', phone: '' },
  receive_stock: { invoiceNo: '' },
  bulk_stock: { availableQty: '' },
};


export default function PanelContentRouter() {
  const { module, sub_module } = useLocalSearchParams();

  const activeModule = (Array.isArray(module) ? module[0] : module) || 'admin';
  const defaultSub = activeModule === 'menu' ? 'category' : 
                     activeModule === 'hr' ? 'manage_employee' :
                     activeModule === 'reports' ? 'sales_summary_report' :
                     activeModule === 'pos' ? 'live_counter' : 'dashboard';
  const activeSubModule = (Array.isArray(sub_module) ? sub_module[0] : sub_module) || defaultSub;

  // Handle POS Counter module
  if (activeModule === 'pos') {
    // Cashier & Waiter counters render full-screen (POSTerminal manages its own layout)
    const isTerminal = activeSubModule === 'cashier_counter' || activeSubModule === 'waiter_counter';
    if (isTerminal) {
      return (
        <POSCounterScreen
          moduleCode={activeSubModule}
          onBack={() => router.replace('/modules')}
        />
      );
    }
    return (
      <View style={styles.container}>
        <POSCounterScreen
          moduleCode={activeSubModule || 'live_counter'}
          onBack={() => router.replace('/modules')}
        />
      </View>
    );
  }

  if (activeModule === 'inventory' && activeSubModule === 'dashboard') {
    return <InventoryDashboardScreen />;
  }

  if (activeModule === 'inventory') {
    return (
      <View style={styles.container}>
        <InventoryViewer moduleCode={activeSubModule} />
      </View>
    );
  }

  // If dashboard, render the full visual Dashboard
  if (activeModule !== 'super_admin' && activeSubModule === 'dashboard') {
    return <Dashboard />;
  }

  // Handle Menu module submodules
  if (activeModule === 'menu' && MENU_MODULES[activeSubModule]) {
    return <MenuModuleScreen moduleCode={activeSubModule} />;
  }

  // Handle HR submodules
  if (activeModule === 'hr' && activeSubModule === 'manage_employee') {
    return <ManageEmployeeScreen />;
  }

  // HR department / designation / shift use AdminModuleScreen (which has full dropdown forms)
  if (activeModule === 'hr' && (activeSubModule === 'department' || activeSubModule === 'designation' || activeSubModule === 'shift')) {
    return <AdminModuleScreen moduleCode={activeSubModule} />;
  }

  if (activeModule === 'admin' && activeSubModule !== 'dashboard') {
    return <AdminModuleScreen moduleCode={activeSubModule} />;
  }

  // Handle Super Admin modules strictly
  if (activeModule === 'super_admin') {
     // For super admin, we pass the activeSubModule ('dashboard', 'subscription', 'companies') directly
     return (
       <View style={styles.container}>
         <SuperAdminViewer moduleCode={activeSubModule} />
       </View>
     );
  }

  // Handle Reports module strictly
  if (activeModule === 'reports') {
    return (
       <View style={styles.container}>
         <ReportsViewer moduleCode={activeSubModule} />
       </View>
    );
  }

  // Otherwise, lookup configs and render generic viewer
  const configMap = {
    ...ADMIN_MODULES,
    ...HR_MODULES,
    ...MENU_MODULES,
    ...INVENTORY_MODULES,
  };

  const moduleConfig = configMap[activeSubModule as keyof typeof configMap];

  if (!moduleConfig) {
    return (
       <ScrollView style={styles.container}>
         <Dashboard />
       </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <GenericModuleViewer 
        moduleCode={activeSubModule}
        moduleConfig={moduleConfig}
        emptyFormTemplate={EMPTY_FORMS[activeSubModule as keyof typeof EMPTY_FORMS]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  }
});
