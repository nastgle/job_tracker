import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ExternalLink, ChevronUp, ChevronDown, Plus } from 'lucide-react';
import { supabase, autoGhostOldApplications } from '../lib/supabase';
import { format } from 'date-fns';
import './Tracker.css';

const ALL_COLUMNS = [
  { id: 'number',     label: '#',           always: true },
  { id: 'date_applied', label: 'Date',      always: true },
  { id: 'company_name', label: 'Company',   always: true },
  { id: 'status',     label: 'Status',      always: true },
  { id: 'role',       label: 'Role',        toggleable: true },
  { id: 'location',   label: 'Location',    toggleable: true },
  { id: 'work_type',  label: 'Work type',   toggleable: true },
  { id: 'salary',     label: 'Salary',      toggleable: true },
  { id: 'app_type',   label: 'Type',        toggleable: true },
];

const STATUS_COLORS = {
  applied:    'status-applied',
  assessment: 'status-assessment',
  interview:  'status-interview',
  rejected:   'status-rejected',
  offer:      'status-offer',
  withdrawn:  'status-withdrawn',
  ghosted:    'status-ghosted',
};

export default function Tracker({ filterStatuses = null }) {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCols, setVisibleCols] = useState(['role']);
  const [sort, setSort] = useState({ col: 'date_applied', dir: 'desc' });
  const [colMenu, setColMenu] = useState(false);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    await autoGhostOldApplications();

    let q = supabase
      .from('applications')
      .select('*')
      .order(sort.col === 'number' ? 'created_at' : sort.col, { ascending: sort.dir === 'asc' });

    if (filterStatuses) {
      q = q.in('status', filterStatuses);
    }

    const { data, error } = await q;
    if (!error) setApps(data || []);
    setLoading(false);
  }, [sort, filterStatuses]);

  useEffect(() => { fetchApps(); }, [fetchApps]);

  const toggleCol = (id) => {
    setVisibleCols(c =>
      c.includes(id) ? c.filter(x => x !== id) : [...c, id]
    );
  };

  const handleSort = (col) => {
    setSort(s => s.col === col
      ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' }
      : { col, dir: 'asc' }
    );
  };

  const activeCols = ALL_COLUMNS.filter(
    c => c.always || visibleCols.includes(c.id)
  );

  const renderCell = (col, app, idx) => {
    switch (col.id) {
      case 'number':
        return <span className="tracker-num">#{idx + 1}</span>;
      case 'date_applied':
        return app.date_applied
          ? format(new Date(app.date_applied), 'dd MMM yy')
          : '—';
      case 'company_name':
        return (
          <div className="tracker-company">
            <span>{app.company_name}</span>
            {app.company_url && (
              <a
                href={app.company_url}
                target="_blank"
                rel="noreferrer"
                onClick={e => e.stopPropagation()}
                className="tracker-ext-link"
              >
                <ExternalLink size={12}/>
              </a>
            )}
          </div>
        );
      case 'status':
        return (
          <span className={`status-badge ${STATUS_COLORS[app.status] || ''}`}>
            {app.status}
          </span>
        );
      case 'work_type':
        return app.work_type
          ? <span className="tracker-tag">{app.work_type}</span>
          : '—';
      case 'app_type':
        return app.app_type === 'open_application'
          ? <span className="tracker-tag tracker-tag--blue">Open app</span>
          : <span className="tracker-tag">JD</span>;
      default:
        return app[col.id] || '—';
    }
  };

  return (
    <div className="tracker-wrap">
      {/* Toolbar */}
      <div className="tracker-toolbar">
        <div className="tracker-count">
          {apps.length} application{apps.length !== 1 ? 's' : ''}
        </div>

        <div className="tracker-toolbar-right">
          {/* Column toggle */}
          <div className="col-toggle-wrap">
            <button
              className="btn btn-ghost tracker-col-btn"
              onClick={() => setColMenu(m => !m)}
            >
              <Eye size={15}/> Columns
            </button>
            {colMenu && (
              <div className="col-menu glass">
                {ALL_COLUMNS.filter(c => c.toggleable).map(c => (
                  <label key={c.id} className="col-menu-item">
                    <input
                      type="checkbox"
                      checked={visibleCols.includes(c.id)}
                      onChange={() => toggleCol(c.id)}
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            className="btn btn-primary"
            onClick={() => navigate('/add')}
          >
            <Plus size={15}/> Add Job
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="tracker-table-wrap">
        {loading ? (
          <div className="tracker-loading">Loading…</div>
        ) : apps.length === 0 ? (
          <div className="tracker-empty">
            <div className="tracker-empty-icon">◈</div>
            <p>No applications yet.</p>
            <button className="btn btn-primary" onClick={() => navigate('/add')}>
              <Plus size={15}/> Add your first
            </button>
          </div>
        ) : (
          <table className="tracker-table">
            <thead>
              <tr>
                {activeCols.map(col => (
                  <th
                    key={col.id}
                    onClick={() => !['number','status','work_type','app_type'].includes(col.id) && handleSort(col.id)}
                    className={col.id !== 'number' && !['status','work_type','app_type'].includes(col.id) ? 'sortable' : ''}
                  >
                    {col.label}
                    {sort.col === col.id && (
                      sort.dir === 'asc'
                        ? <ChevronUp size={12}/>
                        : <ChevronDown size={12}/>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {apps.map((app, idx) => (
                <tr
                  key={app.id}
                  onClick={() => navigate(`/application/${app.id}`)}
                  className="tracker-row"
                >
                  {activeCols.map(col => (
                    <td key={col.id}>{renderCell(col, app, idx)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
