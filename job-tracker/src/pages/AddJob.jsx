import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw, SkipForward, Sparkles, Loader2, Check, AlertCircle, Upload, X } from 'lucide-react';
import { supabase, uploadCV } from '../lib/supabase';
import { autofillFromUrl, hasApiKey } from '../lib/ai';
import './AddJob.css';

const WORK_TYPES = ['onsite', 'hybrid', 'remote'];

export default function AddJob() {
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [data, setData] = useState({});
  const [step, setStep] = useState(0);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState([]); // visible summary at top
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiDone, setAiDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cvFile, setCvFile] = useState(null);
  const [inputVal, setInputVal] = useState('');

  // --- Step definitions ---
  // Each step: { id, label, type, options?, optional?, branch? }
  const getSteps = (d) => {
    const base = [
      { id: 'company_name',   label: 'Company name',               type: 'text',   placeholder: 'e.g. Spotify' },
      { id: 'app_type',       label: 'Application type',           type: 'choice', options: [
        { value: 'open_application', label: 'Open Application' },
        { value: 'job_description',  label: 'Job Description' },
      ]},
    ];

    const openAppBranch = [
      { id: 'contact_email',   label: 'Contact email',    type: 'text', placeholder: 'recruiter@company.com', optional: true },
      { id: 'contact_website', label: 'Contact website',  type: 'text', placeholder: 'https://...', optional: true },
      { id: 'location',        label: 'Location',         type: 'text', placeholder: 'Amsterdam, NL', optional: true },
    ];

    const jdBranch = [
      { id: 'job_description_url', label: 'Job description URL', type: 'text', placeholder: 'https://...', optional: true },
      { id: 'cv_file',             label: 'CV / Resume (PDF)',   type: 'file', optional: true },
    ];

    const shared = [
      { id: 'role',      label: 'Role / Position', type: 'text',   placeholder: 'e.g. Product Designer', optional: true },
      { id: 'work_type', label: 'Work type',        type: 'choice', optional: true, options: WORK_TYPES.map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) })) },
      { id: 'salary',    label: 'Salary range',     type: 'text',   placeholder: 'e.g. €60-75k', optional: true },
      { id: 'notes',     label: 'Notes',            type: 'textarea', placeholder: 'Anything to remember...', optional: true },
      { id: '__save',    label: 'Save application', type: 'confirm' },
    ];

    if (!d.app_type) return [...base];
    if (d.app_type === 'open_application') return [...base, ...openAppBranch, ...shared];
    return [...base, ...jdBranch, ...shared];
  };

  const steps = getSteps(data);
  const currentStep = steps[step];

  useEffect(() => {
    if (inputRef.current && currentStep?.type === 'text') {
      inputRef.current.focus();
    }
  }, [step, currentStep]);

  // Pre-fill input if data already exists for this step (from AI autofill)
  useEffect(() => {
    if (currentStep && data[currentStep.id] !== undefined) {
      setInputVal(data[currentStep.id] || '');
    } else {
      setInputVal('');
    }
  }, [step]);

  const pushSummary = (id, value) => {
    if (!value || id === '__save') return;
    const label = steps.find(s => s.id === id)?.label || id;
    setSummary(prev => {
      const filtered = prev.filter(s => s.id !== id);
      return [...filtered, { id, label, value }];
    });
  };

  const advance = (id, value) => {
    setHistory(h => [...h, { step, data: { ...data } }]);
    const newData = { ...data, [id]: value };
    setData(newData);
    pushSummary(id, value);

    // Rebuild steps with new data to get next step
    const newSteps = getSteps(newData);
    setStep(s => Math.min(s + 1, newSteps.length - 1));
    setInputVal('');
  };

  const goBack = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    setData(prev.data);
    setStep(prev.step);
    // Remove last summary item for the step we're going back from
    setSummary(s => s.filter(item => item.id !== currentStep?.id));
  };

  const skip = () => {
    if (!currentStep?.optional) return;
    advance(currentStep.id, null);
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!inputVal.trim() && !currentStep.optional) return;
    advance(currentStep.id, inputVal.trim() || null);
  };

  const handleChoice = (value) => {
    advance(currentStep.id, value);
  };

  // AI autofill from company URL
  const handleAiAutofill = async (url) => {
    if (!url || !url.startsWith('http')) return;
    if (!hasApiKey()) {
      setAiError('Add your Anthropic API key in Settings first.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    try {
      const result = await autofillFromUrl(url);
      // Merge result into data
      const merged = {
        company_name: result.company_name || data.company_name,
        company_url: result.company_url || url,
        role: result.role || data.role,
        location: result.location || data.location,
        work_type: result.work_type || data.work_type,
        salary: result.salary || data.salary,
        app_type: result.app_type || data.app_type || 'job_description',
        job_description_url: result.job_description_url || data.job_description_url,
      };
      setData(d => ({ ...d, ...merged }));
      setAiDone(true);
      // Update summary
      Object.entries(merged).forEach(([k, v]) => {
        if (v) pushSummary(k, v);
      });
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Create application row first
      const { data: newApp, error } = await supabase
        .from('applications')
        .insert([{
          company_name: data.company_name,
          company_url: data.company_url,
          role: data.role,
          location: data.location,
          work_type: data.work_type,
          salary: data.salary,
          app_type: data.app_type || 'job_description',
          job_description_url: data.job_description_url,
          contact_email: data.contact_email,
          contact_website: data.contact_website,
          notes: data.notes,
          status: 'applied',
          date_applied: new Date().toISOString().split('T')[0],
          autofilled: aiDone,
        }])
        .select()
        .single();

      if (error) throw error;

      // Upload CV if present
      if (cvFile && newApp.id) {
        try {
          const { path, name } = await uploadCV(cvFile, newApp.id);
          await supabase
            .from('applications')
            .update({ cv_file_path: path, cv_file_name: name })
            .eq('id', newApp.id);
        } catch (cvErr) {
          console.error('CV upload failed:', cvErr);
        }
      }

      navigate(`/application/${newApp.id}`);
    } catch (err) {
      alert('Save failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page addjob-page">
      <div className="addjob-container">

        {/* Summary strip */}
        {summary.length > 0 && (
          <div className="addjob-summary">
            {summary.slice(-4).map((s) => (
              <div key={s.id} className="addjob-summary-item">
                <span className="addjob-summary-label">{s.label}</span>
                <span className="addjob-summary-value">{String(s.value)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Form card */}
        <div className="addjob-card glass">

          {/* Step indicator */}
          <div className="addjob-steps-bar">
            {steps.map((s, i) => (
              <div
                key={s.id}
                className={`addjob-step-dot ${i < step ? 'done' : ''} ${i === step ? 'active' : ''}`}
              />
            ))}
          </div>

          {/* Step content */}
          <div className="addjob-step-content" key={step}>

            {currentStep?.type === 'text' && (
              <form onSubmit={handleTextSubmit} className="addjob-text-step">
                <label className="addjob-step-label">
                  {currentStep.label}
                  {currentStep.optional && <span className="addjob-optional">optional</span>}
                </label>

                <input
                  ref={inputRef}
                  className="input addjob-main-input"
                  placeholder={currentStep.placeholder}
                  value={inputVal}
                  onChange={e => setInputVal(e.target.value)}
                />

                {/* AI autofill hint on first step */}
                {step === 0 && (
                  <div className="addjob-ai-hint">
                    <span>Or paste a link and let AI fill everything</span>
                    <div className="addjob-ai-row">
                      <input
                        className="input addjob-ai-input"
                        placeholder="https://company.com or job posting URL"
                        onBlur={e => { if(e.target.value) handleAiAutofill(e.target.value); }}
                        onKeyDown={e => { if(e.key === 'Enter') { e.preventDefault(); handleAiAutofill(e.target.value); }}}
                      />
                      {aiLoading && <Loader2 size={18} className="spin" />}
                      {aiDone && <Check size={18} style={{color:'var(--teal)'}} />}
                    </div>
                    {aiError && <p className="addjob-ai-error"><AlertCircle size={13}/> {aiError}</p>}
                    {aiDone && <p className="addjob-ai-done"><Check size={13}/> AI filled in the details — review each step</p>}
                  </div>
                )}

                <div className="addjob-actions">
                  <button type="submit" className="btn btn-primary">
                    Continue <ArrowRight size={15}/>
                  </button>
                </div>
              </form>
            )}

            {currentStep?.type === 'textarea' && (
              <form onSubmit={handleTextSubmit} className="addjob-text-step">
                <label className="addjob-step-label">
                  {currentStep.label}
                  {currentStep.optional && <span className="addjob-optional">optional</span>}
                </label>
                <textarea
                  ref={inputRef}
                  className="input addjob-main-input"
                  placeholder={currentStep.placeholder}
                  value={inputVal}
                  onChange={e => setInputVal(e.target.value)}
                  rows={4}
                />
                <div className="addjob-actions">
                  <button type="submit" className="btn btn-primary">Continue <ArrowRight size={15}/></button>
                </div>
              </form>
            )}

            {currentStep?.type === 'choice' && (
              <div className="addjob-choice-step">
                <label className="addjob-step-label">
                  {currentStep.label}
                  {currentStep.optional && <span className="addjob-optional">optional</span>}
                </label>
                <div className="addjob-choices">
                  {currentStep.options.map(opt => (
                    <button
                      key={opt.value}
                      className={`addjob-choice-btn ${data[currentStep.id] === opt.value ? 'selected' : ''}`}
                      onClick={() => handleChoice(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStep?.type === 'file' && (
              <div className="addjob-text-step">
                <label className="addjob-step-label">
                  {currentStep.label}
                  {currentStep.optional && <span className="addjob-optional">optional</span>}
                </label>

                {!cvFile ? (
                  <label className="addjob-file-zone">
                    <Upload size={24} />
                    <span>Drop PDF here or click to browse</span>
                    <input
                      type="file"
                      accept=".pdf"
                      style={{display:'none'}}
                      onChange={e => setCvFile(e.target.files[0])}
                    />
                  </label>
                ) : (
                  <div className="addjob-file-chosen">
                    <Check size={16} style={{color:'var(--teal)'}}/>
                    <span>{cvFile.name}</span>
                    <button className="btn-icon" onClick={() => setCvFile(null)}><X size={14}/></button>
                  </div>
                )}

                <div className="addjob-actions">
                  <button className="btn btn-primary" onClick={() => advance(currentStep.id, cvFile?.name || null)}>
                    Continue <ArrowRight size={15}/>
                  </button>
                </div>
              </div>
            )}

            {currentStep?.type === 'confirm' && (
              <div className="addjob-confirm-step">
                <div className="addjob-confirm-icon">◈</div>
                <h2 className="addjob-confirm-title">Ready to save</h2>
                <p className="addjob-confirm-sub">Review your entries above, then save.</p>
                <div className="addjob-summary-full">
                  {Object.entries(data).filter(([,v]) => v).map(([k,v]) => (
                    <div key={k} className="addjob-confirm-row">
                      <span>{k.replace(/_/g,' ')}</span>
                      <span>{String(v)}</span>
                    </div>
                  ))}
                </div>
                <button
                  className="btn btn-primary addjob-save-btn"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? <><Loader2 size={15} className="spin"/> Saving…</> : <><Check size={15}/> Save Application</>}
                </button>
              </div>
            )}

          </div>

          {/* Nav buttons */}
          {currentStep?.type !== 'confirm' && (
            <div className="addjob-nav-btns">
              <button
                className="btn btn-ghost"
                onClick={goBack}
                disabled={history.length === 0}
              >
                <RotateCcw size={14}/> Back
              </button>
              {currentStep?.optional && (
                <button className="btn btn-ghost" onClick={skip}>
                  Skip <SkipForward size={14}/>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
