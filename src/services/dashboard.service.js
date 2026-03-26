import { apiService } from './api.service';

const ENDPOINT = '/admin/dashboard';

const sanitizeParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== null && value !== undefined && String(value).trim() !== '',
    ),
  );

const dashboardService = {
  async getDashboard(params = {}) {
    const response = await apiService.get(ENDPOINT, { params: sanitizeParams(params) });
    return response?.data ?? null;
  },
};

export default dashboardService;
