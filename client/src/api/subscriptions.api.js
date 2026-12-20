import { apiClient } from './client.js';

export async function fetchSubscriptions(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const { data } = await apiClient.get('/subscriptions', { params: cleanParams });
  return {
    subscriptions: data.data.subscriptions,
    pagination: data.meta.pagination,
  };
}

export async function fetchSubscriptionById(id) {
  const { data } = await apiClient.get(`/subscriptions/${id}`);
  return data.data.subscription;
}

export async function createSubscription(payload) {
  const { data } = await apiClient.post('/subscriptions', payload);
  return data.data.subscription;
}

export async function updateSubscription(id, payload) {
  const { data } = await apiClient.put(`/subscriptions/${id}`, payload);
  return data.data.subscription;
}

export async function pauseSubscription(id) {
  const { data } = await apiClient.patch(`/subscriptions/${id}/pause`);
  return data;
}

export async function resumeSubscription(id) {
  const { data } = await apiClient.patch(`/subscriptions/${id}/resume`);
  return data;
}

export async function cancelSubscription(id, payload = {}) {
  const { data } = await apiClient.patch(`/subscriptions/${id}/cancel`, payload);
  return data;
}

export async function deleteSubscription(id) {
  const { data } = await apiClient.delete(`/subscriptions/${id}`);
  return data;
}
