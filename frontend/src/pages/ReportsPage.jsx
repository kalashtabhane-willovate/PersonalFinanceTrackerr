import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, Sparkles } from 'lucide-react';
import { reportsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrencyExact, monthStartIso, downloadBlob } from '../utils/format';
import { RadialRing, PageLoader, ProgressBar } from '../components/UI';

function monthEndIso(month, year) {
  const last = new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
}

export function ReportsPage() {
  const { period, currency, hideBalances, notify, refreshKey } = useAuth();
  const [from, setFrom] = useState(monthStartIso(period.month, period.year));
  const [to, setTo] = useState(monthEndIso(period.month, period.year));
  const [summary, setSummary] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setFrom(monthStartIso(period.month, period.year));
    setTo(monthEndIso(period.month, period.year));
  }, [period.month, period.year]);

  useEffect(() => {
    setLoading(true);
    Promise.all([reportsApi.summary(from, to), reportsApi.insights()])
      .then(([s, i]) => { setSummary(s.data); setInsights(i.data); })
      .finally(() => setLoading(false));
  }, [from, to, refreshKey]);

  const handleExport = async () => {
    try {
      const res = await reportsApi.exportCsv(from, to);
      downloadBlob(res.data, `obsidian-report-${from}-to-${to}.csv`);
      notify('Financial report exported');
    } catch {
      notify('Export failed', 'error');
    }
  };

  if (loading && !summary) return <PageLoader />;
  const score = insights?.healthScore || 0;
  const scoreColor = score >= 80 ? '#10b981' : score >= 60 ? '#a855f7' : score >= 40 ? '#f59e0b' : '#f43f5e';

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow"><Sparkles size={13} /> Local Financial Intelligence</span>
          <h1 className="page-title">Reports & Insights</h1>
          <p className="page-subtitle">Executive profit & loss breakdown paired with your local financial health score.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="input" style={{ width: 150 }} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="text-muted">to</span>
          <input className="input" style={{ width: 150 }} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <button className="btn btn-primary" onClick={handleExport}><Download size={15} /> Export CSV</button>
        </div>
      </div>

      {/* Health Score Hero */}
      <div className="hero-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
          <RadialRing percent={score} size={134} stroke={11} color={scoreColor} label={`${score}`} sublabel={insights?.healthLabel} />
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Local Health Score</div>
            <h2 style={{ margin: '6px 0 8px', fontSize: 28, fontWeight: 800 }}>Your finances are <span style={{ color: scoreColor }}>{insights?.healthLabel}</span></h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, maxWidth: 580 }}>
              Computed entirely on your machine from your 90-day savings rate ({insights?.metrics?.savingsRate90d}%), liquid cash runway ({insights?.metrics?.emergencyRunwayMonths} months), and debt-to-asset ratio ({insights?.metrics?.debtToAssetRatio}%).
            </p>
          </div>
        </div>
      </div>

      {/* Insight Cards */}
      <div className="grid grid-2" style={{ gap: 16 }}>
        {(insights?.insights || []).map((ins, idx) => (
          <div key={idx} className="glass-panel" style={{ padding: 20, borderLeft: `3px solid ${ins.severity === 'positive' ? '#10b981' : ins.severity === 'alert' ? '#f43f5e' : ins.severity === 'warning' ? '#f59e0b' : '#a855f7'}` }}>
            <span className="badge badge-neutral" style={{ marginBottom: 8 }}>{ins.category}</span>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>{ins.title}</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{ins.description}</p>
          </div>
        ))}
      </div>

      {/* P&L Statement */}
      <div className="glass-panel" style={{ padding: 26 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Profit & Loss Summary</h3>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>{summary?.transactionCount || 0} transactions in selected range</p>
          </div>
          <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: (summary?.net || 0) >= 0 ? 'var(--emerald)' : 'var(--rose)' }}>
            Net: {formatCurrencyExact(summary?.net, currency, hideBalances)}
          </div>
        </div>

        <div className="grid grid-2" style={{ gap: 28 }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--emerald)' }}>Income Breakdown ({formatCurrencyExact(summary?.totalIncome, currency, hideBalances)})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(summary?.incomeByCategory || []).map((c) => (
                <div key={c.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>{c.name}</span>
                    <span className="mono">{formatCurrencyExact(c.amount, currency, hideBalances)}</span>
                  </div>
                  <ProgressBar percent={summary.totalIncome > 0 ? (c.amount / summary.totalIncome) * 100 : 0} color={c.color} height={6} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 700, marginBottom: 12, color: '#fb7185' }}>Expense Breakdown ({formatCurrencyExact(summary?.totalExpense, currency, hideBalances)})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(summary?.expenseByCategory || []).map((c) => (
                <div key={c.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>{c.name}</span>
                    <span className="mono">{formatCurrencyExact(c.amount, currency, hideBalances)}</span>
                  </div>
                  <ProgressBar percent={summary.totalExpense > 0 ? (c.amount / summary.totalExpense) * 100 : 0} color={c.color} height={6} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
