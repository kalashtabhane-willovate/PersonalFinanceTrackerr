import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import { categoriesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/format';
import { CategoryIcon, ICON_CHOICES } from '../components/Icon';
import { Modal, PageLoader } from '../components/UI';

const SWATCHES = ['#8b5cf6', '#a855f7', '#6366f1', '#ec4899', '#10b981', '#06b6d4', '#f59e0b', '#f97316', '#f43f5e', '#3b82f6', '#14b8a6', '#eab308'];

export function CategoriesPage() {
  const { currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', type: 'expense', color: '#8b5cf6', icon: 'tag' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    categoriesApi.list().then((r) => setCats(r.data || [])).finally(() => setLoading(false));
  }, [refreshKey]);

  const openNew = (type = 'expense') => {
    setEditing(null);
    setForm({ name: '', type, color: type === 'income' ? '#10b981' : '#8b5cf6', icon: 'tag' });
    setOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({ name: cat.name, type: cat.type, color: cat.color, icon: cat.icon });
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await categoriesApi.update(editing.id, form);
        notify('Category updated');
      } else {
        await categoriesApi.create(form);
        notify('Category created');
      }
      setOpen(false);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await categoriesApi.remove(id);
      notify('Category deleted');
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Cannot delete category', 'error');
    }
  };

  if (loading) return <PageLoader />;
  const incomeCats = cats.filter((c) => c.type === 'income');
  const expenseCats = cats.filter((c) => c.type === 'expense');

  const renderSection = (title, type, items) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{title} <span className="badge badge-neutral" style={{ marginLeft: 6 }}>{items.length}</span></h2>
        <button className="btn btn-ghost btn-sm" onClick={() => openNew(type)}><Plus size={14} /> Add {type}</button>
      </div>
      <div className="grid grid-3" style={{ gap: 14 }}>
        {items.map((c) => (
          <div key={c.id} className="glass-panel glass-panel-hover" style={{ padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: `${c.color}22`, border: `1px solid ${c.color}55`, display: 'grid', placeItems: 'center', color: c.color, flexShrink: 0 }}>
                <CategoryIcon name={c.icon} size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {c.transactionCount} entries · <span className="mono">{formatCurrency(c.totalAmount, currency, hideBalances)}</span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="btn btn-ghost btn-icon" style={{ width: 30, height: 30 }} onClick={() => openEdit(c)}><Edit3 size={13} /></button>
              <button className="btn btn-danger btn-icon" style={{ width: 30, height: 30 }} onClick={() => handleDelete(c.id)}><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Taxonomy Studio</span>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organize income streams and expense buckets with custom color identities.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openNew('expense')}><Plus size={16} /> New Category</button>
      </div>

      {renderSection('Income Streams', 'income', incomeCats)}
      {renderSection('Expense Buckets', 'expense', expenseCats)}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Category' : 'Create Category'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          <div className="segmented" style={{ width: '100%' }}>
            <button type="button" style={{ flex: 1 }} className={form.type === 'expense' ? 'active' : ''} onClick={() => setForm({ ...form, type: 'expense' })}>Expense</button>
            <button type="button" style={{ flex: 1 }} className={form.type === 'income' ? 'active' : ''} onClick={() => setForm({ ...form, type: 'income' })}>Income</button>
          </div>
          <div className="field">
            <label>Category Name</label>
            <input className="input" required placeholder="e.g. Fitness, Consulting" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label>Color Accent</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, color: hex })}
                  style={{
                    width: 28, height: 28, borderRadius: 9, background: hex, cursor: 'pointer',
                    border: form.color === hex ? '2px solid white' : '2px solid transparent',
                    boxShadow: form.color === hex ? `0 0 12px ${hex}` : 'none',
                  }}
                />
              ))}
            </div>
          </div>
          <div className="field">
            <label>Icon</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ICON_CHOICES.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setForm({ ...form, icon: ic })}
                  style={{
                    width: 36, height: 36, borderRadius: 10, cursor: 'pointer',
                    background: form.icon === ic ? `${form.color}30` : 'rgba(255,255,255,0.04)',
                    border: form.icon === ic ? `1px solid ${form.color}` : '1px solid var(--border-subtle)',
                    color: form.icon === ic ? form.color : 'var(--text-secondary)',
                    display: 'grid', placeItems: 'center',
                  }}
                >
                  <CategoryIcon name={ic} size={16} />
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Category'}</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
