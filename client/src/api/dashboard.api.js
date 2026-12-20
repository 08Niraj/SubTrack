import { apiClient } from './client.js';

export async function fetchDashboardStats(upcomingDays = 30) {
  const { data } = await apiClient.get('/dashboard/stats', {
    params: { upcomingDays },
  });
  return data.data.stats;
}
