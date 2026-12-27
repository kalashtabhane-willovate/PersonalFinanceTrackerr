import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, CheckCircle2, Edit3, Trash2, Repeat } from 'lucide-react';
import { recurringApi, categoriesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrencyExact, formatDate, todayIso } from '../utils/format';
import { Modal, EmptyState, PageLoader } from '../components/UI';

export function RecurringPage() {
  const { currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [data, setData] = useState({ items: [], summary: {} });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '', amount: '', type: 'expense', frequency: 'monthly', nextDueDate: todayIso(),
    categoryId: '', autoPay: true, status: 'active', paymentMethod: 'Card', notes: '',
  });

  useEffect(() => {
    setLoading(true);
    Promise.all([recurringApi.list(), categoriesApi.list()])
      .then(([r, c]) => { setData(r.data); setCategories(c.data || []); })
      .finally(() => setLoading(false));
  }, [refreshKey]);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', amount: '', type: 'expense', frequency: 'monthly', nextDueDate: todayIso(), categoryId: '', autoPay: true, status: 'active', paymentMethod: 'Card', notes: '' });
    setOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      name: r.name, amount: String(r.amount), type: r.type, frequency: r.frequency,
      nextDueDate: String(r.nextDueDate).split('T')[0], categoryId: r.categoryId ? String(r.categoryId) : '',
      autoPay: Boolean(r.autoPay), status: r.status, paymentMethod: r.paymentMethod, notes: r.notes || '',
    });
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, amount: Number(form.amount), categoryId: form.categoryId ? Number(form.categoryId) : null };
      if (editing) {
        await recurringApi.update(editing.id, payload);
        notify('Recurring schedule updated');
      } else {
        await recurringApi.create(payload);
        notify('Recurring payment added');
      }
      setOpen(false);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save', 'error');
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      const res = await recurringApi.markPaid(id);
      notify(res.data.message);
      triggerRefresh();
    } catch {
      notify('Could not mark as paid', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this recurring payment?')) return;
    try {
      await recurringApi.remove(id);
      notify('Recurring payment removed');
      triggerRefresh();
    } catch {
      notify('Delete failed', 'error');
    }
  };

  if (loading) return <PageLoader />;
  const s = data.summary || {};

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Automated Cashflow</span>
          <h1 className="page-title">Bills & Recurring</h1>
          <p className="page-subtitle">Track subscriptions, rent, utilities, and recurring paychecks in one timeline.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Add Recurring</button>
      </div>

      <div className="grid grid-3" style={{ gap: 18 }}>
        <div className="hero-banner" style={{ padding: 24 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Monthly Bill Load</div>
          <div className="mono gradient-text" style={{ fontSize: 32, fontWeight: 800, marginTop: 6 }}>{formatCurrencyExact(s.monthlyExpenseLoad, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Annualized Burn</div>
          <div className="mono text-rose" style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{formatCurrencyExact(s.annualExpenseLoad, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Recurring Income</div>
          <div className="mono text-emerald" style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{formatCurrencyExact(s.monthlyRecurringIncome, currency, hideBalances)}</div>
        </div>
      </div>

      <div className="glass-panel">
        {data.items.length === 0 ? (
          <EmptyState
            icon={<Repeat size={22} />}
            title="No recurring payments scheduled"
            description="Track rent, subscriptions, loan installments, and salary deposits automatically."
            action={<button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> Add First Bill</button>}
          />
        ) : (
          <div className="table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Frequency</th>
                  <th>Next Due</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.categoryName} · {r.autoPay ? 'AutoPay' : 'Manual'}</div>
                    </td>
                    <td><span className="badge badge-violet" style={{ textTransform: 'capitalize' }}>{r.frequency}</span></td>
                    <td className="text-secondary">{formatDate(r.nextDueDate)}</td>
                    <td><span className={`badge ${r.status === 'active' ? 'badge-emerald' : 'badge-neutral'}`}>{r.status}</span></td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }} className={`mono ${r.type === 'income' ? 'text-emerald' : ''}`}>
                      {r.type === 'income' ? '+' : '-'}{formatCurrencyExact(r.amount, currency, hideBalances)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button className="btn btn-emerald btn-sm" onClick={() => handleMarkPaid(r.id)} title="Record transaction & advance due date">
                          <CheckCircle2 size={13} /> Mark Paid
                        </button>
                        <button className="btn btn-ghost btn-icon" style={{ width: 32, height: 32 }} onClick={() => openEdit(r)}><Edit3 size={14} /></button>
                        <button className="btn btn-danger btn-icon" style={{ width: 32, height: 32 }} onClick={() => handleDelete(r.id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Recurring Payment' : 'New Recurring Payment'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="segmented" style={{ width: '100%' }}>
            <button type="button" style={{ flex: 1 }} className={form.type === 'expense' ? 'active' : ''} onClick={() => setForm({ ...form, type: 'expense' })}>Bill / Expense</button>
            <button type="button" style={{ flex: 1 }} className={form.type === 'income' ? 'active' : ''} onClick={() => setForm({ ...form, type: 'income' })}>Recurring Income</button>
          </div>
          <div className="field">
            <label>Name</label>
            <input className="input" required placeholder="e.g. Apartment Rent, Spotify" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Amount</label>
              <input className="input mono" type="number" step="0.01" min="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="field">
              <label>Frequency</label>
              <select className="select" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Next Due Date</label>
              <input className="input" type="date" required value={form.nextDueDate} onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })} />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">General</option>
                {categories.filter((c) => c.type === form.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Payment Method</label>
              <select className="select" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                <option>Card</option><option>Bank Transfer</option><option>UPI</option><option>Wallet</option><option>Cash</option>
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option><option value="paused">Paused</option>
              </select>
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={form.autoPay} onChange={(e) => setForm({ ...form, autoPay: e.target.checked })} />
            AutoPay enabled
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Schedule</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
