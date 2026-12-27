import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit3, Trash2, CreditCard, Flame } from 'lucide-react';
import { debtsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/format';
import { Modal, ProgressBar, EmptyState, PageLoader } from '../components/UI';

export function DebtsPage() {
  const { currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [data, setData] = useState({ items: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [strategy, setStrategy] = useState('avalanche'); // avalanche | snowball
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [payDebt, setPayDebt] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [recordTx, setRecordTx] = useState(true);

  const [form, setForm] = useState({
    name: '', lender: '', originalBalance: '', currentBalance: '',
    interestRate: '', minimumPayment: '', dueDay: 15, debtType: 'Credit Card', notes: '',
  });

  useEffect(() => {
    setLoading(true);
    debtsApi.list().then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [refreshKey]);

  const sortedItems = useMemo(() => {
    const arr = [...(data.items || [])];
    return arr.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      return strategy === 'avalanche' ? b.interestRate - a.interestRate : a.currentBalance - b.currentBalance;
    });
  }, [data.items, strategy]);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', lender: '', originalBalance: '', currentBalance: '', interestRate: '', minimumPayment: '', dueDay: 15, debtType: 'Credit Card', notes: '' });
    setOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      name: d.name, lender: d.lender || '', originalBalance: String(d.originalBalance),
      currentBalance: String(d.currentBalance), interestRate: String(d.interestRate),
      minimumPayment: String(d.minimumPayment), dueDay: d.dueDay, debtType: d.debtType, notes: d.notes || '',
    });
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        originalBalance: Number(form.originalBalance),
        currentBalance: Number(form.currentBalance),
        interestRate: Number(form.interestRate || 0),
        minimumPayment: Number(form.minimumPayment || 0),
        dueDay: Number(form.dueDay || 15),
      };
      if (editing) {
        await debtsApi.update(editing.id, payload);
        notify('Debt updated');
      } else {
        await debtsApi.create(payload);
        notify('Debt added');
      }
      setOpen(false);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not save debt', 'error');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (!payDebt || Number(payAmount) <= 0) return;
    try {
      await debtsApi.payment(payDebt.id, { amount: Number(payAmount), recordTransaction: recordTx });
      notify('Payment applied to balance');
      setPayDebt(null);
      setPayAmount('');
      triggerRefresh();
    } catch {
      notify('Payment failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this debt entry?')) return;
    try {
      await debtsApi.remove(id);
      notify('Debt deleted');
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
          <span className="eyebrow"><Flame size={13} /> Payoff Strategy</span>
          <h1 className="page-title">Debt Tracker</h1>
          <p className="page-subtitle">Compare Avalanche vs Snowball priority order and crush balances faster.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="segmented">
            <button className={strategy === 'avalanche' ? 'active' : ''} onClick={() => setStrategy('avalanche')}>Avalanche (APR)</button>
            <button className={strategy === 'snowball' ? 'active' : ''} onClick={() => setStrategy('snowball')}>Snowball (Balance)</button>
          </div>
          <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Add Debt</button>
        </div>
      </div>

      <div className="grid grid-4" style={{ gap: 16 }}>
        <div className="hero-banner" style={{ padding: 22 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Remaining Debt</div>
          <div className="mono gradient-text" style={{ fontSize: 28, fontWeight: 800, marginTop: 6 }}>{formatCurrency(s.totalDebt, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Paid Off So Far</div>
          <div className="mono text-emerald" style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>{formatCurrency(s.totalPaid, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Weighted Avg APR</div>
          <div className="mono text-amber" style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>{s.weightedApr || 0}%</div>
        </div>
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Monthly Interest Burn</div>
          <div className="mono text-rose" style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>{formatCurrency(s.monthlyInterestBurn, currency, hideBalances)}</div>
        </div>
      </div>

      {sortedItems.length === 0 ? (
        <div className="glass-panel">
          <EmptyState
            icon={<CreditCard size={22} />}
            title="No debts tracked"
            description="Debt-free or ready to track loans and credit cards? Add your accounts here."
            action={<button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> Add Debt</button>}
          />
        </div>
      ) : (
        <div className="grid grid-2" style={{ gap: 18 }}>
          {sortedItems.map((d, idx) => (
            <div key={d.id} className="glass-panel glass-panel-hover" style={{ padding: 22, borderColor: idx === 0 && d.status === 'active' ? 'rgba(168,85,247,0.45)' : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    {idx === 0 && d.status === 'active' && <span className="badge badge-violet">#1 Priority ({strategy})</span>}
                    <span className="badge badge-neutral">{d.debtType}</span>
                    {d.status === 'paid_off' && <span className="badge badge-emerald">Paid Off</span>}
                  </div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{d.name}</h3>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{d.lender || 'Lender'} · Due day {d.dueDay}</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn btn-ghost btn-icon" style={{ width: 30, height: 30 }} onClick={() => openEdit(d)}><Edit3 size={13} /></button>
                  <button className="btn btn-danger btn-icon" style={{ width: 30, height: 30 }} onClick={() => handleDelete(d.id)}><Trash2 size={13} /></button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 16, marginBottom: 8 }}>
                <span className="mono" style={{ fontSize: 22, fontWeight: 700 }}>{formatCurrency(d.currentBalance, currency, hideBalances)}</span>
                <span className="mono text-amber" style={{ fontSize: 13.5, fontWeight: 600 }}>{d.interestRate}% APR</span>
              </div>

              <ProgressBar percent={d.percentPaid} color={d.status === 'paid_off' ? '#10b981' : '#a855f7'} height={8} />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                <span>{d.percentPaid}% paid off</span>
                <span>Min: {formatCurrency(d.minimumPayment, currency, hideBalances)}/mo · {d.monthsToPayoff ? `~${d.monthsToPayoff} mo` : '—'}</span>
              </div>

              {d.status === 'active' && (
                <div style={{ marginTop: 14 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => { setPayDebt(d); setPayAmount(String(d.minimumPayment || '')); }}>
                    Log Payment
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Debt' : 'Add Debt Account'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field"><label>Debt Name</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="field"><label>Lender</label><input className="input" value={form.lender} onChange={(e) => setForm({ ...form, lender: e.target.value })} /></div>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field"><label>Original Balance</label><input className="input mono" type="number" step="0.01" min="1" required value={form.originalBalance} onChange={(e) => setForm({ ...form, originalBalance: e.target.value })} /></div>
            <div className="field"><label>Current Balance</label><input className="input mono" type="number" step="0.01" min="0" required value={form.currentBalance} onChange={(e) => setForm({ ...form, currentBalance: e.target.value })} /></div>
          </div>
          <div className="grid grid-3" style={{ gap: 10 }}>
            <div className="field"><label>APR (%)</label><input className="input mono" type="number" step="0.01" min="0" value={form.interestRate} onChange={(e) => setForm({ ...form, interestRate: e.target.value })} /></div>
            <div className="field"><label>Min Payment</label><input className="input mono" type="number" step="0.01" min="0" value={form.minimumPayment} onChange={(e) => setForm({ ...form, minimumPayment: e.target.value })} /></div>
            <div className="field"><label>Due Day</label><input className="input mono" type="number" min="1" max="31" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} /></div>
          </div>
          <div className="field">
            <label>Debt Type</label>
            <select className="select" value={form.debtType} onChange={(e) => setForm({ ...form, debtType: e.target.value })}>
              <option>Credit Card</option><option>Student Loan</option><option>Mortgage</option><option>Auto Loan</option><option>Personal Loan</option><option>Other</option>
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Debt</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(payDebt)} onClose={() => setPayDebt(null)} title={`Pay ${payDebt?.name || ''}`}>
        <form onSubmit={handlePayment} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Payment Amount</label>
            <input className="input mono" type="number" step="0.01" min="0.01" required autoFocus value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={recordTx} onChange={(e) => setRecordTx(e.target.checked)} />
            Record expense transaction in ledger
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setPayDebt(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Apply Payment</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
