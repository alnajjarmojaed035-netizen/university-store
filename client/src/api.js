export function getDeviceIdentifier() {
  let id = localStorage.getItem('us_device_id');
  if (!id) {
    id = 'dev-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
    localStorage.setItem('us_device_id', id);
  }
  return id;
}

export function getDraftToken(type) {
  const key = `us_draft_token_${type}`;
  let token = localStorage.getItem(key);
  if (!token) {
    token = 'draft-' + type + '-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(key, token);
  }
  return token;
}

export function clearAllDraftTokens() {
  localStorage.removeItem('us_draft_token_JACKET');
  localStorage.removeItem('us_draft_token_GRADUATION');
  localStorage.removeItem('us_jacket_draft_local');
  localStorage.removeItem('us_grad_draft_local');
}

async function request(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const res = await fetch(url, {
    credentials: 'include',
    headers: isFormData
      ? options.headers
      : { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'حدث خطأ غير متوقع');
  }
  return data;
}

export const api = {
  getPublicInit: () => request('/api/public/init'),
  getDraft: (token) => request(`/api/public/draft/${token}`),
  saveDraft: (token, orderType, data) =>
    request(`/api/public/draft/${token}`, {
      method: 'PUT',
      body: JSON.stringify({ orderType, data }),
    }),
  submitOrder: (payload) =>
    request('/api/public/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  requestLogin: (password, deviceName) =>
    request('/api/auth/request-login', {
      method: 'POST',
      body: JSON.stringify({ password, deviceName, deviceIdentifier: getDeviceIdentifier() }),
    }),
  getLoginStatus: (requestId) => request(`/api/auth/login-status/${requestId}`),
  getMe: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  getAdminDevices: () => request('/api/admin/devices'),
  decideLoginRequest: (id, decision, rank) =>
    request(`/api/admin/login-requests/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision, rank }),
    }),
  changeDeviceRank: (id, action) =>
    request(`/api/admin/devices/${id}/rank`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
  removeDevice: (id) => request(`/api/admin/devices/${id}`, { method: 'DELETE' }),
  getPermissions: () => request('/api/admin/permissions'),
  updatePermissions: (rank, payload) =>
    request(`/api/admin/permissions/${rank}`, { method: 'PUT', body: JSON.stringify(payload) }),
  requestPasswordOtp: (currentPassword) =>
    request('/api/admin/password/request-otp', {
      method: 'POST',
      body: JSON.stringify({ currentPassword }),
    }),
  confirmPasswordChange: (otp, newPassword) =>
    request('/api/admin/password/confirm', {
      method: 'POST',
      body: JSON.stringify({ otp, newPassword }),
    }),

  getAdminColors: () => request('/api/admin/colors'),
  createColor: (formData) => request('/api/admin/colors', { method: 'POST', body: formData }),
  updateColor: (id, payload) =>
    request(`/api/admin/colors/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteColor: (id) => request(`/api/admin/colors/${id}`, { method: 'DELETE' }),

  getAdminFabrics: () => request('/api/admin/fabrics'),
  createFabric: (payload) =>
    request('/api/admin/fabrics', { method: 'POST', body: JSON.stringify(payload) }),
  updateFabric: (id, payload) =>
    request(`/api/admin/fabrics/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteFabric: (id) => request(`/api/admin/fabrics/${id}`, { method: 'DELETE' }),

  getAdminDesigns: () => request('/api/admin/designs'),
  createDesignCategory: (payload) =>
    request('/api/admin/design-categories', { method: 'POST', body: JSON.stringify(payload) }),
  uploadDesign: (formData) => request('/api/admin/designs', { method: 'POST', body: formData }),
  deleteDesign: (id) => request(`/api/admin/designs/${id}`, { method: 'DELETE' }),

  getAdminFields: () => request('/api/admin/fields'),
  createField: (payload) =>
    request('/api/admin/fields', { method: 'POST', body: JSON.stringify(payload) }),
  updateField: (id, payload) =>
    request(`/api/admin/fields/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteField: (id) => request(`/api/admin/fields/${id}`, { method: 'DELETE' }),

  updateSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  getAdminOrders: () => request('/api/admin/orders'),
  updateOrderStatus: (id, status) =>
    request(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};