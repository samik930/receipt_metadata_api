const request = async (path, { method = 'GET', body = null } = {}) => {
  const headers = {};
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'include',
    ...(body !== null ? { body: JSON.stringify(body) } : {}),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = { success: false, message: 'Non-JSON response' };
  }

  return {
    status: res.status,
    ok: res.ok,
    data,
    method,
    path,
  };
};

export const api = {
  health: () => request('/health'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  createReceipt: (payload) =>
    request('/api/receipts', { method: 'POST', body: payload }),
  getReceipts: () => request('/api/receipts'),
  getReceiptById: (receiptId) => request(`/api/receipts/${receiptId}`),
  updateReceipt: (receiptId, payload) =>
    request(`/api/receipts/${receiptId}`, { method: 'PATCH', body: payload }),
  deleteReceipt: (receiptId) =>
    request(`/api/receipts/${receiptId}`, { method: 'DELETE' }),
};
