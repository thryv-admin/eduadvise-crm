'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import DashboardOverview from './DashboardOverview';
import StudentManagement from './StudentManagement';
import ApplicationTracking from './ApplicationTracking';
import SessionManagement from './SessionManagement';
import ProfileSettings from './ProfileSettings';
import { usePopup } from './PopupProvider';
import '../styles/dashboard.css';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  role: 'ADMIN' | 'COUNSELOR' | 'STUDENT';
}

const CounselorDashboardContent: React.FC = () => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const { showWarning, showSuccess, showError } = usePopup();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      if (!token || !userData) {
        showError('Authentication Required', 'Please login to access the counselor dashboard.');
        router.push('/auth');
        return;
      }

      try {
        const parsedUser = JSON.parse(userData) as User;
        
        if (parsedUser.role !== 'COUNSELOR') {
          // Redirect to appropriate dashboard based on role
          if (parsedUser.role === 'ADMIN') {
            router.push('/admin-dashboard');
          } else if (parsedUser.role === 'STUDENT') {
            router.push('/student-dashboard');
          } else {
            showError('Access Denied', 'You do not have counselor privileges.');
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
        showError('Session Expired', 'Your session has expired. Please login again.');
        router.push('/auth');
      }
    };

    checkAuth();
  }, [router, showError]);

  const handleLogout = () => {
    showWarning(
      'Confirm Logout',
      'Are you sure you want to logout from your counselor account?',
      () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        showSuccess('Logout Successful', 'You have been logged out successfully.', () => {
          router.push('/auth');
        });
      }
    );
  };

  const renderActiveComponent = () => {
    switch (activeTab) {
      case 'overview':
        return <DashboardOverview />;
      case 'students':
        return <StudentManagement />;
      case 'applications':
        return <ApplicationTracking />;
      case 'sessions':
        return <SessionManagement />;
      case 'profile':
        return <ProfileSettings />;
      default:
        return <DashboardOverview />;
    }
  };

  if (isLoading) {
    return (
      <div className="counselor-loading-screen">
        <div className="counselor-spinner"></div>
        <p>Loading your counselor dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Router will handle redirect
  }

  return (
    <div className="counselor-dashboard">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user}
        onLogout={handleLogout}
      />
      <div className="dashboard-main">
        <div className="dashboard-content">
          {renderActiveComponent()}
        </div>
      </div>
    </div>
  );
};

export default CounselorDashboardContent;
