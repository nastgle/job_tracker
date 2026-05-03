import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Nav from './components/Nav';
import AddJob from './pages/AddJob';
import TrackerPage from './pages/TrackerPage';
import AnswerPage from './pages/AnswerPage';
import StatsPage from './pages/StatsPage';
import Settings from './pages/Settings';
import ApplicationDetail from './pages/ApplicationDetail';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <Nav />
      <Routes>
        <Route path="/"                  element={<Navigate to="/tracker" replace />} />
        <Route path="/add"               element={<AddJob />} />
        <Route path="/tracker"           element={<TrackerPage />} />
        <Route path="/answer"            element={<AnswerPage />} />
        <Route path="/stats"             element={<StatsPage />} />
        <Route path="/settings"          element={<Settings />} />
        <Route path="/application/:id"   element={<ApplicationDetail />} />
      </Routes>
    </BrowserRouter>
  );
}
