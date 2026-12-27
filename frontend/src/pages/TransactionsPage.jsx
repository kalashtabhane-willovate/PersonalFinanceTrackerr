import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Download, Edit3, Trash2, ArrowLeftRight } from 'lucide-react';
import { transactionsApi, categoriesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrencyExact, formatDate, downloadBlob } from '../utils/format';
import { TransactionModal } from '../components/TransactionModal';
import { EmptyState, PageLoader } from '../components/UI';

export function TransactionsPage() {
  const { currency, hideBalances, notify, refreshKey, triggerRefresh } = useAuth();
  const [data, setData] = useState({ items: [], totalCount: 0, totalPages: 1, summary: {} });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    type: '',
    categoryId: '',
    paymentMethod: '',
    from: '',
    to: '',
    sort: 'date_desc',
    page: 1,
  });

  useEffect(() => {
    categoriesApi.list().then((r) => setCategories(r.data || [])).catch(() => {});
  }, [refreshKey]);

  const load = useCallback(() => {
    setLoading(true);
    const params = { ...filters, pageSize: 20 };
    Object.keys(params).forEach((k) => { if (params[k] === '') delete params[k]; });
    transactionsApi
      .list(params)
      .then((res) => setData(res.data))
      .catch(() => notify('Failed to load transactions', 'error'))
      .finally(() => setLoading(false));
  }, [filters, notify]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction permanently?')) return;
    try {
      await transactionsApi.remove(id);
      notify('Transaction deleted');
      triggerRefresh();
    } catch {
      notify('Failed to delete transaction', 'error');
    }
  };

  const handleExport = async () => {
    try {
      const params = { search: filters.search, type: filters.type, categoryId: filters.categoryId, from: filters.from, to: filters.to };
      Object.keys(params).forEach((k) => { if (!params[k]) delete params[k]; });
      const res = await transactionsApi.exportCsv(params);
      downloadBlob(res.data, `obsidian-transactions-${new Date().toISOString().split('T')[0]}.csv`);
      notify('CSV exported');
    } catch {
      notify('Export failed', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <span className="eyebrow">Ledger</span>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">Filter, audit, edit, and export every movement in your account.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={handleExport}><Download size={16} /> Export CSV</button>
          <button className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Add Transaction</button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-3" style={{ gap: 16 }}>
        <div className="glass-panel" style={{ padding: '18px 22px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Filtered Inflows</div>
          <div className="mono text-emerald" style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>{formatCurrencyExact(data.summary?.totalIncome, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: '18px 22px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Filtered Outflows</div>
          <div className="mono text-rose" style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>{formatCurrencyExact(data.summary?.totalExpense, currency, hideBalances)}</div>
        </div>
        <div className="glass-panel" style={{ padding: '18px 22px' }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Net Balance ({data.totalCount} records)</div>
          <div className="mono" style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>{formatCurrencyExact(data.summary?.net, currency, hideBalances)}</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Search title, merchant, notes..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="segmented">
          {[['', 'All'], ['income', 'Income'], ['expense', 'Expense']].map(([v, l]) => (
            <button key={v} className={filters.type === v ? 'active' : ''} onClick={() => setFilters({ ...filters, type: v, page: 1 })}>{l}</button>
          ))}
        </div>
        <select className="select" style={{ width: 'auto', minWidth: 150 }} value={filters.categoryId} onChange={(e) => setFilters({ ...filters, categoryId: e.target.value, page: 1 })}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="select" style={{ width: 'auto', minWidth: 140 }} value={filters.paymentMethod} onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value, page: 1 })}>
          <option value="">All Methods</option>
          <option value="Card">Card</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="UPI">UPI</option>
          <option value="Wallet">Wallet</option>
          <option value="Cash">Cash</option>
        </select>
        <select className="select" style={{ width: 'auto', minWidth: 135 }} value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="amount_desc">Highest Amount</option>
          <option value="amount_asc">Lowest Amount</option>
        </select>
        <input className="input" style={{ width: 145 }} type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })} />
        <input className="input" style={{ width: 145 }} type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 1 })} />
      </div>

      {/* Table */}
      <div className="glass-panel">
        {loading ? (
          <PageLoader />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={<ArrowLeftRight size={22} />}
            title="No transactions found"
            description="Try adjusting your filters or record a new transaction."
            action={<button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={14} /> Add Transaction</button>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Entry</th>
                    <th>Category</th>
                    <th>Method</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{tx.title} {tx.isRecurring && <span className="badge badge-violet" style={{ fontSize: 10, padding: '2px 7px', marginLeft: 6 }}>Recurring</span>}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{tx.merchant || tx.notes || '—'}</div>
                      </td>
                      <td>
                        <span className="badge badge-neutral" style={{ borderColor: `${tx.categoryColor}44` }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: tx.categoryColor }} />
                          {tx.categoryName}
                        </span>
                      </td>
                      <td className="text-secondary">{tx.paymentMethod}</td>
                      <td className="text-secondary">{formatDate(tx.date)}</td>
                      <td><span className={`badge ${tx.status === 'completed' ? 'badge-emerald' : 'badge-amber'}`}>{tx.status}</span></td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }} className={`mono ${tx.type === 'income' ? 'text-emerald' : ''}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrencyExact(tx.amount, currency, hideBalances)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-icon" style={{ width: 32, height: 32 }} onClick={() => { setEditing(tx); setModalOpen(true); }} title="Edit"><Edit3 size={14} /></button>
                          <button className="btn btn-danger btn-icon" style={{ width: 32, height: 32 }} onClick={() => handleDelete(tx.id)} title="Delete"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Page {data.page} of {data.totalPages} · {data.totalCount} items</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-ghost btn-sm" disabled={data.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</button>
                  <button className="btn btn-ghost btn-sm" disabled={data.page >= data.totalPages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <TransactionModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} />
    </motion.div>
  );
}
