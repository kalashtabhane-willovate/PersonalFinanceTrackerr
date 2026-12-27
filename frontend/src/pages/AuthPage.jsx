import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles, TrendingUp, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage({ defaultMode = 'login' }) {
  const [mode, setMode] = useState(defaultMode);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    currency: 'USD',
    seedDemoData: true,
  });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, register, notify } = useAuth();
  const navigate = useNavigate();

  const pwdStrength = form.password.length >= 10 ? 3 : form.password.length >= 6 ? 2 : form.password.length > 0 ? 1 : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        notify('Welcome back to Obsidian');
      } else {
        await register({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          currency: form.currency,
          seedDemoData: form.seedDemoData,
        });
        notify('Account created — vault ready');
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-showcase">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark">◆</div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>Obsidian</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.14em' }}>Personal Finance OS</div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={{ marginTop: 64, maxWidth: 520 }}
          >
            <span className="eyebrow"><Sparkles size={13} /> Zero External APIs · 100% Local Vault</span>
            <h1 style={{ fontSize: 'clamp(36px, 4.2vw, 54px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.06, margin: '10px 0 18px' }}>
              Command your wealth with <span className="gradient-text">absolute clarity.</span>
            </h1>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--text-secondary)', margin: 0 }}>
              A private, PostgreSQL-backed financial operating system for cashflow, budgets, net worth, debt payoff, recurring bills, and deep local analytics.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="glass-panel"
            style={{ marginTop: 42, padding: 24, maxWidth: 480, borderColor: 'rgba(168,85,247,0.22)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Projected Net Worth</div>
                <div className="mono" style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>$179,500</div>
              </div>
              <span className="badge badge-emerald">+14.2% YoY</span>
            </div>
            <div style={{ display: 'flex', gap: 6, height: 54, alignItems: 'flex-end' }}>
              {[34, 42, 48, 56, 62, 74, 68, 86, 92, 100].map((h, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${h}%`,
                    borderRadius: 6,
                    background: i >= 7 ? 'linear-gradient(180deg, #a855f7, #6366f1)' : 'rgba(255,255,255,0.08)',
                  }}
                />
              ))}
            </div>
          </motion.div>
        </div>

        <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', color: 'var(--text-secondary)', fontSize: 13 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><ShieldCheck size={16} color="#10b981" /> PBKDF2 + JWT Security</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Lock size={16} color="#a855f7" /> User-Isolated PostgreSQL</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><TrendingUp size={16} color="#6366f1" /> Local Intelligence Engine</span>
        </div>
      </div>

      <div className="auth-form-pane">
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="segmented" style={{ width: '100%', marginBottom: 26 }}>
            <button type="button" style={{ flex: 1 }} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>
              Sign In
            </button>
            <button type="button" style={{ flex: 1 }} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>
              Create Account
            </button>
          </div>

          <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, letterSpacing: '-0.025em' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your vault'}
          </h2>
          <p style={{ margin: '0 0 22px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            {mode === 'login' ? 'Enter your credentials to access your financial command center.' : 'Start tracking your entire financial life locally in seconds.'}
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {mode === 'register' && (
              <div className="field">
                <label>Full Name</label>
                <input
                  className="input"
                  placeholder="Alex Mercer"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
            )}

            <div className="field">
              <label>Email Address</label>
              <input
                className="input"
                type="email"
                placeholder="you@domain.com"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  minLength={6}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  style={{ paddingRight: 42 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  style={{
                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                  }}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {mode === 'register' && form.password && (
                <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1, height: 3, borderRadius: 99,
                        background: pwdStrength >= i
                          ? pwdStrength === 3 ? '#10b981' : pwdStrength === 2 ? '#f59e0b' : '#f43f5e'
                          : 'rgba(255,255,255,0.08)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {mode === 'register' && (
              <>
                <div className="field">
                  <label>Preferred Currency</label>
                  <select className="select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                    <option value="USD">USD — US Dollar ($)</option>
                    <option value="EUR">EUR — Euro (€)</option>
                    <option value="GBP">GBP — British Pound (£)</option>
                    <option value="INR">INR — Indian Rupee (₹)</option>
                    <option value="CAD">CAD — Canadian Dollar (C$)</option>
                    <option value="AUD">AUD — Australian Dollar (A$)</option>
                  </select>
                </div>

                <label style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                  borderRadius: 11, background: 'rgba(139,92,246,0.09)', border: '1px solid rgba(168,85,247,0.2)',
                  fontSize: 12.5, color: 'var(--text-secondary)', cursor: 'pointer',
                }}>
                  <input
                    type="checkbox"
                    checked={form.seedDemoData}
                    onChange={(e) => setForm({ ...form, seedDemoData: e.target.checked })}
                  />
                  <span>Pre-populate 6 months of realistic sample data to explore immediately</span>
                </label>
              </>
            )}

            {error && (
              <div className="badge badge-rose" style={{ padding: '10px 12px', borderRadius: 11, justifyContent: 'center' }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '12px', marginTop: 4 }}>
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Obsidian' : 'Create Secure Account'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
