import apiServerClient from '@/lib/apiServerClient';

async function request(path, options = {}) {
  const response = await apiServerClient.fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.error || data?.message || 'The request failed. Please try again.');
  }

  return data;
}

export async function listStaff() {
  const data = await request('/staff');
  return data.staff || [];
}

export async function inviteStaff(payload) {
  const data = await request('/staff/invite', { method: 'POST', body: payload });
  return data.staff;
}

export async function updateStaff(staffId, payload) {
  const data = await request(`/staff/${staffId}`, { method: 'PATCH', body: payload });
  return data.staff;
}

export async function sendStaffPasswordReset(staffId) {
  return request(`/staff/${staffId}/reset-password`, { method: 'POST' });
}
