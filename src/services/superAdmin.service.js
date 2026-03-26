import { apiService } from './api.service';

const SUPER_ADMIN_ENDPOINTS = {
  companies: '/super-admin/admin',
  extendDays: '/super-admin/subscription-extension/extend-days',
  extendMonths: '/super-admin/subscription-extension/extend-months',
  extendYears: '/super-admin/subscription-extension/extend-years',
  extendGeneric: '/super-admin/subscription-extension/extend',
};

export const superAdminService = {
  async getCompanies(params = {}) {
    const response = await apiService.get(SUPER_ADMIN_ENDPOINTS.companies, { params });
    return response?.data ?? [];
  },

  async extendByDays(tenantId, days) {
    return apiService.post(SUPER_ADMIN_ENDPOINTS.extendDays, {
      tenant_id: tenantId,
      days,
    });
  },

  async extendByMonths(tenantId, months) {
    return apiService.post(SUPER_ADMIN_ENDPOINTS.extendMonths, {
      tenant_id: tenantId,
      months,
    });
  },

  async extendByYears(tenantId, years) {
    return apiService.post(SUPER_ADMIN_ENDPOINTS.extendYears, {
      tenant_id: tenantId,
      years,
    });
  },

  async extendCustomDays(tenantId, days) {
    return apiService.post(SUPER_ADMIN_ENDPOINTS.extendGeneric, {
      tenant_id: tenantId,
      extension_type: 'days',
      extension_value: days,
    });
  },
};

export default superAdminService;
