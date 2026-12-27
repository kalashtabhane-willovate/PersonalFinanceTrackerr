import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Save, Shield, Database, Sparkles, Trash2, Download } from 'lucide-react';
import { authApi, demoApi, reportsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { downloadBlob } from '../utils/format';

export function SettingsPage() {
  const { user, updateUserState, notify, triggerRefresh } = useAuth();
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    currency: user?.currency || 'USD',
    monthlyIncomeTarget: String(user?.monthlyIncomeTarget || 0),
    accentPreference: user?.accentPreference || 'violet',
    hideBalancesDefault: Boolean(user?.hideBalancesDefault),
  });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        ...profile,
        monthlyIncomeTarget: Number(profile.monthlyIncomeTarget || 0),
      });
      updateUserState(res.data);
      notify('Profile preferences saved');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      notify('New passwords do not match', 'error');
      return;
    }
    try {
      await authApi.changePassword({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword });
      notify('Password updated successfully');
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      notify(err.response?.data?.message || 'Password update failed', 'error');
    }
  };

  const handleSeed = async () => {
    try {
      await demoApi.seed();
      notify('Sample data populated');
      triggerRefresh();
    } catch {
      notify('Failed to populate sample data', 'error');
    }
  };

  const handleClear = async () => {
    if (!window.confirm('This will permanently delete all your transactions, budgets, goals, debts, recurring bills, and net worth accounts. Continue?')) return;
    try {
      await demoApi.clear();
      notify('All financial records cleared');
      triggerRefresh();
    } catch {
      notify('Failed to clear data', 'error');
    }
  };

  const handleExportAll = async () => {
    try {
      const res = await reportsApi.exportCsv();
      downloadBlob(res.data, `obsidian-full-export-${new Date().toISOString().split('T')[0]}.csv`);
      notify('CSV export downloaded');
    } catch {
      notify('Export failed', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 920 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Account</span>
          <h1 className="page-title">Profile & Settings</h1>
          <p className="page-subtitle">Manage your identity, currency, security credentials, and local vault data.</p>
        </div>
      </div>

      {/* Profile */}
      <form onSubmit={handleSaveProfile} className="glass-panel" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Profile & Preferences</h3>
        <div className="grid grid-2" style={{ gap: 14 }}>
          <div className="field">
            <label>Full Name</label>
            <input className="input" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
          </div>
          <div className="field">
            <label>Email (read-only)</label>
            <input className="input" disabled value={user?.email || ''} style={{ opacity: 0.65 }} />
          </div>
        </div>
        <div className="grid grid-2" style={{ gap: 14 }}>
          <div className="field">
            <label>Display Currency</label>
            <select className="select" value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}>
              <option value="USD">USD — US Dollar ($)</option>
              <option value="EUR">EUR — Euro (€)</option>
              <option value="GBP">GBP — British Pound (£)</option>
              <option value="INR">INR — Indian Rupee (₹)</option>
              <option value="CAD">CAD — Canadian Dollar (C$)</option>
              <option value="AUD">AUD — Australian Dollar (A$)</option>
            </select>
          </div>
          <div className="field">
            <label>Monthly Income Target</label>
            <input className="input mono" type="number" step="0.01" min="0" value={profile.monthlyIncomeTarget} onChange={(e) => setProfile({ ...profile, monthlyIncomeTarget: e.target.value })} />
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={profile.hideBalancesDefault} onChange={(e) => setProfile({ ...profile, hideBalancesDefault: e.target.checked })} />
          Hide balances by default on login (privacy mode)
        </label>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}><Save size={15} /> {saving ? 'Saving...' : 'Save Preferences'}</button>
        </div>
      </form>

      {/* Security */}
      <form onSubmit={handleChangePassword} className="glass-panel" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={18} color="#a855f7" />
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Security & Password</h3>
        </div>
        <div className="grid grid-3" style={{ gap: 12 }}>
          <div className="field"><label>Current Password</label><input className="input" type="password" required value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} /></div>
          <div className="field"><label>New Password</label><input className="input" type="password" minLength={6} required value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} /></div>
          <div className="field"><label>Confirm New Password</label><input className="input" type="password" minLength={6} required value={pwd.confirmPassword} onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })} /></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-ghost">Update Password</button>
        </div>
      </form>

      {/* Data Vault */}
      <div className="glass-panel" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Database size={18} color="#10b981" />
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Vault Data Management</h3>
        </div>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          All records are stored locally in your PostgreSQL database with strict user-level isolation.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <button type="button" className="btn btn-ghost" onClick={handleExportAll}><Download size={15} /> Export All CSV</button>
          <button type="button" className="btn btn-emerald" onClick={handleSeed}><Sparkles size={15} /> Populate Sample Data</button>
          <button type="button" className="btn btn-danger" onClick={handleClear}><Trash2 size={15} /> Clear All Financial Data</button>
        </div>
      </div>
    </motion.div>
  );
}
