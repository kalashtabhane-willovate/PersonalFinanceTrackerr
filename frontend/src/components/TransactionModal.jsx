import React, { useState, useEffect } from 'react';
import { Modal } from './UI';
import { categoriesApi, transactionsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { todayIso } from '../utils/format';

export function TransactionModal({ open, onClose, editing, onSaved }) {
  const { notify, triggerRefresh } = useAuth();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    type: 'expense',
    categoryId: '',
    title: '',
    merchant: '',
    amount: '',
    date: todayIso(),
    paymentMethod: 'Card',
    status: 'completed',
    isRecurring: false,
    tags: '',
    notes: '',
  });

  useEffect(() => {
    if (!open) return;
    categoriesApi.list().then((res) => setCategories(res.data || [])).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (editing) {
      setForm({
        type: editing.type || 'expense',
        categoryId: String(editing.categoryId || ''),
        title: editing.title || '',
        merchant: editing.merchant || '',
        amount: String(editing.amount ?? ''),
        date: String(editing.date || todayIso()).split('T')[0],
        paymentMethod: editing.paymentMethod || 'Card',
        status: editing.status || 'completed',
        isRecurring: Boolean(editing.isRecurring),
        tags: editing.tags || '',
        notes: editing.notes || '',
      });
    } else {
      setForm({
        type: 'expense',
        categoryId: '',
        title: '',
        merchant: '',
        amount: '',
        date: todayIso(),
        paymentMethod: 'Card',
        status: 'completed',
        isRecurring: false,
        tags: '',
        notes: '',
      });
    }
    setError('');
  }, [editing, open]);

  const filteredCats = categories.filter((c) => c.type === form.type);

  useEffect(() => {
    if (!form.categoryId && filteredCats.length > 0) {
      setForm((f) => ({ ...f, categoryId: String(filteredCats[0].id) }));
    }
  }, [form.type, categories.length]); // eslint-disable-line

  const handleTypeChange = (type) => {
    const first = categories.find((c) => c.type === type);
    setForm((f) => ({ ...f, type, categoryId: first ? String(first.id) : '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.categoryId) {
      setError('Please select a category.');
      return;
    }
    if (!form.title.trim() || Number(form.amount) <= 0) {
      setError('Enter a valid title and amount greater than 0.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        categoryId: Number(form.categoryId),
        amount: Number(form.amount),
      };
      if (editing?.id) {
        await transactionsApi.update(editing.id, payload);
        notify('Transaction updated');
      } else {
        await transactionsApi.create(payload);
        notify('Transaction recorded');
      }
      triggerRefresh();
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Transaction' : 'New Transaction'}
      subtitle="Log income or expenses directly into your personal ledger."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="segmented" style={{ width: '100%' }}>
          <button type="button" style={{ flex: 1 }} className={form.type === 'expense' ? 'active' : ''} onClick={() => handleTypeChange('expense')}>
            Expense
          </button>
          <button type="button" style={{ flex: 1 }} className={form.type === 'income' ? 'active' : ''} onClick={() => handleTypeChange('income')}>
            Income
          </button>
        </div>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <div className="field">
            <label>Amount</label>
            <input className="input mono" type="number" step="0.01" min="0.01" placeholder="0.00" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div className="field">
            <label>Date</label>
            <input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
        </div>

        <div className="field">
          <label>Title</label>
          <input className="input" placeholder="e.g. Whole Foods Groceries" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <div className="field">
            <label>Category</label>
            <select className="select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
              {filteredCats.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Payment Method</label>
            <select className="select" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
              <option>Card</option>
              <option>Bank Transfer</option>
              <option>UPI</option>
              <option>Wallet</option>
              <option>Cash</option>
            </select>
          </div>
        </div>

        <div className="grid grid-2" style={{ gap: 12 }}>
          <div className="field">
            <label>Merchant / Source</label>
            <input className="input" placeholder="e.g. Amazon, Acme Corp" value={form.merchant} onChange={(e) => setForm({ ...form, merchant: e.target.value })} />
          </div>
          <div className="field">
            <label>Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label>Notes (optional)</label>
          <textarea className="textarea" placeholder="Add context or receipt reference..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ minHeight: 60 }} />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={form.isRecurring} onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })} />
          Mark as recurring transaction
        </label>

        {error && <div className="badge badge-rose" style={{ padding: '8px 12px', borderRadius: 10 }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
