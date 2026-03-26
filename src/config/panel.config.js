export const DRAWER_TYPES = {
  POS: 'pos',
  MENU: 'menu',
  ADMIN: 'admin',
  SUPERADMIN: 'super_admin',
  EMPLOYEE: 'employee',
  HR: 'hr',
  REPORTS: 'reports',
  INVENTORY: 'inventory',
};

export const MODULE_CARDS = [
  { key: DRAWER_TYPES.ADMIN, label: 'Admin', icon: '🛠️' },
  { key: DRAWER_TYPES.HR, label: 'HR', icon: '👥' },
  { key: DRAWER_TYPES.REPORTS, label: 'Reports', icon: '📊' },
  { key: DRAWER_TYPES.MENU, label: 'Menu', icon: '🍽️' },
  { key: DRAWER_TYPES.INVENTORY, label: 'Inventory', icon: '📦' },
  { key: DRAWER_TYPES.POS, label: 'POS', icon: '🧾' },
];

export const ADMIN_MENU_ITEMS = [
  { name: 'Dashboard', code: 'dashboard' },
  { name: 'Branch', code: 'branch' },
  { name: 'Storage Point', code: 'storage_location' },
  { name: 'Tables', code: 'tables' },
  { name: 'Passcode', code: 'passcode' },
  { name: 'Role Management', code: 'role_management' },
  { name: 'Subscription', code: 'subscription' },
  { name: 'Payment Method', code: 'payment_method' },
];

export const SUPER_ADMIN_MENU_ITEMS = [
  { name: 'DASHBOARD', code: 'dashboard' },
  { name: 'COMPANIES', code: 'companies' },
  { name: 'SUBSCRIPTION', code: 'subscription' },
];

export const HR_MENU_ITEMS = [
  { name: 'Manage Employee', code: 'manage_employee' },
  { name: 'Department', code: 'department' },
  { name: 'Designation', code: 'designation' },
  { name: 'Shift Slot', code: 'shift' },
];

export const REPORTS_MENU_ITEMS = [
  { name: 'Sales Report', code: 'sales_summary_report' },
  { name: 'Sales Invoice', code: 'sale_report' },
  { name: 'POS Report', code: 'pos_report' },
  { name: 'Purchase', code: 'purchase_report' },
  { name: 'Expense Report', code: 'expense_report' },
  { name: 'Profit&Loss Report', code: 'pl_report' },
  { name: 'Analytics', code: 'analytics' },
  { name: 'Account Type', code: 'account_type' },
  { name: 'Account Chart', code: 'account_chart' },
  { name: 'Voucher', code: 'voucher' },
  { name: 'Ledger', code: 'ledger' },
];

export const MENU_MENU_ITEMS = [
  { name: 'Category', code: 'category' },
  { name: 'Sub Category', code: 'sub_category' },
  { name: 'Menu', code: 'menu' },
  { name: 'Add-ons Management', code: 'addon_management' },
  { name: 'Combo Offers', code: 'combo_offers' },
];

export const INVENTORY_MENU_ITEMS = [
  { name: 'DASHBOARD', code: 'dashboard' },
  { name: 'BATCH', code: 'batch' },
  { name: 'PRODUCTS', code: 'products' },
  { name: 'PRE-MIX', code: 'pre_mix' },
  { name: 'PRICING', code: 'pricing' },
  { name: 'PACKAGE TYPE', code: 'package_type' },
  { name: 'PURCHASE', code: 'purchase' },
  { name: 'PURCHASE RETURN', code: 'purchase_return' },
  { name: 'TRANSFER STOCK', code: 'transfer_stock' },
  { name: 'VENDOR', code: 'vendor' },
  { name: 'RECEIVE STOCK', code: 'receive_stock' },
  { name: 'BULK STOCK', code: 'bulk_stock' },
  { name: 'STOCK', code: 'stock' },
  { name: 'EXPIRY STOCK', code: 'expiry_stock' },
  { name: 'WASTAGE', code: 'wastage' },
];

export const POS_MENU_ITEMS = [
  { name: 'Live Counter', code: 'live_counter' },
  { name: 'Product Pricing', code: 'product_pricing' },
  { name: 'Delivery Partner', code: 'delivery_partner' },
  { name: 'Cashier Counter', code: 'cashier_counter' },
  { name: 'Waiter Counter', code: 'waiter_counter' },
];
