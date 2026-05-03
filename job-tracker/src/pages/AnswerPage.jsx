import React from 'react';
import Tracker from './Tracker';
import './Answer.css';

export default function AnswerPage() {
  return (
    <div className="page">
      <div className="answer-header">
        <div className="answer-header-inner">
          <div className="answer-badge">Active</div>
          <h1 className="answer-title">Answers</h1>
          <p className="answer-sub">Applications in Interview or Assessment stage</p>
        </div>
      </div>
      <Tracker filterStatuses={['interview', 'assessment']} />
    </div>
  );
}
