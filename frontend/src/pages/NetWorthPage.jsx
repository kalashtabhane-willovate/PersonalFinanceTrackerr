import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { Plus, Camera, Edit3, Trash2, Landmark } from 'lucide-react';
import { netWorthApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatCompact } from '../utils/format';
import { Modal, PageLoader, ChartTooltip, ProgressBar } from '../components/UI';

const PALETTE = ['#10b981', '#6366f1', '#a855f7', '#06b6d4', '#f59e0b', '#ec4899'];

export function NetWorthPage() {
  const { currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', accountType: 'asset', category: 'Savings', balance: '', institution: '', notes: '' });

  useEffect(() => {
    setLoading(true);
    netWorthApi.get().then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [refreshKey]);

  const openNew = (accountType = 'asset') => {
    setEditing(null);
    setForm({ name: '', accountType, category: accountType === 'asset' ? 'Savings' : 'Credit Card', balance: '', institution: '', notes: '' });
    setOpen(true);
  };

  const openEdit = (acc) => {
    setEditing(acc);
    setForm({ name: acc.name, accountType: acc.accountType, category: acc.category, balance: String(acc.balance), institution: acc.institution || '', notes: acc.notes || '' });
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, balance: Number(form.balance) };
      if (editing) {
        await netWorthApi.updateAccount(editing.id, payload);
        notify('Account updated');
      } else {
        await netWorthApi.createAccount(payload);
        notify('Account added');
      }
      setOpen(false);
      triggerRefresh();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not save account', 'error');
    }
  };

  const handleSnapshot = async () => {
    try {
      await netWorthApi.captureSnapshot();
      notify('Monthly net worth snapshot saved');
      triggerRefresh();
    } catch {
      notify('Failed to capture snapshot', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this account?')) return;
    try {
      await netWorthApi.removeAccount(id);
      notify('Account deleted');
      triggerRefresh();
    } catch {
      notify('Delete failed', 'error');
    }
  };

  if (loading && !data) return <PageLoader />;
  const s = data?.summary || {};
  const assets = (data?.accounts || []).filter((a) => a.accountType === 'asset');
  const liabilities = (data?.accounts || []).filter((a) => a.accountType === 'liability');

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow"><Landmark size={13} /> Balance Sheet</span>
          <h1 className="page-title">Net Worth</h1>
          <p className="page-subtitle">Unified view of your assets, investments, liabilities, and wealth trajectory.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={handleSnapshot}><Camera size={15} /> Capture Snapshot</button>
          <button className="btn btn-primary" onClick={() => openNew('asset')}><Plus size={16} /> Add Account</button>
        </div>
      </div>

      {/* Towering Net Worth Hero */}
      <div className="hero-banner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Total Net Worth</div>
            <div className="big-figure gradient-text" style={{ marginTop: 6 }}>{formatCurrency(s.netWorth, currency, hideBalances)}</div>
          </div>
          <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Assets</div>
              <div className="mono text-emerald" style={{ fontSize: 22, fontWeight: 700 }}>{formatCurrency(s.totalAssets, currency, hideBalances)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Liabilities</div>
              <div className="mono text-rose" style={{ fontSize: 22, fontWeight: 700 }}>{formatCurrency(s.totalLiabilities, currency, hideBalances)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Debt / Asset</div>
              <div className="mono text-violet" style={{ fontSize: 22, fontWeight: 700 }}>{s.debtToAssetRatio || 0}%</div>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 22 }}>
          <ProgressBar percent={s.totalAssets > 0 ? Math.max(0, Math.min(100, (1 - (s.totalLiabilities / s.totalAssets)) * 100)) : 0} color="linear-gradient(90deg, #10b981, #a855f7)" height={10} />
        </div>
      </div>

      {/* History Chart + Allocation */}
      <div className="grid grid-asymmetric">
        <div className="glass-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 18px', fontSize: 16.5, fontWeight: 700 }}>Net Worth History</h3>
          <div style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.snapshots || []}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#6c7089" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6c7089" fontSize={11.5} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompact(v, currency, hideBalances)} />
                <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
                <Area type="monotone" dataKey="netWorth" name="Net Worth" stroke="#a855f7" strokeWidth={2.5} fill="url(#nwGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16.5, fontWeight: 700 }}>Asset Allocation</h3>
          <div style={{ height: 190 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.allocation || []} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3} stroke="none">
                  {(data?.allocation || []).map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(data?.allocation || []).map((al, i) => (
              <div key={al.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: PALETTE[i % PALETTE.length] }} />
                  {al.name}
                </span>
                <span className="mono">{formatCurrency(al.value, currency, hideBalances)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Side-by-Side Ledgers */}
      <div className="grid grid-2">
        {[
          { title: 'Assets', type: 'asset', items: assets, color: 'text-emerald' },
          { title: 'Liabilities', type: 'liability', items: liabilities, color: 'text-rose' },
        ].map((group) => (
          <div key={group.type} className="glass-panel" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{group.title}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => openNew(group.type)}><Plus size={14} /> Add</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {group.items.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No {group.title.toLowerCase()} added.</div>
              ) : group.items.map((acc) => (
                <div key={acc.id} style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{acc.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{acc.category} · {acc.institution || 'Local'}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`mono ${group.color}`} style={{ fontWeight: 700, fontSize: 14 }}>{formatCurrency(acc.balance, currency, hideBalances)}</span>
                    <button className="btn btn-ghost btn-icon" style={{ width: 28, height: 28 }} onClick={() => openEdit(acc)}><Edit3 size={12} /></button>
                    <button className="btn btn-danger btn-icon" style={{ width: 28, height: 28 }} onClick={() => handleDelete(acc.id)}><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Account' : 'Add Balance Sheet Account'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="segmented" style={{ width: '100%' }}>
            <button type="button" style={{ flex: 1 }} className={form.accountType === 'asset' ? 'active' : ''} onClick={() => setForm({ ...form, accountType: 'asset', category: 'Savings' })}>Asset</button>
            <button type="button" style={{ flex: 1 }} className={form.accountType === 'liability' ? 'active' : ''} onClick={() => setForm({ ...form, accountType: 'liability', category: 'Credit Card' })}>Liability</button>
          </div>
          <div className="field"><label>Account Name</label><input className="input" required placeholder="e.g. Index Portfolio" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label>Category</label>
              <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {form.accountType === 'asset' ? (
                  <>
                    <option>Checking</option><option>Savings</option><option>Investment</option>
                    <option>Retirement</option><option>Real Estate</option><option>Crypto</option><option>Vehicle</option><option>Other</option>
                  </>
                ) : (
                  <>
                    <option>Credit Card</option><option>Loan</option><option>Mortgage</option><option>Student Loan</option><option>Auto Loan</option><option>Other</option>
                  </>
                )}
              </select>
            </div>
            <div className="field"><label>Balance</label><input className="input mono" type="number" step="0.01" min="0" required value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} /></div>
          </div>
          <div className="field"><label>Institution</label><input className="input" placeholder="e.g. Vanguard, Fidelity" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} /></div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Account</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
