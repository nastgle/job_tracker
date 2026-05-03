import React, { useState } from 'react';
import { Key, Check, Eye, EyeOff } from 'lucide-react';
import { getApiKey, setApiKey } from '../lib/ai';
import './Settings.css';

export default function Settings() {
  const [key, setKey] = useState(getApiKey());
  const [saved, setSaved] = useState(false);
  const [show, setShow] = useState(false);

  const handleSave = () => {
    setApiKey(key.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="page settings-page">
      <div className="settings-container">
        <h1 className="settings-title">Settings</h1>

        <div className="glass settings-card">
          <div className="settings-section-header">
            <Key size={18} style={{color:'var(--teal)'}}/>
            <div>
              <h2 className="settings-card-title">Anthropic API Key</h2>
              <p className="settings-card-desc">
                Used for AI-powered autofill when you paste a company or job URL.<br/>
                Your key is stored only in your browser's local storage and sent directly to Anthropic.
                <br/><br/>
                Get your key at <a href="https://console.anthropic.com" target="_blank" rel="noreferrer">console.anthropic.com</a>
              </p>
            </div>
          </div>

          <div className="settings-input-row">
            <div style={{position:'relative', flex:1}}>
              <input
                className="input"
                type={show ? 'text' : 'password'}
                placeholder="sk-ant-..."
                value={key}
                onChange={e => setKey(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSave()}
              />
              <button
                className="settings-eye"
                onClick={() => setShow(s => !s)}
                type="button"
              >
                {show ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
            <button className="btn btn-primary" onClick={handleSave}>
              {saved ? <><Check size={15}/> Saved</> : 'Save key'}
            </button>
          </div>

          {key && (
            <p className="settings-key-hint">
              ✓ Key is set ({key.slice(0,12)}…)
            </p>
          )}
        </div>

        <div className="glass settings-card">
          <h2 className="settings-card-title">About</h2>
          <p className="settings-card-desc">
            <strong style={{color:'var(--text-primary)'}}>MASSIVE SLAY</strong> — your personal job application tracker.<br/>
            Data is stored in your Supabase database.
            CVs are stored in Supabase Storage.
          </p>
        </div>
      </div>
    </div>
  );
}
