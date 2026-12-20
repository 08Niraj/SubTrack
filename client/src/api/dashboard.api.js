import { apiClient } from './client.js';

export async function fetchDashboardStats({
  upcomingDays = 30,
  convert = false,
  displayCurrency = '',
} = {}) {
  const params = { upcomingDays };
  if (convert) {
    params.convert = true;
    if (displayCurrency) {
      params.displayCurrency = displayCurrency;
    }
  }

  const { data } = await apiClient.get('/dashboard/stats', { params });
  return data.data.stats;
}
