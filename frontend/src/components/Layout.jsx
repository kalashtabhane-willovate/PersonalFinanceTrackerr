import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ArrowLeftRight, Tags, PieChart, Target, BarChart3,
  CalendarDays, Repeat, CreditCard, Landmark, FileBarChart2, Settings,
  LogOut, Plus, Eye, EyeOff, ChevronLeft, ChevronRight, Menu, Search, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatMonthYear } from '../utils/format';
import { ToastBanner, CommandPalette } from './UI';
import { TransactionModal } from './TransactionModal';

const NAV_GROUPS = [
  {
    label: 'Command',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
      { to: '/categories', icon: Tags, label: 'Categories' },
    ],
  },
  {
    label: 'Planning',
    items: [
      { to: '/budgets', icon: PieChart, label: 'Budgets' },
      { to: '/savings', icon: Target, label: 'Savings Goals' },
      { to: '/recurring', icon: Repeat, label: 'Bills & Recurring' },
      { to: '/calendar', icon: CalendarDays, label: 'Calendar' },
    ],
  },
  {
    label: 'Wealth',
    items: [
      { to: '/analytics', icon: BarChart3, label: 'Analytics' },
      { to: '/debts', icon: CreditCard, label: 'Debt Tracker' },
      { to: '/net-worth', icon: Landmark, label: 'Net Worth' },
      { to: '/reports', icon: FileBarChart2, label: 'Reports & Insights' },
    ],
  },
  {
    label: 'System',
    items: [{ to: '/settings', icon: Settings, label: 'Profile & Settings' }],
  },
];

export function Layout() {
  const { user, logout, hideBalances, setHideBalances, period, shiftMonth, toast } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [txOpen, setTxOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const initials = (user?.fullName || user?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">◆</div>
          <div style={{ flex: 1 }}>
            <div className="brand-name">Obsidian</div>
            <div className="brand-sub">Finance OS</div>
          </div>
          <button className="btn btn-ghost btn-icon mobile-only" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <item.icon size={17} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-mini-card">
            <div className="user-avatar">{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.fullName}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.currency} · Local Vault
              </div>
            </div>
            <button className="btn btn-ghost btn-icon" style={{ width: 32, height: 32 }} onClick={logout} title="Sign out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="btn btn-ghost btn-icon mobile-only" onClick={() => setSidebarOpen(true)}>
              <Menu size={18} />
            </button>
            <button className="btn btn-ghost btn-sm hide-sm" onClick={() => setCmdOpen(true)} style={{ color: 'var(--text-secondary)', minWidth: 210, justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Search size={14} /> Quick jump...
              </span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ctrl+K</span>
            </button>
          </div>

          <div className="topbar-right">
            <div className="month-chip">
              <button onClick={() => shiftMonth(-1)} aria-label="Previous month"><ChevronLeft size={15} /></button>
              <span style={{ minWidth: 118, textAlign: 'center' }} className="hide-sm">{formatMonthYear(period.month, period.year)}</span>
              <button onClick={() => shiftMonth(1)} aria-label="Next month"><ChevronRight size={15} /></button>
            </div>
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => setHideBalances((h) => !h)}
              title={hideBalances ? 'Show balances' : 'Hide balances'}
            >
              {hideBalances ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setTxOpen(true)}>
              <Plus size={16} /> <span className="hide-sm">Transaction</span>
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <TransactionModal open={txOpen} onClose={() => setTxOpen(false)} />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <ToastBanner toast={toast} />
    </div>
  );
}
