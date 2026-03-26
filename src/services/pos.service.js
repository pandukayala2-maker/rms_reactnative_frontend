import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';

const sanitizeParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => {
      if (value === null || value === undefined) return false;
      if (typeof value === 'string') return value.trim() !== '';
      return true;
    }),
  );

const requestWithFallback = async (method, endpoints, payload, config) => {
  let lastError;
  for (const endpoint of endpoints) {
    try {
      if (method === 'get' || method === 'delete') {
        return await apiService[method](endpoint, config);
      }
      return await apiService[method](endpoint, payload, config);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.rows)) return payload.rows;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.list)) return payload.list;
  if (Array.isArray(payload.counter)) return payload.counter;
  if (Array.isArray(payload.counters)) return payload.counters;
  if (Array.isArray(payload.branch)) return payload.branch;
  if (Array.isArray(payload.branches)) return payload.branches;

  const nested = payload.data;
  if (nested && typeof nested === 'object') {
    if (Array.isArray(nested.data)) return nested.data;
    if (Array.isArray(nested.rows)) return nested.rows;
    if (Array.isArray(nested.items)) return nested.items;
    if (Array.isArray(nested.list)) return nested.list;
    if (Array.isArray(nested.counter)) return nested.counter;
    if (Array.isArray(nested.counters)) return nested.counters;
    if (Array.isArray(nested.branch)) return nested.branch;
    if (Array.isArray(nested.branches)) return nested.branches;
  }

  return [];
};

class PosService {
  // ── Counter Management ────────────────────────────────────────
  async getCounters(params = {}) {
    const res = await requestWithFallback(
      'get',
      [API_ENDPOINTS.COUNTERS, '/counter', 'v1/counter', '/v1/counter'],
      undefined,
      { params: sanitizeParams(params) },
    );
    return extractList(res);
  }

  async getBranches(params = {}) {
    const res = await requestWithFallback(
      'get',
      [API_ENDPOINTS.BRANCHES, 'admin/branch', '/admin/branch'],
      undefined,
      { params: sanitizeParams(params) },
    );
    return extractList(res);
  }

  async createCounter(data) {
    const res = await requestWithFallback(
      'post',
      [API_ENDPOINTS.COUNTERS, '/counter', 'v1/counter', '/v1/counter'],
      data,
    );
    return res?.data ?? res;
  }

  async updateCounter(id, data) {
    const res = await requestWithFallback(
      'patch',
      [
        API_ENDPOINTS.COUNTER_DETAIL(id),
        `/counter/${id}`,
        `v1/counter/${id}`,
        `/v1/counter/${id}`,
      ],
      data,
    );
    return res?.data ?? res;
  }

  async getWaiterCounters(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.WAITER_COUNTERS, { params: sanitizeParams(params) });
    return extractList(res);
  }

  // ── Delivery Partners ─────────────────────────────────────────
  async getDeliveryPartners(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.DELIVERY_PARTNERS, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async createDeliveryPartner(data) {
    const res = await apiService.post(API_ENDPOINTS.DELIVERY_PARTNERS, data);
    return res?.data ?? res;
  }

  async updateDeliveryPartner(id, data) {
    const res = await apiService.patch(API_ENDPOINTS.DELIVERY_PARTNER_DETAIL(id), data);
    return res?.data ?? res;
  }

  async deleteDeliveryPartner(id) {
    const res = await apiService.delete(API_ENDPOINTS.DELIVERY_PARTNER_DETAIL(id));
    return res?.data ?? res;
  }

  // ── Product Pricing ───────────────────────────────────────────
  async getProductPricing(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.PRODUCT_PRICING, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async updateProductPricing(id, data) {
    const res = await apiService.patch(API_ENDPOINTS.PRODUCT_PRICING_DETAIL(id), data);
    return res?.data ?? res;
  }

  // ── POS Terminal ──────────────────────────────────────────────
  async getCategories(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_CATEGORIES, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getMenuItems(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_MENU, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getProducts(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_PRODUCTS, {
      params: sanitizeParams({ isSaleable: true, isPackaging: true, ...params }),
    });
    return res?.data ?? res ?? [];
  }

  async getComboOffers(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_COMBO_OFFERS, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getAddonsByMenu(menuId, params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_ADDONS_BY_MENU(menuId), { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getAddonsByProduct(productId, params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_ADDONS_BY_PRODUCT(productId), { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getTables(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_TABLES, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async searchCustomers(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_CUSTOMERS, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getPaymentMethods(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_PAYMENT_METHODS, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getActiveSession(isWaiter = false) {
    const endpoint = isWaiter ? API_ENDPOINTS.POS_ACTIVE_WAITER_SESSION : API_ENDPOINTS.POS_ACTIVE_SESSION;
    const res = await apiService.get(endpoint);
    return res?.data ?? res ?? {};
  }

  async closeSession(id, payload = {}, isWaiter = false) {
    const endpoint = isWaiter
      ? API_ENDPOINTS.POS_WAITER_SESSION_DETAIL(id)
      : API_ENDPOINTS.POS_SESSION_DETAIL(id);
    const res = await apiService.patch(endpoint, payload);
    return res?.data ?? res;
  }

  async openSession(payload = {}, isWaiter = false) {
    const endpoints = isWaiter
      ? [
          API_ENDPOINTS.POS_WAITER_SESSIONS || 'counter/waiter-session',
          '/counter/waiter-session',
          'v1/counter/waiter-session',
          '/v1/counter/waiter-session',
        ]
      : [
          API_ENDPOINTS.POS_SESSIONS,
          '/counter/session',
          'v1/counter/session',
          '/v1/counter/session',
        ];

    const res = await requestWithFallback('post', endpoints, payload);
    return res?.data ?? res;
  }

  async placeOrder(data) {
    const res = await apiService.post(API_ENDPOINTS.POS_ORDERS, data);
    return res?.data ?? res;
  }

  async updateInvoice(data) {
    const res = await apiService.patch(API_ENDPOINTS.POS_UPDATE_INVOICE, data);
    return res?.data ?? res;
  }

  async getOrders(params = {}) {
    const res = await apiService.get(API_ENDPOINTS.POS_ORDERS, { params: sanitizeParams(params) });
    return res?.data ?? res ?? [];
  }

  async getOrderById(id, isOrderNumber = false) {
    const res = await apiService.get(API_ENDPOINTS.POS_ORDER_DETAIL(id), { params: sanitizeParams({ isOrderNumber }) });
    return res?.data ?? res ?? {};
  }
}

export const posService = new PosService();
export default posService;
