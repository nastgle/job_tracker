import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { subDays, subMonths, isAfter, parseISO } from 'date-fns';
import './Stats.css';

const PERIODS = [
  { label: 'All time', value: 'all' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 3 months', value: '3m' },
  { label: 'Last 6 months', value: '6m' },
];

function filterByPeriod(apps, period) {
  if (period === 'all') return apps;
  const now = new Date();
  const cutoff = period === '30d'
    ? subDays(now, 30)
    : period === '3m'
    ? subMonths(now, 3)
    : subMonths(now, 6);

  return apps.filter(a => a.date_applied && isAfter(parseISO(a.date_applied), cutoff));
}

export default function StatsPage() {
  const [apps, setApps] = useState([]);
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('applications').select('*').then(({ data }) => {
      setApps(data || []);
      setLoading(false);
    });
  }, []);

  const filtered = filterByPeriod(apps, period);
  const total     = filtered.length;
  const answered  = filtered.filter(a => ['assessment','interview','offer'].includes(a.status)).length;
  const rejected  = filtered.filter(a => a.status === 'rejected').length;
  const offers    = filtered.filter(a => a.status === 'offer').length;
  const ghosted   = filtered.filter(a => a.status === 'ghosted').length;
  const interviews = filtered.filter(a => a.status === 'interview').length;
  const responseRate = total > 0 ? Math.round((answered / total) * 100) : 0;

  const statuses = ['applied','assessment','interview','rejected','offer','withdrawn','ghosted'];
  const statusCounts = statuses.map(s => ({
    status: s,
    count: filtered.filter(a => a.status === s).length,
  })).filter(s => s.count > 0);

  const maxCount = Math.max(...statusCounts.map(s => s.count), 1);

  return (
    <div className="page stats-page">
      <div className="stats-container">

        <div className="stats-header">
          <h1 className="stats-title">Stats</h1>
          <div className="stats-period-tabs">
            {PERIODS.map(p => (
              <button
                key={p.value}
                className={`stats-period-tab ${period === p.value ? 'active' : ''}`}
                onClick={() => setPeriod(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="stats-loading">Loading…</div>
        ) : (
          <>
            {/* Primary KPIs */}
            <div className="stats-kpis">
              <div className="stats-kpi glass">
                <div className="stats-kpi-num">{total}</div>
                <div className="stats-kpi-label">Applications</div>
              </div>
              <div className="stats-kpi glass">
                <div className="stats-kpi-num stats-kpi-num--teal">{answered}</div>
                <div className="stats-kpi-label">Answered</div>
              </div>
              <div className="stats-kpi glass">
                <div className="stats-kpi-num stats-kpi-num--rose">{rejected}</div>
                <div className="stats-kpi-label">Rejected</div>
              </div>
              <div className="stats-kpi glass">
                <div className="stats-kpi-num stats-kpi-num--amber">{responseRate}%</div>
                <div className="stats-kpi-label">Response rate</div>
              </div>
            </div>

            {/* Secondary KPIs */}
            <div className="stats-secondary">
              {[
                { label: 'Interviews', val: interviews, color: 'var(--teal)' },
                { label: 'Offers', val: offers, color: 'var(--emerald)' },
                { label: 'Ghosted', val: ghosted, color: 'var(--status-ghosted)' },
              ].map(({ label, val, color }) => (
                <div key={label} className="stats-secondary-item glass">
                  <span style={{ color }} className="stats-secondary-num">{val}</span>
                  <span className="stats-secondary-label">{label}</span>
                </div>
              ))}
            </div>

            {/* Response rate visual */}
            <div className="glass stats-rate-card">
              <h3 className="stats-section-title">Response rate</h3>
              <div className="stats-rate-bar-wrap">
                <div className="stats-rate-bar">
                  <div
                    className="stats-rate-fill"
                    style={{ width: `${responseRate}%` }}
                  />
                </div>
                <span className="stats-rate-pct">{responseRate}%</span>
              </div>
              <p className="stats-rate-desc">
                {answered} out of {total} applications received a response
              </p>
            </div>

            {/* Status breakdown */}
            {statusCounts.length > 0 && (
              <div className="glass stats-breakdown">
                <h3 className="stats-section-title">Breakdown by status</h3>
                <div className="stats-bars">
                  {statusCounts.map(({ status, count }) => (
                    <div key={status} className="stats-bar-row">
                      <span className={`stats-bar-label status-badge ${`status-${status}`}`}>{status}</span>
                      <div className="stats-bar-track">
                        <div
                          className="stats-bar-fill"
                          style={{
                            width: `${(count / maxCount) * 100}%`,
                            background: getStatusColor(status),
                          }}
                        />
                      </div>
                      <span className="stats-bar-count">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function getStatusColor(status) {
  const map = {
    applied:    'var(--navy-300)',
    assessment: 'var(--amber)',
    interview:  'var(--teal)',
    rejected:   'var(--rose)',
    offer:      'var(--emerald)',
    withdrawn:  '#888',
    ghosted:    '#555',
  };
  return map[status] || 'var(--navy-400)';
}
