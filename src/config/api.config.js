import Constants from "expo-constants";
// API Configuration

// In Expo we can use Constants.expoConfig.extra or process.env (EXPO_PUBLIC_ prefix)
const DEFAULT_API_BASE_URL = 'https://pos.api.ansoftt.com:2810/v1';

const normalizeBaseUrl = (value) => {
  if (!value) return DEFAULT_API_BASE_URL;

  // Guard against accidental formatting
  const cleaned = String(value)
    .trim()
    .replace(/^['\"]|['\"]$/g, '')
    .replace(/;$/, '');
  // Ensure trailing slash for consistent relative path concatenation in Axios
  return (cleaned || DEFAULT_API_BASE_URL).replace(/\/+$/, '') + '/';
};

// Assuming you'd put EXPO_PUBLIC_API_BASE_URL in your .env
const API_BASE_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL);

export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
};

export const API_ENDPOINTS = {
  // Auth
  LOGIN: 'login',
  AUTO_LOGIN: 'auto-login',
  REFRESH_TOKEN: 'auth/refresh-token',
  
  // Menu
  MENU: 'menu',
  MENU_DETAIL: (id) => `menu/${id}`,
  
  // Categories
  CATEGORIES: 'category',
  CATEGORY_DETAIL: (id) => `category/${id}`,
  
  // Products
  PRODUCTS: 'product',
  PRODUCT_DETAIL: (id) => `product/${id}`,
  
  // Branches
  BRANCHES: 'admin/branch',
  BRANCH_DETAIL: (id) => `admin/branch/${id}`,
  
  // Orders
  ORDERS: 'order',
  ORDER_DETAIL: (id) => `order/${id}`,

  // POS Counter management
  COUNTERS: 'counter',
  COUNTER_DETAIL: (id) => `counter/${id}`,
  WAITER_COUNTERS: 'counter/waiter',
  DELIVERY_PARTNERS: 'counter/delivery-partner',
  DELIVERY_PARTNER_DETAIL: (id) => `counter/delivery-partner/${id}`,
  PRODUCT_PRICING: 'inventory/product/pricing',
  PRODUCT_PRICING_DETAIL: (id) => `inventory/product/pricing/${id}`,

  // POS Terminal
  POS_CATEGORIES: 'menu/category',
  POS_MENU: 'menu',
  POS_PRODUCTS: 'product',
  POS_COMBO_OFFERS: 'combo-offer',
  POS_ADDONS_BY_MENU: (id) => `addons/menu/${id}`,
  POS_ADDONS_BY_PRODUCT: (id) => `addons/product/${id}`,
  POS_TABLES: 'admin/table',
  POS_CUSTOMERS: 'counter/customer',
  POS_PAYMENT_METHODS: 'payment/method',
  POS_ORDERS: 'counter/order',
  POS_ORDER_DETAIL: (id) => `counter/order/${id}`,
  POS_UPDATE_INVOICE: 'counter/order/invoice',
  POS_ACTIVE_SESSION: 'counter/session/active',
  POS_SESSIONS: 'counter/session',
  POS_SESSION_DETAIL: (id) => `counter/session/${id}`,
  POS_ACTIVE_WAITER_SESSION: 'counter/waiter-session/active',
  POS_WAITER_SESSIONS: 'counter/waiter-session',
  POS_WAITER_SESSION_DETAIL: (id) => `counter/waiter-session/${id}`,
};

export const AUTH_USER_TYPES = ['admin', 'employee', 'super_admin'];

export default API_CONFIG;
