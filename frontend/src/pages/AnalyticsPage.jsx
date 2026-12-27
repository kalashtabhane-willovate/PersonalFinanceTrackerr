import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import { analyticsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatCompact } from '../utils/format';
import { PageLoader, ChartTooltip, ProgressBar } from '../components/UI';

const PALETTE = ['#a855f7', '#6366f1', '#10b981', '#ec4899', '#06b6d4', '#f59e0b'];

export function AnalyticsPage() {
  const { currency, hideBalances, refreshKey } = useAuth();
  const [months, setMonths] = useState(6);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    analyticsApi.overview(months).then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [months, refreshKey]);

  if (loading && !data) return <PageLoader />;
  const t = data?.totals || {};

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Deep Intelligence</span>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Cashflow velocity, spending habits, day-of-week patterns, and top merchants.</p>
        </div>
        <div className="segmented">
          {[3, 6, 12].map((m) => (
            <button key={m} className={months === m ? 'active' : ''} onClick={() => setMonths(m)}>{m} Months</button>
          ))}
        </div>
      </div>

      {/* KPI Band */}
      <div className="grid grid-4" style={{ gap: 16 }}>
        <div className="glass-panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Income ({months}M)</div>
          <div className="mono text-emerald" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>{formatCompact(t.totalIncome, currency, hideBalances)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Avg {formatCurrency(t.avgMonthlyIncome, currency, hideBalances)}/mo</div>
        </div>
        <div className="glass-panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Expenses ({months}M)</div>
          <div className="mono text-rose" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>{formatCompact(t.totalExpense, currency, hideBalances)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Avg {formatCurrency(t.avgMonthlyExpense, currency, hideBalances)}/mo</div>
        </div>
        <div className="glass-panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Net Saved</div>
          <div className="mono gradient-text" style={{ fontSize: 25, fontWeight: 800, marginTop: 6 }}>{formatCompact(t.netSavings, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Avg Savings Rate</div>
          <div className="mono text-violet" style={{ fontSize: 25, fontWeight: 800, marginTop: 6 }}>{t.savingsRate || 0}%</div>
        </div>
      </div>

      {/* Income vs Expense + Net Line */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <h3 style={{ margin: '0 0 18px', fontSize: 16.5, fontWeight: 700 }}>Income vs Expenses & Net Surplus</h3>
        <div style={{ height: 310 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data?.monthlyTrend || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" stroke="#6c7089" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#6c7089" fontSize={11.5} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompact(v, currency, hideBalances)} />
              <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
              <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="expense" name="Expenses" fill="#8b5cf6" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Line type="monotone" dataKey="net" name="Net Savings" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4, fill: '#f59e0b' }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Savings Rate Trend + Day of Week */}
      <div className="grid grid-2">
        <div className="glass-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 18px', fontSize: 16.5, fontWeight: 700 }}>Savings Rate Trend (%)</h3>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlyTrend || []}>
                <defs>
                  <linearGradient id="srGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#6c7089" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6c7089" fontSize={11.5} tickLine={false} axisLine={false} unit="%" />
                <Tooltip content={<ChartTooltip formatter={(v) => `${v}%`} />} />
                <Area type="monotone" dataKey="savingsRate" name="Savings Rate" stroke="#06b6d4" strokeWidth={2.5} fill="url(#srGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 18px', fontSize: 16.5, fontWeight: 700 }}>Spending by Day of Week</h3>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.byDayOfWeek || []}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="#6c7089" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6c7089" fontSize={11.5} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompact(v, currency, hideBalances)} />
                <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
                <Bar dataKey="total" name="Total Spend" fill="#a855f7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Pareto + Payment Methods */}
      <div className="grid grid-asymmetric">
        <div className="glass-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 18px', fontSize: 16.5, fontWeight: 700 }}>Category Concentration</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(data?.byCategory || []).slice(0, 8).map((c) => (
              <div key={c.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600 }}>{c.name} <span className="text-muted" style={{ fontWeight: 400 }}>({c.count} txs)</span></span>
                  <span className="mono">{formatCurrency(c.amount, currency, hideBalances)} <span className="text-muted">· {c.percent}%</span></span>
                </div>
                <ProgressBar percent={c.percent} color={c.color} height={7} />
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16.5, fontWeight: 700 }}>Payment Methods</h3>
          <div style={{ height: 210 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.byPaymentMethod || []} dataKey="amount" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3} stroke="none">
                  {(data?.byPaymentMethod || []).map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(data?.byPaymentMethod || []).map((pm, i) => (
              <div key={pm.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: PALETTE[i % PALETTE.length] }} />
                  {pm.name}
                </span>
                <span className="mono">{formatCurrency(pm.amount, currency, hideBalances)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Merchants */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 16.5, fontWeight: 700 }}>Top Merchants</h3>
        <div className="table-wrap">
          <table className="ledger-table">
            <thead>
              <tr><th>Merchant</th><th>Transactions</th><th style={{ textAlign: 'right' }}>Avg Ticket</th><th style={{ textAlign: 'right' }}>Total Spend</th></tr>
            </thead>
            <tbody>
              {(data?.topMerchants || []).map((m) => (
                <tr key={m.merchant}>
                  <td style={{ fontWeight: 600 }}>{m.merchant}</td>
                  <td className="text-secondary">{m.count}</td>
                  <td style={{ textAlign: 'right' }} className="mono text-secondary">{formatCurrency(m.avgTicket, currency, hideBalances)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }} className="mono">{formatCurrency(m.total, currency, hideBalances)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
