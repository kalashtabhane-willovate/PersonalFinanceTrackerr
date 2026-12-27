import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Copy, Edit3, Trash2, PieChart } from 'lucide-react';
import { budgetsApi, categoriesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatMonthYear } from '../utils/format';
import { Modal, ProgressBar, RadialRing, EmptyState, PageLoader } from '../components/UI';

export function BudgetsPage() {
  const { period, currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [data, setData] = useState({ items: [], summary: {} });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ categoryId: '', monthlyLimit: '', alertThreshold: 80 });

  useEffect(() => {
    setLoading(true);
    Promise.all([
      budgetsApi.list(period.month, period.year),
      categoriesApi.list('expense'),
    ])
      .then(([b, c]) => {
        setData(b.data);
        setCategories(c.data || []);
      })
      .finally(() => setLoading(false));
  }, [period.month, period.year, refreshKey]);

  const openNew = () => {
    setEditing(null);
    setForm({ categoryId: categories[0] ? String(categories[0].id) : '', monthlyLimit: '', alertThreshold: 80 });
    setOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({ categoryId: String(b.categoryId), monthlyLimit: String(b.monthlyLimit), alertThreshold: b.alertThreshold });
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        categoryId: Number(form.categoryId),
        monthlyLimit: Number(form.monthlyLimit),
        month: period.month,
        year: period.year,
        alertThreshold: Number(form.alertThreshold),
      };
      if (editing) {
        await budgetsApi.update(editing.id, payload);
        notify('Budget updated');
      } else {
        await budgetsApi.create(payload);
        notify('Budget created');
      }
      setOpen(false);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not save budget', 'error');
    }
  };

  const handleCopyPrev = async () => {
    try {
      const res = await budgetsApi.copyPrevious(period.month, period.year);
      notify(res.data.message);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'No previous budgets found', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await budgetsApi.remove(id);
      notify('Budget deleted');
      triggerRefresh();
    } catch {
      notify('Failed to delete budget', 'error');
    }
  };

  if (loading) return <PageLoader />;
  const s = data.summary || {};

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Spending Guardrails · {formatMonthYear(period.month, period.year)}</span>
          <h1 className="page-title">Monthly Budgets</h1>
          <p className="page-subtitle">Stay ahead of category limits with real-time threshold alerts.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={handleCopyPrev}><Copy size={15} /> Copy Last Month</button>
          <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> New Budget</button>
        </div>
      </div>

      {/* Hero Summary */}
      <div className="hero-banner" style={{ padding: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <RadialRing
              percent={s.percentUsed || 0}
              size={112}
              stroke={10}
              color={(s.percentUsed || 0) >= 100 ? '#f43f5e' : (s.percentUsed || 0) >= 80 ? '#f59e0b' : '#10b981'}
              label={`${Math.round(s.percentUsed || 0)}%`}
              sublabel="Allocated"
            />
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Remaining Budget Runway</div>
              <div className="big-figure gradient-text" style={{ fontSize: 38, marginTop: 4 }}>{formatCurrency(s.totalRemaining, currency, hideBalances)}</div>
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                <span className="mono">{formatCurrency(s.totalSpent, currency, hideBalances)}</span> spent of <span className="mono">{formatCurrency(s.totalLimit, currency, hideBalances)}</span> total limit
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="glass-panel" style={{ padding: '14px 18px', textAlign: 'center' }}>
              <div className="mono text-amber" style={{ fontSize: 22, fontWeight: 700 }}>{s.warningCount || 0}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Near Limit</div>
            </div>
            <div className="glass-panel" style={{ padding: '14px 18px', textAlign: 'center' }}>
              <div className="mono text-rose" style={{ fontSize: 22, fontWeight: 700 }}>{s.exceededCount || 0}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Exceeded</div>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Cards */}
      {data.items.length === 0 ? (
        <div className="glass-panel">
          <EmptyState
            icon={<PieChart size={22} />}
            title="No budgets for this month"
            description="Set monthly spending limits for your key categories or copy last month's plan."
            action={<button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> Create First Budget</button>}
          />
        </div>
      ) : (
        <div className="grid grid-2" style={{ gap: 16 }}>
          {data.items.map((b) => (
            <div key={b.id} className="glass-panel glass-panel-hover" style={{ padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 4, background: b.categoryColor, boxShadow: `0 0 10px ${b.categoryColor}` }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{b.categoryName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Alert at {b.alertThreshold}% usage</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={`badge ${b.status === 'exceeded' ? 'badge-rose' : b.status === 'warning' ? 'badge-amber' : 'badge-emerald'}`}>
                    {b.percentUsed}%
                  </span>
                  <button className="btn btn-ghost btn-icon" style={{ width: 30, height: 30 }} onClick={() => openEdit(b)}><Edit3 size={13} /></button>
                  <button className="btn btn-danger btn-icon" style={{ width: 30, height: 30 }} onClick={() => handleDelete(b.id)}><Trash2 size={13} /></button>
                </div>
              </div>
              <ProgressBar
                percent={b.percentUsed}
                color={b.status === 'exceeded' ? '#f43f5e' : b.status === 'warning' ? '#f59e0b' : b.categoryColor}
                height={10}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 12 }}>
                <span className="text-secondary">Spent: <strong className="mono" style={{ color: 'var(--text-primary)' }}>{formatCurrency(b.spent, currency, hideBalances)}</strong></span>
                <span className={b.overage > 0 ? 'text-rose' : 'text-emerald'}>
                  {b.overage > 0
                    ? `Over by ${formatCurrency(b.overage, currency, hideBalances)}`
                    : `${formatCurrency(b.remaining, currency, hideBalances)} left`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Budget Limit' : 'New Monthly Budget'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          <div className="field">
            <label>Category</label>
            <select className="select" disabled={Boolean(editing)} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Monthly Limit</label>
              <input className="input mono" type="number" step="0.01" min="1" required value={form.monthlyLimit} onChange={(e) => setForm({ ...form, monthlyLimit: e.target.value })} />
            </div>
            <div className="field">
              <label>Alert Threshold (%)</label>
              <input className="input mono" type="number" min="10" max="100" required value={form.alertThreshold} onChange={(e) => setForm({ ...form, alertThreshold: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Budget</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
