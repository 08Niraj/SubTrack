import { apiClient } from './client.js';

export async function registerUser(payload) {
  const { data } = await apiClient.post('/auth/register', payload);
  return data.data.user;
}

export async function loginUser(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data.data.user;
}

export async function logoutUser() {
  const { data } = await apiClient.post('/auth/logout');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/auth/me');
  return data.data.user;
}
