import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell,
} from 'recharts';
import {
  TrendingUp, TrendingDown, ArrowUpRight, Sparkles, CalendarClock,
  Landmark, CreditCard, Database, ArrowRight,
} from 'lucide-react';
import { dashboardApi, demoApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatCompact, formatDate, formatMonthYear } from '../utils/format';
import { PageLoader, ProgressBar, RadialRing, ChartTooltip } from '../components/UI';

export function DashboardPage() {
  const { period, currency, hideBalances, user, refreshKey, triggerRefresh, notify } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const load = () => {
    setLoading(true);
    dashboardApi
      .get(period.month, period.year)
      .then((res) => setData(res.data))
      .catch(() => notify('Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [period.month, period.year, refreshKey]); // eslint-disable-line

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await demoApi.seed();
      notify('Sample financial history populated');
      triggerRefresh();
    } catch {
      notify('Could not load sample data', 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading && !data) return <PageLoader />;
  const kpis = data?.kpis || {};

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Empty Account Helper Banner */}
      {data && !data.hasAnyData && (
        <div className="glass-panel" style={{ padding: '20px 24px', borderColor: 'rgba(168,85,247,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 13, background: 'rgba(139,92,246,0.2)', display: 'grid', placeItems: 'center', color: 'var(--violet-bright)' }}>
              <Database size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Your vault is clean and ready</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Start adding your own records or load 6 months of realistic sample data to preview every chart.</div>
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleSeedDemo} disabled={seeding}>
            <Sparkles size={15} /> {seeding ? 'Populating...' : 'Populate Sample Data'}
          </button>
        </div>
      )}

      {/* Dramatic Asymmetric Hero Cashflow Banner */}
      <section className="hero-banner">
        <div className="grid grid-asymmetric" style={{ alignItems: 'center', gap: 28, position: 'relative', zIndex: 1 }}>
          <div>
            <span className="eyebrow">
              <Sparkles size={13} /> Welcome back, {user?.fullName?.split(' ')[0] || 'Member'} · {formatMonthYear(period.month, period.year)}
            </span>
            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>Monthly Net Cashflow</div>
            <div className="big-figure gradient-text" style={{ marginTop: 8 }}>
              {kpis.netCashflow >= 0 ? '+' : ''}
              {formatCurrency(kpis.netCashflow, currency, hideBalances)}
            </div>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 22 }}>
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Income</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <span className="mono" style={{ fontSize: 19, fontWeight: 700, color: 'var(--emerald)' }}>
                    {formatCurrency(kpis.income, currency, hideBalances)}
                  </span>
                  <span className="badge badge-emerald"><TrendingUp size={11} /> {kpis.incomeChange > 0 ? `+${kpis.incomeChange}` : kpis.incomeChange}%</span>
                </div>
              </div>
              <div style={{ width: 1, background: 'var(--border-subtle)' }} className="hide-sm" />
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Expenses</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <span className="mono" style={{ fontSize: 19, fontWeight: 700, color: '#fb7185' }}>
                    {formatCurrency(kpis.expenses, currency, hideBalances)}
                  </span>
                  <span className="badge badge-rose"><TrendingDown size={11} /> {kpis.expenseChange > 0 ? `+${kpis.expenseChange}` : kpis.expenseChange}%</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 18, padding: '18px 20px', borderRadius: 20, background: 'rgba(6, 7, 13, 0.5)', border: '1px solid rgba(255,255,255,0.07)', flexWrap: 'wrap' }}>
            <RadialRing
              percent={Math.max(0, Math.min(100, kpis.savingsRate || 0))}
              size={128}
              stroke={10}
              color={kpis.savingsRate >= 20 ? '#10b981' : kpis.savingsRate >= 0 ? '#a855f7' : '#f43f5e'}
              label={`${kpis.savingsRate || 0}%`}
              sublabel="Savings Rate"
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 150 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Landmark size={12} /> Net Worth
                </div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 3 }}>{formatCompact(kpis.netWorth, currency, hideBalances)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <CreditCard size={12} /> Active Debt
                </div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 3, color: '#fbbf24' }}>{formatCompact(kpis.totalDebt, currency, hideBalances)}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Local Intelligence Insights Strip */}
      {data?.insights?.length > 0 && (
        <div className="grid grid-3" style={{ gap: 14 }}>
          {data.insights.slice(0, 3).map((ins, i) => (
            <div key={i} className="glass-panel" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 6, borderLeft: `3px solid ${ins.type === 'positive' ? '#10b981' : ins.type === 'alert' ? '#f43f5e' : ins.type === 'warning' ? '#f59e0b' : '#a855f7'}` }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{ins.title}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{ins.message}</div>
            </div>
          ))}
        </div>
      )}

      {/* Cashflow Trajectory + Spending Constellation */}
      <div className="grid grid-asymmetric">
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>6-Month Cashflow Trajectory</h3>
              <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>Income inflows vs expense outflows over time</p>
            </div>
            <Link to="/analytics" className="btn btn-ghost btn-sm">Deep Dive <ArrowUpRight size={14} /></Link>
          </div>
          <div style={{ height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.cashflowTrend || []} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#6c7089" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6c7089" fontSize={11.5} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompact(v, currency, hideBalances)} />
                <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} fill="url(#incGrad)" />
                <Area type="monotone" dataKey="expense" name="Expenses" stroke="#a855f7" strokeWidth={2.5} fill="url(#expGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>Spending Breakdown</h3>
              <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>Top expense categories this period</p>
            </div>
          </div>
          {data?.categoryBreakdown?.length ? (
            <>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryBreakdown.slice(0, 6)}
                      dataKey="amount"
                      nameKey="name"
                      innerRadius={54}
                      outerRadius={78}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {data.categoryBreakdown.slice(0, 6).map((c, idx) => (
                        <Cell key={idx} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip formatter={(v) => formatCurrency(v, currency, hideBalances)} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginTop: 8 }}>
                {data.categoryBreakdown.slice(0, 5).map((cat) => (
                  <div key={cat.categoryId}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: cat.color }} />
                        {cat.name}
                      </span>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {formatCurrency(cat.amount, currency, hideBalances)} <span className="text-muted">({cat.percent}%)</span>
                      </span>
                    </div>
                    <ProgressBar percent={cat.percent} color={cat.color} height={5} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No expenses logged this month.</div>
          )}
        </div>
      </div>

      {/* Budgets Pulse & Savings Momentum & Upcoming Bills */}
      <div className="grid grid-3">
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Budget Pulse</h3>
            <Link to="/budgets" style={{ color: 'var(--violet-bright)', fontSize: 12.5, textDecoration: 'none', fontWeight: 600 }}>Manage</Link>
          </div>
          {data?.budgets?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.budgets.slice(0, 4).map((b) => (
                <div key={b.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                    <span style={{ fontWeight: 600 }}>{b.name}</span>
                    <span className="mono" style={{ color: b.status === 'exceeded' ? 'var(--rose)' : b.status === 'warning' ? 'var(--amber)' : 'var(--text-secondary)' }}>
                      {formatCompact(b.spent, currency, hideBalances)} / {formatCompact(b.limit, currency, hideBalances)}
                    </span>
                  </div>
                  <ProgressBar percent={b.percentUsed} color={b.status === 'exceeded' ? '#f43f5e' : b.status === 'warning' ? '#f59e0b' : b.color} height={7} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '24px 0' }}>No budgets set for this month.</div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Savings Momentum</h3>
            <Link to="/savings" style={{ color: 'var(--violet-bright)', fontSize: 12.5, textDecoration: 'none', fontWeight: 600 }}>View all</Link>
          </div>
          {data?.savingsGoals?.items?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.savingsGoals.items.map((g) => (
                <div key={g.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                    <span style={{ fontWeight: 600 }}>{g.name}</span>
                    <span className="mono text-secondary">{g.percentComplete}%</span>
                  </div>
                  <ProgressBar percent={g.percentComplete} color={g.color} height={7} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '24px 0' }}>Create savings goals to track milestones.</div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Upcoming Bills</h3>
            <Link to="/recurring" style={{ color: 'var(--violet-bright)', fontSize: 12.5, textDecoration: 'none', fontWeight: 600 }}>Schedule</Link>
          </div>
          {data?.upcomingBills?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {data.upcomingBills.map((bill) => (
                <div key={bill.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(236,72,153,0.12)', display: 'grid', placeItems: 'center', color: '#f472b6', flexShrink: 0 }}>
                      <CalendarClock size={15} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{bill.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {bill.daysUntilDue <= 0 ? 'Due now' : `In ${bill.daysUntilDue}d`} · {bill.autoPay ? 'AutoPay' : 'Manual'}
                      </div>
                    </div>
                  </div>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{formatCurrency(bill.amount, currency, hideBalances)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '24px 0' }}>No upcoming recurring bills.</div>
          )}
        </div>
      </div>

      {/* Recent Activity Ledger */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>Recent Activity</h3>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>Latest entries across your accounts</p>
          </div>
          <Link to="/transactions" className="btn btn-ghost btn-sm">Full Ledger <ArrowRight size={14} /></Link>
        </div>
        <div className="table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Method</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {data?.recentTransactions?.length ? data.recentTransactions.map((tx) => (
                <tr key={tx.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{tx.title}</div>
                    {tx.merchant && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{tx.merchant}</div>}
                  </td>
                  <td>
                    <span className="badge badge-neutral" style={{ borderColor: `${tx.categoryColor}44` }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: tx.categoryColor }} />
                      {tx.categoryName}
                    </span>
                  </td>
                  <td className="text-secondary">{tx.paymentMethod}</td>
                  <td className="text-secondary">{formatDate(tx.date)}</td>
                  <td style={{ textAlign: 'right' }} className={`mono ${tx.type === 'income' ? 'text-emerald' : ''}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency, hideBalances)}
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No transactions recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
