import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, AlertCircle, Info, Search, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function Modal({ open, onClose, title, subtitle, children, width = 520 }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</h3>
                {subtitle && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>{subtitle}</p>}
              </div>
              <button className="btn btn-ghost btn-icon" onClick={onClose} type="button" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ToastBanner({ toast }) {
  return (
    <div className="toast-container">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
          >
            {toast.type === 'error' ? (
              <AlertCircle size={18} style={{ color: 'var(--rose)', flexShrink: 0 }} />
            ) : toast.type === 'info' ? (
              <Info size={18} style={{ color: 'var(--violet-bright)', flexShrink: 0 }} />
            ) : (
              <CheckCircle2 size={18} style={{ color: 'var(--emerald)', flexShrink: 0 }} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div style={{ padding: '48px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div style={{
        width: 52, height: 52, borderRadius: 16,
        background: 'rgba(139, 92, 246, 0.12)',
        border: '1px solid rgba(168, 85, 247, 0.24)',
        display: 'grid', placeItems: 'center', color: 'var(--violet-bright)', marginBottom: 4,
      }}>
        {icon}
      </div>
      <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
      <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', maxWidth: 380 }}>{description}</div>
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

export function ProgressBar({ percent, color = 'var(--violet-bright)', height = 8 }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className="progress-track" style={{ height }}>
      <div
        className="progress-fill"
        style={{
          width: `${clamped}%`,
          background: color,
          boxShadow: `0 0 14px ${color}66`,
        }}
      />
    </div>
  );
}

export function RadialRing({ percent = 0, size = 110, stroke = 9, color = '#a855f7', label, sublabel }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const offset = c - (clamped / 100) * c;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22,1,0.36,1)', filter: `drop-shadow(0 0 8px ${color}66)` }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      }}>
        <span className="mono" style={{ fontSize: size * 0.21, fontWeight: 700, lineHeight: 1 }}>{label ?? `${Math.round(clamped)}%`}</span>
        {sublabel && <span style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 3 }}>{sublabel}</span>}
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading financial ledger...' }) {
  return (
    <div style={{ padding: '72px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, color: 'var(--text-secondary)' }}>
      <div style={{
        width: 34, height: 34, borderRadius: '50%',
        border: '3px solid rgba(139,92,246,0.2)',
        borderTopColor: 'var(--violet-bright)',
        animation: 'spin 0.8s linear infinite',
      }} />
      <span style={{ fontSize: 13.5 }}>{label}</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(12, 13, 22, 0.96)',
      border: '1px solid rgba(168, 85, 247, 0.32)',
      borderRadius: 12,
      padding: '10px 14px',
      boxShadow: '0 14px 32px rgba(0,0,0,0.65)',
      fontSize: 12.5,
    }}>
      {label && <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 3 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: entry.color || entry.fill }} />
            {entry.name}
          </span>
          <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {formatter ? formatter(entry.value) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

const COMMAND_ITEMS = [
  { label: 'Dashboard Overview', path: '/', section: 'Core' },
  { label: 'Transactions Ledger', path: '/transactions', section: 'Core' },
  { label: 'Categories Studio', path: '/categories', section: 'Core' },
  { label: 'Monthly Budgets', path: '/budgets', section: 'Planning' },
  { label: 'Savings Goals', path: '/savings', section: 'Planning' },
  { label: 'Bills & Recurring', path: '/recurring', section: 'Planning' },
  { label: 'Financial Calendar', path: '/calendar', section: 'Planning' },
  { label: 'Analytics Deep Dive', path: '/analytics', section: 'Wealth' },
  { label: 'Debt Freedom Tracker', path: '/debts', section: 'Wealth' },
  { label: 'Net Worth Statement', path: '/net-worth', section: 'Wealth' },
  { label: 'Reports & Insights', path: '/reports', section: 'Wealth' },
  { label: 'Profile & Settings', path: '/settings', section: 'Account' },
];

export function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = COMMAND_ITEMS.filter((i) =>
    i.label.toLowerCase().includes(query.toLowerCase()) || i.section.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="modal-panel"
            style={{ maxWidth: 480, padding: 14 }}
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
              <Search size={16} style={{ color: 'var(--violet-bright)' }} />
              <input
                autoFocus
                placeholder="Jump to any page..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  color: 'var(--text-primary)', fontSize: 14, fontFamily: 'inherit',
                }}
              />
              <span className="badge badge-neutral">ESC</span>
            </div>
            <div style={{ maxHeight: 320, overflowY: 'auto', marginTop: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {filtered.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => { navigate(item.path); onClose(); }}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 12px', borderRadius: 10, border: 'none', background: 'transparent',
                    color: 'var(--text-primary)', cursor: 'pointer', fontSize: 13.5, fontFamily: 'inherit',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(139,92,246,0.14)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span>{item.label}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 11.5 }}>
                    {item.section} <ArrowRight size={13} />
                  </span>
                </button>
              ))}
              {!filtered.length && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No matching pages found.</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
