'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardOverview from './components/DashboardOverview';
import UserManagement from './components/UserManagement';
import ContentManagement from './components/ContentManagement';
import ApplicationManagement from './components/ApplicationManagement';
import SystemSettings from './components/SystemSettings';
import Sidebar from './components/Sidebar';
import { PopupProvider, usePopup } from './components/PopupProvider';
import './styles/admin-dashboard.css';

interface User {
  id: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'COUNSELOR' | 'STUDENT';
}

export default function AdminDashboard() {
  return (
    <PopupProvider>
      <AdminDashboardContent />
    </PopupProvider>
  );
}

function AdminDashboardContent() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('overview');
  const { showWarning, showSuccess } = usePopup();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      if (!token || !userData) {
        router.push('/auth');
        return;
      }

      try {
        const parsedUser = JSON.parse(userData) as User;
        
        if (parsedUser.role !== 'ADMIN') {
          // Redirect to appropriate dashboard based on role
          if (parsedUser.role === 'STUDENT') {
            router.push('/student-dashboard');
          } else if (parsedUser.role === 'COUNSELOR') {
            router.push('/counselor-dashboard');
          } else {
            router.push('/auth');
          }
          return;
        }

        setUser(parsedUser);
        setIsLoading(false);
      } catch (error) {
        console.error('Auth error:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/auth');
      }
    };

    checkAuth();
  }, [router]);

  const handleLogout = () => {
    showWarning(
      'Confirm Logout',
      'Are you sure you want to logout from your admin account?',
      () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        showSuccess('Logout Successful', 'You have been logged out successfully.', () => {
          router.push('/auth');
        });
      }
    );
  };

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'overview':
        return <DashboardOverview onSectionChange={setActiveSection} />;
      case 'users':
        return <UserManagement />;
      case 'applications':
        return <ApplicationManagement />;
      case 'content':
        return <ContentManagement />;
      case 'settings':
        return <SystemSettings />;
      default:
        return <DashboardOverview />;
    }
  };

  if (isLoading) {
    return (
      <div className="admin-loading">
        <div className="loading-spinner"></div>
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <header className="admin-header">
        <div className="admin-header-content">
          <div className="admin-header-left">
            <h1>EduAdvise Admin</h1>
          </div>
          <div className="admin-header-right">
          </div>
        </div>
      </header>
      {/* Main Content */}
      <div className="admin-main">
        <Sidebar 
          activeSection={activeSection} 
          onSectionChange={setActiveSection}
          onLogout={handleLogout}
        />
        <main className="admin-content">
          {renderActiveSection()}
        </main>
      </div>
    </div>
  );
}
