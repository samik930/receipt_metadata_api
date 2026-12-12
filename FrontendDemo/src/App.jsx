import { useEffect, useState } from 'react';
import { api } from './api';

const SEEDED_USERS = [
  { label: 'USER-101', email: 'user101@novamart.example', password: 'Password123!' },
  { label: 'USER-102', email: 'user102@novamart.example', password: 'Password123!' },
  { label: 'USER-103', email: 'user103@novamart.example', password: 'Password123!' },
];

const USER_101_RECEIPT_ID = '22222222-2222-4222-8222-222222222001';

export default function App() {
  const [health, setHealth] = useState({ checked: false, ok: false });
  const [authTab, setAuthTab] = useState('login');
  const [token, setToken] = useState(() => localStorage.getItem('demo_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('demo_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [authForm, setAuthForm] = useState({
    name: '',
    email: 'user101@novamart.example',
    password: 'Password123!',
  });

  const [receipts, setReceipts] = useState([]);
  const [receiptForm, setReceiptForm] = useState({
    receipt_reference: 'REC-2001',
    merchant: 'NovaMart',
    amount: '1499.50',
    currency: 'INR',
    purchase_date: '2026-12-12',
  });

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ merchant: '', amount: '' });
  const [probeId, setProbeId] = useState(USER_101_RECEIPT_ID);
  const [lastResponse, setLastResponse] = useState(null);
  const [loading, setLoading] = useState(false);

  const checkHealth = async () => {
    try {
      const res = await api.health();
      setHealth({ checked: true, ok: res.ok });
    } catch {
      setHealth({ checked: true, ok: false });
    }
  };

  const loadReceipts = async (activeToken = token) => {
    if (!activeToken) return;
    setLoading(true);
    try {
      const res = await api.getReceipts(activeToken);
      setLastResponse(res);
      if (res.ok && Array.isArray(res.data?.data)) {
        setReceipts(res.data.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  useEffect(() => {
    if (token) {
      loadReceipts(token);
    } else {
      setReceipts([]);
    }
  }, [token]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (authTab === 'register') {
        const res = await api.register({
          name: authForm.name,
          email: authForm.email,
          password: authForm.password,
        });
        setLastResponse(res);
        if (res.ok) {
          setAuthTab('login');
        }
      } else {
        const res = await api.login({
          email: authForm.email,
          password: authForm.password,
        });
        setLastResponse(res);
        if (res.ok && res.data?.data?.token) {
          const nextToken = res.data.data.token;
          const nextUser = res.data.data.user;
          setToken(nextToken);
          setUser(nextUser);
          localStorage.setItem('demo_token', nextToken);
          localStorage.setItem('demo_user', JSON.stringify(nextUser));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setReceipts([]);
    localStorage.removeItem('demo_token');
    localStorage.removeItem('demo_user');
    setLastResponse(null);
  };

  const handleCreateReceipt = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.createReceipt(token, {
        receipt_reference: receiptForm.receipt_reference,
        merchant: receiptForm.merchant,
        amount: Number(receiptForm.amount),
        currency: receiptForm.currency,
        purchase_date: receiptForm.purchase_date,
      });
      setLastResponse(res);
      if (res.ok) {
        await loadReceipts();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEdit = async (receiptId) => {
    setLoading(true);
    try {
      const payload = {};
      if (editForm.merchant.trim()) payload.merchant = editForm.merchant.trim();
      if (editForm.amount !== '') payload.amount = Number(editForm.amount);

      const res = await api.updateReceipt(token, receiptId, payload);
      setLastResponse(res);
      if (res.ok) {
        setEditingId(null);
        await loadReceipts();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (receiptId) => {
    setLoading(true);
    try {
      const res = await api.deleteReceipt(token, receiptId);
      setLastResponse(res);
      if (res.ok) {
        await loadReceipts();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProbe = async (action) => {
    setLoading(true);
    try {
      let res;
      if (action === 'get') {
        res = await api.getReceiptById(token, probeId.trim());
      } else if (action === 'patch') {
        res = await api.updateReceipt(token, probeId.trim(), { merchant: 'TamperedMerchant' });
      } else if (action === 'delete') {
        res = await api.deleteReceipt(token, probeId.trim());
      } else if (action === 'spoof') {
        res = await api.createReceipt(token, {
          receipt_reference: `REC-SPOOF-${Date.now().toString().slice(-4)}`,
          merchant: 'NovaMart',
          amount: 100,
          currency: 'INR',
          purchase_date: '2026-12-12',
          user_id: '11111111-1111-4111-8111-111111111101',
        });
      }
      setLastResponse(res);
    } finally {
      setLoading(false);
    }
  };

  const statusBadgeClass = (status) => {
    if (!status) return 'badge';
    if (status >= 200 && status < 300) return 'badge ok';
    if (status === 403 || status === 401 || status === 409) return 'badge warn';
    return 'badge err';
  };

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>Receipt Metadata API — Demo Console</h1>
          <p className="subtitle">
            Synthetic NovaMart demo UI for JWT authentication, receipt CRUD, and strict ownership checks
          </p>
        </div>

        <div className="status-bar">
          <span className={`badge ${health.ok ? 'ok' : 'err'}`}>
            API: {health.checked ? (health.ok ? 'Online (port 5000)' : 'Offline') : 'Checking...'}
          </span>
          {user ? (
            <>
              <span className="badge ok">
                Signed in: {user.name} ({user.email})
              </span>
              <button type="button" className="small" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <span className="badge">Not signed in</span>
          )}
        </div>
      </header>

      <div className="grid">
        <section className="card">
          {!token ? (
            <>
              <h2>Authentication</h2>
              <div className="tabs">
                <button
                  type="button"
                  className={authTab === 'login' ? 'tab-active' : ''}
                  onClick={() => setAuthTab('login')}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={authTab === 'register' ? 'tab-active' : ''}
                  onClick={() => setAuthTab('register')}
                >
                  Register
                </button>
              </div>

              <form className="form-grid" onSubmit={handleAuthSubmit}>
                {authTab === 'register' && (
                  <label>
                    Name
                    <input
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      placeholder="USER-104"
                      required
                    />
                  </label>
                )}
                <label>
                  Email
                  <input
                    type="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    placeholder="user101@novamart.example"
                    required
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    required
                  />
                </label>
                <button type="submit" className="primary" disabled={loading}>
                  {authTab === 'login' ? 'Login & Get JWT' : 'Register User'}
                </button>
              </form>

              <div className="quick-users">
                <span className="muted" style={{ width: '100%' }}>
                  Quick-fill seeded synthetic users (Password123!):
                </span>
                {SEEDED_USERS.map((u) => (
                  <button
                    key={u.label}
                    type="button"
                    className="small"
                    onClick={() => {
                      setAuthTab('login');
                      setAuthForm({ ...authForm, email: u.email, password: u.password });
                    }}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2>Create Receipt</h2>
              <form className="form-grid" onSubmit={handleCreateReceipt}>
                <div className="form-row">
                  <label>
                    Receipt Reference
                    <input
                      value={receiptForm.receipt_reference}
                      onChange={(e) =>
                        setReceiptForm({ ...receiptForm, receipt_reference: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    Merchant
                    <input
                      value={receiptForm.merchant}
                      onChange={(e) =>
                        setReceiptForm({ ...receiptForm, merchant: e.target.value })
                      }
                      required
                    />
                  </label>
                </div>

                <div className="form-row">
                  <label>
                    Amount
                    <input
                      type="number"
                      step="0.01"
                      value={receiptForm.amount}
                      onChange={(e) =>
                        setReceiptForm({ ...receiptForm, amount: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    Currency (ISO 3-letter)
                    <select
                      value={receiptForm.currency}
                      onChange={(e) =>
                        setReceiptForm({ ...receiptForm, currency: e.target.value })
                      }
                    >
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </label>
                </div>

                <label>
                  Purchase Date
                  <input
                    type="date"
                    value={receiptForm.purchase_date}
                    onChange={(e) =>
                      setReceiptForm({ ...receiptForm, purchase_date: e.target.value })
                    }
                    required
                  />
                </label>

                <button type="submit" className="primary" disabled={loading}>
                  Create Receipt (POST /api/receipts)
                </button>
              </form>

              <div className="quick-users">
                <h3 style={{ width: '100%' }}>Ownership & Security Probe</h3>
                <p className="muted" style={{ margin: '0 0 8px', width: '100%' }}>
                  Log in as <strong>USER-102</strong> and probe USER-101&apos;s seeded receipt ID (
                  <code>{USER_101_RECEIPT_ID}</code>) to verify <code>403 ACCESS_DENIED</code>.
                </p>
                <input
                  value={probeId}
                  onChange={(e) => setProbeId(e.target.value)}
                  placeholder="Target Receipt UUID"
                />
                <div className="actions" style={{ marginTop: 8 }}>
                  <button type="button" className="small" onClick={() => handleProbe('get')}>
                    GET /:id
                  </button>
                  <button type="button" className="small" onClick={() => handleProbe('patch')}>
                    PATCH /:id
                  </button>
                  <button type="button" className="small danger" onClick={() => handleProbe('delete')}>
                    DELETE /:id
                  </button>
                  <button type="button" className="small" onClick={() => handleProbe('spoof')}>
                    Test Spoofed user_id (400)
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="card">
          <div className="receipt-top" style={{ marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>My Receipts ({receipts.length})</h2>
            {token && (
              <button type="button" className="small" onClick={() => loadReceipts()} disabled={loading}>
                Refresh
              </button>
            )}
          </div>

          {!token ? (
            <p className="muted">Sign in to view and manage your owned receipts.</p>
          ) : receipts.length === 0 ? (
            <p className="muted">No receipts found for your account yet.</p>
          ) : (
            <div className="receipt-list">
              {receipts.map((r) => (
                <div key={r.id} className="receipt-item">
                  <div className="receipt-top">
                    <span className="receipt-ref">{r.receipt_reference}</span>
                    <strong>
                      {r.amount} {r.currency}
                    </strong>
                  </div>
                  <div className="receipt-meta">
                    Merchant: <strong>{r.merchant}</strong> · Date:{' '}
                    {String(r.purchase_date).slice(0, 10)}
                  </div>
                  <div className="receipt-id">ID: {r.id}</div>

                  {editingId === r.id ? (
                    <div className="form-grid" style={{ marginTop: 10 }}>
                      <div className="form-row">
                        <input
                          value={editForm.merchant}
                          onChange={(e) => setEditForm({ ...editForm, merchant: e.target.value })}
                          placeholder="Merchant"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={editForm.amount}
                          onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                          placeholder="Amount"
                        />
                      </div>
                      <div className="actions">
                        <button
                          type="button"
                          className="small primary"
                          onClick={() => handleSaveEdit(r.id)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="small"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="actions" style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="small"
                        onClick={async () => setLastResponse(await api.getReceiptById(token, r.id))}
                      >
                        Inspect GET
                      </button>
                      <button
                        type="button"
                        className="small"
                        onClick={() => {
                          setEditingId(r.id);
                          setEditForm({ merchant: r.merchant, amount: r.amount });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="small"
                        onClick={() => setProbeId(r.id)}
                      >
                        Copy to Probe
                      </button>
                      <button
                        type="button"
                        className="small danger"
                        onClick={() => handleDelete(r.id)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card inspector">
        <div className="receipt-top">
          <h2 style={{ margin: 0 }}>API Response Inspector</h2>
          {lastResponse && (
            <div className="actions">
              <span className="badge">
                {lastResponse.method} {lastResponse.path}
              </span>
              <span className={statusBadgeClass(lastResponse.status)}>
                HTTP {lastResponse.status}
              </span>
            </div>
          )}
        </div>
        <pre>
          {lastResponse
            ? JSON.stringify(lastResponse.data, null, 2)
            : '// Interact with the UI above to inspect live API responses'}
        </pre>
      </section>
    </div>
  );
}

