const request = async (path, { method = 'GET', token = null, body = null } = {}) => {
  const headers = {};
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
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
  createReceipt: (token, payload) =>
    request('/api/receipts', { method: 'POST', token, body: payload }),
  getReceipts: (token) => request('/api/receipts', { method: 'GET', token }),
  getReceiptById: (token, receiptId) =>
    request(`/api/receipts/${receiptId}`, { method: 'GET', token }),
  updateReceipt: (token, receiptId, payload) =>
    request(`/api/receipts/${receiptId}`, { method: 'PATCH', token, body: payload }),
  deleteReceipt: (token, receiptId) =>
    request(`/api/receipts/${receiptId}`, { method: 'DELETE', token }),
};

