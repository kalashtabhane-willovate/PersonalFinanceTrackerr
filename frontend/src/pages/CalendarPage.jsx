import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays } from 'lucide-react';
import { reportsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatMonthYear } from '../utils/format';
import { PageLoader } from '../components/UI';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const { period, currency, hideBalances, refreshKey } = useAuth();
  const [data, setData] = useState({ events: [], daysInMonth: 30 });
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());

  useEffect(() => {
    setLoading(true);
    reportsApi.calendar(period.month, period.year)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [period.month, period.year, refreshKey]);

  const firstDayOffset = useMemo(() => new Date(period.year, period.month - 1, 1).getDay(), [period.month, period.year]);
  const today = new Date();
  const isCurrentMonth = today.getMonth() + 1 === period.month && today.getFullYear() === period.year;

  const eventsByDay = useMemo(() => {
    const map = {};
    (data.events || []).forEach((ev) => {
      const day = Number(String(ev.date).split('T')[0].split('-')[2]);
      if (!map[day]) map[day] = [];
      map[day].push(ev);
    });
    return map;
  }, [data.events]);

  const selectedEvents = eventsByDay[selectedDay] || [];

  if (loading) return <PageLoader />;

  const cells = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push({ empty: true, key: `e-${i}` });
  for (let d = 1; d <= data.daysInMonth; d++) cells.push({ day: d, key: `d-${d}` });

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow"><CalendarDays size={13} /> Cashflow Timeline</span>
          <h1 className="page-title">Financial Calendar</h1>
          <p className="page-subtitle">{formatMonthYear(period.month, period.year)} — transactions, recurring bills, and debt due dates.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="badge badge-emerald">● Income</span>
          <span className="badge badge-violet">● Expense</span>
          <span className="badge badge-rose">● Recurring</span>
          <span className="badge badge-amber">● Debt Due</span>
        </div>
      </div>

      <div className="grid grid-asymmetric" style={{ alignItems: 'start' }}>
        <div className="glass-panel" style={{ padding: 20 }}>
          <div className="calendar-grid" style={{ marginBottom: 8 }}>
            {WEEKDAYS.map((w) => (
              <div key={w} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '4px 0' }}>{w}</div>
            ))}
          </div>
          <div className="calendar-grid">
            {cells.map((cell) => {
              if (cell.empty) return <div key={cell.key} className="calendar-cell empty" />;
              const dayEvents = eventsByDay[cell.day] || [];
              const inc = dayEvents.filter((e) => e.type === 'income' && e.kind === 'transaction').reduce((a, b) => a + b.amount, 0);
              const exp = dayEvents.filter((e) => e.type === 'expense' && e.kind === 'transaction').reduce((a, b) => a + b.amount, 0);
              const hasRecurring = dayEvents.some((e) => e.kind === 'recurring');
              const hasDebt = dayEvents.some((e) => e.kind === 'debt_due');
              return (
                <div
                  key={cell.key}
                  onClick={() => setSelectedDay(cell.day)}
                  className={`calendar-cell ${selectedDay === cell.day ? 'selected' : ''} ${isCurrentMonth && today.getDate() === cell.day ? 'today' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="cal-day-num">{cell.day}</span>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {hasRecurring && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ec4899' }} />}
                      {hasDebt && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b' }} />}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 'auto' }}>
                    {inc > 0 && <div className="mono" style={{ fontSize: 10.5, color: '#34d399' }}>+{formatCurrency(inc, currency, hideBalances)}</div>}
                    {exp > 0 && <div className="mono" style={{ fontSize: 10.5, color: '#c4b5fd' }}>-{formatCurrency(exp, currency, hideBalances)}</div>}
                    {!inc && !exp && dayEvents.length > 0 && <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{dayEvents.length} due</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspector */}
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ fontSize: 11.5, color: 'var(--violet-bright)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Day Inspector</div>
          <h3 style={{ margin: '4px 0 16px', fontSize: 20, fontWeight: 800 }}>
            {new Date(period.year, period.month - 1, selectedDay).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </h3>
          {selectedEvents.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
              No transactions or scheduled bills on this day.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {selectedEvents.map((ev, idx) => (
                <div key={`${ev.kind}-${ev.id}-${idx}`} style={{ padding: 13, borderRadius: 13, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{ev.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, textTransform: 'capitalize' }}>
                      {ev.kind.replace('_', ' ')} · {ev.categoryName}
                    </div>
                  </div>
                  <span className={`mono ${ev.type === 'income' ? 'text-emerald' : ev.kind === 'debt_due' ? 'text-amber' : ''}`} style={{ fontWeight: 700, fontSize: 13.5 }}>
                    {ev.type === 'income' ? '+' : '-'}{formatCurrency(ev.amount, currency, hideBalances)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
