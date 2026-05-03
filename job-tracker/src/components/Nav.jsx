import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Briefcase, LayoutList, MessageSquare, BarChart2, Settings, ChevronRight } from 'lucide-react';
import './Nav.css';

const NAV_ITEMS = [
  { path: '/add',    label: 'Add Job',  icon: Briefcase },
  { path: '/tracker',label: 'Tracker',  icon: LayoutList },
  { path: '/answer', label: 'Answer',   icon: MessageSquare },
  { path: '/stats',  label: 'Stats',    icon: BarChart2 },
  { path: '/settings',label:'Settings', icon: Settings },
];

export default function Nav() {
  const location = useLocation();
  const current = NAV_ITEMS.find(i => location.pathname.startsWith(i.path));

  return (
    <nav className="nav">
      <div className="nav-inner">
        {/* Logo */}
        <NavLink to="/tracker" className="nav-logo">
          <span className="nav-logo-mark">◈</span>
          <span className="nav-logo-text">Slay</span>
        </NavLink>

        {/* Breadcrumb on mobile */}
        {current && (
          <div className="nav-breadcrumb">
            <ChevronRight size={14} />
            <span>{current.label}</span>
          </div>
        )}

        {/* Links */}
        <div className="nav-links">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}
