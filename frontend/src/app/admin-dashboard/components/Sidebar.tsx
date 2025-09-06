'use client';

import React from 'react';
import '../styles/sidebar.css';

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  onLogout?: () => void;
}

interface SidebarItem {
  id: string;
  label: string;
  icon: string;
  description: string;
}

const sidebarItems: SidebarItem[] = [
  {
    id: 'overview',
    label: 'Dashboard Overview',
    icon: '📊',
    description: ''
  },
  {
    id: 'users',
    label: 'User Management',
    icon: '👥',
    description: ''
  },
  {
    id: 'applications',
    label: 'Applications',
    icon: '📋',
    description: ''
  },
  {
    id: 'content',
    label: 'Content Management',
    icon: '🔧',
    description: ''
  },
  {
    id: 'settings',
    label: 'System Settings',
    icon: '⚙️',
    description: ''
  }
];

export default function Sidebar({ activeSection, onSectionChange, onLogout }: SidebarProps) {
  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/auth';
    }
  };

  return (
    <aside className="admin-sidebar">
      <nav className="sidebar-nav">
        <ul className="sidebar-menu">
          {sidebarItems.map((item) => (
            <li key={item.id}>
              <button
                className={`sidebar-item ${activeSection === item.id ? 'active' : ''}`}
                onClick={() => onSectionChange(item.id)}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span className="sidebar-label">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
        
        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            <svg className="logout-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </nav>
    </aside>
  );
}
