import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Edit2, Check, X, Download, Calendar, FileText, Loader2 } from 'lucide-react';
import { supabase, getCVUrl } from '../lib/supabase';
import { format } from 'date-fns';
import './ApplicationDetail.css';

const STATUSES = ['applied', 'assessment', 'interview', 'rejected', 'offer', 'withdrawn', 'ghosted'];

const STATUS_COLORS = {
  applied:    'status-applied',
  assessment: 'status-assessment',
  interview:  'status-interview',
  rejected:   'status-rejected',
  offer:      'status-offer',
  withdrawn:  'status-withdrawn',
  ghosted:    'status-ghosted',
};

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState({});
  const [saving, setSaving] = useState(false);
  const [cvUrl, setCvUrl] = useState(null);

  useEffect(() => {
    fetchApp();
  }, [id]);

  const fetchApp = async () => {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();

    if (!error) {
      setApp(data);
      if (data.cv_file_path) {
        try {
          const url = await getCVUrl(data.cv_file_path);
          setCvUrl(url);
        } catch {}
      }
    }
    setLoading(false);
  };

  const update = async (field, value) => {
    setSaving(true);
    const { error } = await supabase
      .from('applications')
      .update({ [field]: value })
      .eq('id', id);

    if (!error) {
      setApp(a => ({ ...a, [field]: value }));
    }
    setSaving(false);
    setEditing(e => ({ ...e, [field]: false }));
  };

  const EditableField = ({ field, label, type = 'text', options }) => {
    const [val, setVal] = useState(app[field] || '');
    const isEditing = editing[field];

    return (
      <div className="detail-field">
        <label className="detail-field-label">{label}</label>
        {isEditing ? (
          <div className="detail-field-edit">
            {type === 'select' ? (
              <select
                className="input detail-input"
                value={val}
                onChange={e => setVal(e.target.value)}
              >
                {options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : type === 'textarea' ? (
              <textarea
                className="input detail-input"
                value={val}
                onChange={e => setVal(e.target.value)}
                rows={5}
              />
            ) : type === 'datetime-local' ? (
              <input
                type="datetime-local"
                className="input detail-input"
                value={val}
                onChange={e => setVal(e.target.value)}
              />
            ) : (
              <input
                type="text"
                className="input detail-input"
                value={val}
                onChange={e => setVal(e.target.value)}
              />
            )}
            <div className="detail-field-btns">
              <button className="btn btn-primary btn-sm" onClick={() => update(field, val)}>
                <Check size={13}/> Save
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(e => ({ ...e, [field]: false }))}>
                <X size={13}/> Cancel
              </button>
            </div>
          </div>
        ) : (
          <div
            className="detail-field-value"
            onClick={() => { setVal(app[field] || ''); setEditing(e => ({ ...e, [field]: true })); }}
          >
            <span>{app[field] ? (
              type === 'datetime-local' && app[field]
                ? format(new Date(app[field]), 'dd MMM yyyy, HH:mm')
                : String(app[field])
            ) : <span className="detail-empty">Click to add…</span>}</span>
            <Edit2 size={12} className="detail-edit-icon"/>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="page detail-loading">
        <Loader2 size={24} className="spin" style={{color:'var(--teal)'}}/>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="page detail-loading">
        <p style={{color:'var(--text-muted)'}}>Application not found.</p>
        <button className="btn btn-ghost" onClick={() => navigate('/tracker')}>Back to Tracker</button>
      </div>
    );
  }

  const isAnswered = ['interview', 'assessment'].includes(app.status);

  return (
    <div className="page detail-page">
      <div className="detail-container">

        {/* Header */}
        <div className="detail-header">
          <button className="btn btn-ghost detail-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={15}/> Back
          </button>

          <div className="detail-header-main">
            <div className="detail-header-top">
              <div>
                <h1 className="detail-company">{app.company_name}</h1>
                {app.role && <p className="detail-role">{app.role}</p>}
              </div>
              <span className={`status-badge ${STATUS_COLORS[app.status] || ''}`}>
                {app.status}
              </span>
            </div>

            <div className="detail-meta">
              {app.date_applied && (
                <span><Calendar size={13}/> Applied {format(new Date(app.date_applied), 'dd MMM yyyy')}</span>
              )}
              {app.company_url && (
                <a href={app.company_url} target="_blank" rel="noreferrer">
                  <ExternalLink size={13}/> Website
                </a>
              )}
              {app.job_description_url && (
                <a href={app.job_description_url} target="_blank" rel="noreferrer">
                  <FileText size={13}/> Job Posting
                </a>
              )}
              {cvUrl && (
                <a href={cvUrl} target="_blank" rel="noreferrer" download>
                  <Download size={13}/> Download CV
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Grid */}
        <div className="detail-grid">

          {/* Left column - details */}
          <div className="detail-col">
            <div className="glass detail-section">
              <h3 className="detail-section-title">Details</h3>

              <EditableField field="status"    label="Status"    type="select" options={STATUSES} />
              <EditableField field="role"      label="Role"      />
              <EditableField field="location"  label="Location"  />
              <EditableField field="work_type" label="Work type" type="select" options={['onsite','hybrid','remote']} />
              <EditableField field="salary"    label="Salary"    />
              {app.app_type === 'open_application' ? (
                <>
                  <EditableField field="contact_email"   label="Contact email"   />
                  <EditableField field="contact_website" label="Contact website" />
                </>
              ) : (
                <EditableField field="job_description_url" label="Job description URL" />
              )}
            </div>

            {/* Scheduled call - only shown if interview or assessment */}
            {isAnswered && (
              <div className="glass detail-section detail-section--highlight">
                <h3 className="detail-section-title">
                  <span className="detail-section-dot"/> Scheduled Call
                </h3>
                <EditableField field="scheduled_call_at" label="Date & time" type="datetime-local" />
                <EditableField field="scheduled_call_notes" label="Call notes" type="textarea" />
              </div>
            )}
          </div>

          {/* Right column - notes */}
          <div className="detail-col">
            <div className="glass detail-section">
              <h3 className="detail-section-title">Notes</h3>
              <EditableField field="notes" label="Application notes" type="textarea" />
            </div>

            <div className="glass detail-section">
              <h3 className="detail-section-title">Interview Prep</h3>
              <p className="detail-section-desc">Use this space to prepare for your interview — questions to ask, research, key points.</p>
              <EditableField field="interview_prep" label="Prep notes" type="textarea" />
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
