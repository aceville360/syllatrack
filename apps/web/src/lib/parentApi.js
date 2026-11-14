import parentPocketbase from '@/lib/parentPocketbase';

const API_BASE = '/hcgi/api';

async function request(path, options = {}) {
  const token = parentPocketbase.authStore.token;
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error || data?.message || 'The request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export const registerParent = (payload) =>
  request('/parent/register', { method: 'POST', body: JSON.stringify(payload) });

export const getParentSchools = () => request('/parent/schools');
export const getParentChildren = () => request('/parent/children');
export const getChildDashboard = (studentId) =>
  request(`/parent/child/${encodeURIComponent(studentId)}/dashboard`);
export const requestChildLink = (payload) =>
  request('/parent/link-request', { method: 'POST', body: JSON.stringify(payload) });
export const saveParentPreferences = (payload) =>
  request('/parent/preferences', { method: 'PATCH', body: JSON.stringify(payload) });
export const getParentNotifications = () => request('/parent/notifications');
export const markParentNotificationRead = (id) =>
  request(`/parent/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
