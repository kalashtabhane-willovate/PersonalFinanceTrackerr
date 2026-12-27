import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit3, Trash2, Target, ArrowUpCircle } from 'lucide-react';
import { savingsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { Modal, RadialRing, EmptyState, PageLoader } from '../components/UI';

const COLORS = ['#10b981', '#a855f7', '#6366f1', '#ec4899', '#06b6d4', '#f59e0b'];

export function SavingsGoalsPage() {
  const { currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [data, setData] = useState({ items: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [contribGoal, setContribGoal] = useState(null);
  const [contribAmount, setContribAmount] = useState('');
  const [recordTx, setRecordTx] = useState(true);

  const [form, setForm] = useState({
    name: '', targetAmount: '', currentAmount: '0', targetDate: '',
    category: 'Safety', color: '#10b981', monthlyContribution: '', notes: '',
  });

  useEffect(() => {
    setLoading(true);
    savingsApi.list().then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [refreshKey]);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', targetAmount: '', currentAmount: '0', targetDate: '', category: 'General', color: '#a855f7', monthlyContribution: '', notes: '' });
    setOpen(true);
  };

  const openEdit = (g) => {
    setEditing(g);
    setForm({
      name: g.name,
      targetAmount: String(g.targetAmount),
      currentAmount: String(g.currentAmount),
      targetDate: g.targetDate ? String(g.targetDate).split('T')[0] : '',
      category: g.category || 'General',
      color: g.color || '#a855f7',
      monthlyContribution: String(g.monthlyContribution || ''),
      notes: g.notes || '',
    });
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount || 0),
        monthlyContribution: Number(form.monthlyContribution || 0),
        targetDate: form.targetDate || null,
      };
      if (editing) {
        await savingsApi.update(editing.id, payload);
        notify('Savings goal updated');
      } else {
        await savingsApi.create(payload);
        notify('Savings goal created');
      }
      setOpen(false);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save goal', 'error');
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribGoal || Number(contribAmount) <= 0) return;
    try {
      await savingsApi.contribute(contribGoal.id, { amount: Number(contribAmount), recordTransaction: recordTx });
      notify(`Added ${formatCurrency(contribAmount, currency)} to ${contribGoal.name}`);
      setContribGoal(null);
      setContribAmount('');
      triggerRefresh();
    } catch {
      notify('Contribution failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this savings goal?')) return;
    try {
      await savingsApi.remove(id);
      notify('Savings goal deleted');
      triggerRefresh();
    } catch {
      notify('Failed to delete goal', 'error');
    }
  };

  if (loading) return <PageLoader />;
  const s = data.summary || {};

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Future Vaults</span>
          <h1 className="page-title">Savings Goals</h1>
          <p className="page-subtitle">Visualize milestones and accelerate contributions toward what matters.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> New Goal</button>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-3" style={{ gap: 18 }}>
        <div className="hero-banner" style={{ padding: 24 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Total Saved</div>
          <div className="mono gradient-text" style={{ fontSize: 32, fontWeight: 800, marginTop: 6 }}>{formatCurrency(s.totalSaved, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Combined Target</div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 700, marginTop: 6 }}>{formatCurrency(s.totalTarget, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Planned Monthly Boost</div>
          <div className="mono text-emerald" style={{ fontSize: 30, fontWeight: 700, marginTop: 6 }}>{formatCurrency(s.totalMonthlyPlan, currency, hideBalances)}</div>
        </div>
      </div>

      {data.items.length === 0 ? (
        <div className="glass-panel">
          <EmptyState
            icon={<Target size={22} />}
            title="No savings goals yet"
            description="Create dedicated vaults for an emergency fund, travel, or major life purchases."
            action={<button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> Create Goal</button>}
          />
        </div>
      ) : (
        <div className="grid grid-2" style={{ gap: 20 }}>
          {data.items.map((g) => (
            <div key={g.id} className="glass-panel glass-panel-hover" style={{ padding: 24, display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
              <RadialRing percent={g.percentComplete} size={114} stroke={10} color={g.color} label={`${Math.round(g.percentComplete)}%`} sublabel={g.isCompleted ? 'Done' : 'Funded'} />
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <span className="badge badge-neutral" style={{ marginBottom: 6 }}>{g.category}</span>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{g.name}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn btn-ghost btn-icon" style={{ width: 30, height: 30 }} onClick={() => openEdit(g)}><Edit3 size={13} /></button>
                    <button className="btn btn-danger btn-icon" style={{ width: 30, height: 30 }} onClick={() => handleDelete(g.id)}><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="mono" style={{ fontSize: 15, marginTop: 10 }}>
                  <strong style={{ color: g.color }}>{formatCurrency(g.currentAmount, currency, hideBalances)}</strong>
                  <span className="text-muted"> / {formatCurrency(g.targetAmount, currency, hideBalances)}</span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                  {g.isCompleted
                    ? 'Goal achieved!'
                    : g.estimatedMonthsToGoal
                      ? `~${g.estimatedMonthsToGoal} months left at ${formatCurrency(g.monthlyContribution, currency)}/mo`
                      : g.targetDate ? `Target date: ${formatDate(g.targetDate)}` : `${formatCurrency(g.remaining, currency, hideBalances)} remaining`}
                </div>
                <div style={{ marginTop: 14 }}>
                  <button className="btn btn-emerald btn-sm" onClick={() => { setContribGoal(g); setContribAmount(''); }}>
                    <ArrowUpCircle size={14} /> Contribute Funds
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Savings Goal' : 'Create Savings Goal'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Goal Name</label>
            <input className="input" required placeholder="e.g. Emergency Reserve" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Target Amount</label>
              <input className="input mono" type="number" step="0.01" min="1" required value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} />
            </div>
            <div className="field">
              <label>Current Saved</label>
              <input className="input mono" type="number" step="0.01" min="0" value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Monthly Contribution</label>
              <input className="input mono" type="number" step="0.01" min="0" value={form.monthlyContribution} onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })} />
            </div>
            <div className="field">
              <label>Target Date</label>
              <input className="input" type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Category</label>
            <input className="input" placeholder="Safety, Travel, Property..." value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="field">
            <label>Accent Color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {COLORS.map((hex) => (
                <button key={hex} type="button" onClick={() => setForm({ ...form, color: hex })} style={{ width: 28, height: 28, borderRadius: 9, background: hex, border: form.color === hex ? '2px solid white' : '2px solid transparent', cursor: 'pointer' }} />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Goal</button>
          </div>
        </form>
      </Modal>

      {/* Contribute Modal */}
      <Modal open={Boolean(contribGoal)} onClose={() => setContribGoal(null)} title={`Contribute to ${contribGoal?.name || ''}`}>
        <form onSubmit={handleContribute} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Contribution Amount</label>
            <input className="input mono" type="number" step="0.01" min="0.01" required autoFocus value={contribAmount} onChange={(e) => setContribAmount(e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={recordTx} onChange={(e) => setRecordTx(e.target.checked)} />
            Also record as a transaction in your ledger
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setContribGoal(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add Funds</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
