'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from './DashboardLayout';
import StatisticsOverview from './StatisticsOverview';
import ProfileManagement from './ProfileManagement';
import ApplicationsManagement from './ApplicationsManagement';
import CounselingSession from './CounselingSession';
import RecentActivities from './RecentActivities';
import { usePopup } from './PopupProvider';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  role: 'ADMIN' | 'COUNSELOR' | 'STUDENT';
}

const StudentDashboardContent: React.FC = () => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeComponent, setActiveComponent] = useState('overview');
  const { showWarning, showSuccess } = usePopup();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token'); // Use consistent 'token' key only
      const userData = localStorage.getItem('user');
      
      if (!token || !userData) {
        router.push('/auth');
        return;
      }

      try {
        const parsedUser = JSON.parse(userData) as User;
        
        if (parsedUser.role !== 'STUDENT') {
          // Redirect to appropriate dashboard based on role
          if (parsedUser.role === 'ADMIN') {
            router.push('/admin-dashboard');
          } else if (parsedUser.role === 'COUNSELOR') {
            router.push('/counselor-dashboard');
          } else {
            router.push('/auth'); // Unknown role
          }
          return;
        }

        setUser(parsedUser);
        setIsLoading(false);
      } catch (error) {
        console.error('Auth error:', error);
        localStorage.removeItem('token'); // Use consistent 'token' key only
        localStorage.removeItem('user');
        router.push('/auth');
      }
    };

    checkAuth();
  }, [router]);

  const handleLogout = () => {
    showWarning(
      'Confirm Logout',
      'Are you sure you want to logout from your account?',
      () => {
        localStorage.removeItem('token'); // Use consistent 'token' key only
        localStorage.removeItem('user');
        showSuccess('Logout Successful', 'You have been logged out successfully.', () => {
          router.push('/auth');
        });
      }
    );
  };

  const handleNavigation = (component: string) => {
    setActiveComponent(component);
  };

  if (isLoading) {
    return (
      <div className="student-loading-screen">
        <div className="student-spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Router will handle redirect
  }

  const renderActiveComponent = () => {
    switch (activeComponent) {
      case 'overview':
        return <StatisticsOverview />;
      case 'profile':
        return <ProfileManagement />;
      case 'applications':
        return <ApplicationsManagement />;
      case 'sessions':
        return <CounselingSession />;
      case 'activities':
        return <RecentActivities />;
      default:
        return <StatisticsOverview />;
    }
  };

  return (
    <DashboardLayout
      user={user}
      activeComponent={activeComponent}
      onNavigate={handleNavigation}
      onLogout={handleLogout}
    >
      {renderActiveComponent()}
    </DashboardLayout>
  );
};

export default StudentDashboardContent;
