'use client';

import { useEffect, useState } from 'react';
import { studentAPI } from '../../../lib/api';

// TypeScript interfaces for dashboard data
interface DashboardStats {
  totalApplications: number;
  acceptedApplications: number;
  pendingApplications: number;
  completedSessions: number;
}

interface StudentProfile {
  id: string;
  userId: string;
  completionPercentage?: number;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
  };
}

interface Application {
  id: string;
  university: string;
  course: string;
  deadline: string;
  createdAt: string;
  status: {
    name: string;
    slug: string;
    color?: string;
  };
}

interface CounselingSession {
  id: string;
  scheduledAt: string;
  duration: number;
  status: string;
  counselor: {
    firstName: string;
    lastName: string;
  };
}

interface DashboardData {
  profile: StudentProfile | null;
  applications: Application[];
  assignedCounselor: any;
  upcomingSessions: CounselingSession[];
  recentActivities: any[];
  stats: DashboardStats;
}

export default function StatisticsOverview() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await studentAPI.getDashboard();
        
        if (response.error) {
          setError(response.error);
          return;
        }

        
        setDashboardData(response as DashboardData);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Calculate profile completion percentage
  const getProfileCompletion = (): number => {
    if (!dashboardData?.profile) return 0;
    return dashboardData.profile.completionPercentage || 75; // Default fallback
  };

  // Calculate active applications (not completed/rejected)
  const getActiveApplications = (): number => {
    if (!dashboardData?.applications) return 0;
    return dashboardData.applications.filter(app => {
      // Safely check if status exists and has a slug
      if (!app.status || !app.status.slug) return true; // Consider apps without status as active
      return !['accepted', 'rejected', 'cancelled'].includes(app.status.slug);
    }).length;
  };

  // Helper function to safely get status slug
  const getStatusSlug = (app: Application): string => {
    return app.status?.slug || 'pending';
  };

  // Helper function to safely get status name
  const getStatusName = (app: Application): string => {
    return app.status?.name || 'Pending';
  };

  // Get user's name
  const getUserName = (): string => {
    if (!dashboardData?.profile?.user) return 'Student';
    const { firstName, lastName } = dashboardData.profile.user;
    return `${firstName} ${lastName}`;
  };

  if (loading) {
    return (
      <div>
        <div className="content-header">
          <h1 className="content-title">Dashboard Overview</h1>
          <p className="content-subtitle">Loading your dashboard...</p>
        </div>
        
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '24px', marginBottom: '16px' }}>⏳</div>
          <p style={{ color: 'var(--gray-600)' }}>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="content-header">
        <h1 className="content-title">Dashboard Overview</h1>
        <p className="content-subtitle">
          Welcome back, {getUserName()}! Here's an overview of your academic journey.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{ 
          backgroundColor: '#fef2f2', 
          border: '1px solid #fecaca', 
          borderRadius: '8px', 
          padding: '12px 16px',
          marginBottom: '20px',
          color: '#dc2626'
        }}>
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stats-card">
          <div className="stats-value">{dashboardData?.stats?.totalApplications || 0}</div>
          <div className="stats-label">Total Applications</div>
        </div>

        <div className="stats-card">
          <div className="stats-value">{getActiveApplications()}</div>
          <div className="stats-label">Active Applications</div>
        </div>

        <div className="stats-card">
          <div className="stats-value">{dashboardData?.stats?.completedSessions || 0}</div>
          <div className="stats-label">Completed Sessions</div>
        </div>

        <div className="stats-card">
          <div className="stats-value">{getProfileCompletion()}%</div>
          <div className="stats-label">Profile Complete</div>
        </div>

        <div className="stats-card">
          <div className="stats-value">{dashboardData?.upcomingSessions?.length || 0}</div>
          <div className="stats-label">Upcoming Sessions</div>
        </div>

        <div className="stats-card">
          <div className="stats-value">{dashboardData?.stats?.acceptedApplications || 0}</div>
          <div className="stats-label">Accepted Applications</div>
        </div>
      </div>      {/* Quick Actions */}
      <div className="component-card">
        <div className="card-header">
          <h2 className="card-title">
            <svg className="card-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Quick Actions
          </h2>
        </div>
        
        <div className="stats-grid">
          <div className="stats-card" style={{ cursor: 'pointer' }}>
            <svg className="card-icon" style={{ margin: '0 auto 16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <div className="stats-label">Create New Application</div>
          </div>

          <div className="stats-card" style={{ cursor: 'pointer' }}>
            <svg className="card-icon" style={{ margin: '0 auto 16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2z" />
            </svg>
            <div className="stats-label">Schedule Session</div>
          </div>

          <div className="stats-card" style={{ cursor: 'pointer' }}>
            <svg className="card-icon" style={{ margin: '0 auto 16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <div className="stats-label">Upload Documents</div>
          </div>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="component-card">
        <div className="card-header">
          <h2 className="card-title">
            <svg className="card-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Recent Applications
          </h2>
        </div>

        {dashboardData?.applications && dashboardData.applications.length > 0 ? (
          <div className="space-y-4">
            {dashboardData.applications.map((app) => {
              const isRecent = new Date(app.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
              const deadlineDate = new Date(app.deadline);
              const isDeadlineClose = deadlineDate > new Date() && deadlineDate < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
              
              return (
                <div key={app.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${
                      getStatusSlug(app) === 'accepted' ? 'bg-green-100' :
                      getStatusSlug(app) === 'under_review' ? 'bg-yellow-100' :
                      getStatusSlug(app) === 'rejected' ? 'bg-red-100' :
                      'bg-purple-100'
                    }`}>
                      <svg className={`w-5 h-5 ${
                        getStatusSlug(app) === 'accepted' ? 'text-green-600' :
                        getStatusSlug(app) === 'under_review' ? 'text-yellow-600' :
                        getStatusSlug(app) === 'rejected' ? 'text-red-600' :
                        'text-purple-600'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {getStatusSlug(app) === 'accepted' ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        ) : getStatusSlug(app) === 'rejected' ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        )}
                      </svg>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">
                        {app.university} - {app.course}
                      </div>
                      <div className="text-sm text-gray-500">
                        {isRecent && <span className="text-blue-600">New • </span>}
                        Deadline: {new Date(app.deadline).toLocaleDateString()}
                        {isDeadlineClose && <span className="text-orange-600"> • Due Soon</span>}
                      </div>
                    </div>
                  </div>
                  <span className={`status-badge ${
                    getStatusSlug(app) === 'accepted' ? 'status-completed' :
                    getStatusSlug(app) === 'under_review' ? 'status-pending' :
                    getStatusSlug(app) === 'rejected' ? 'status-cancelled' :
                    'status-active'
                  }`}>
                    {getStatusName(app)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <svg 
              style={{ width: '48px', height: '48px', color: 'var(--gray-400)', margin: '0 auto 16px' }}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px', color: 'var(--gray-700)' }}>
              No Applications Yet
            </h3>
            <p style={{ color: 'var(--gray-500)', marginBottom: '16px' }}>
              Start your journey by creating your first application.
            </p>
            <button className="primary-button" style={{ fontSize: '14px', padding: '8px 16px' }}>
              Create Application
            </button>
          </div>
        )}
      </div>

      {/* Upcoming Sessions */}
      {dashboardData?.upcomingSessions && dashboardData.upcomingSessions.length > 0 && (
        <div className="component-card">
          <div className="card-header">
            <h2 className="card-title">
              <svg className="card-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2z" />
              </svg>
              Upcoming Sessions
            </h2>
          </div>
          
          <div className="space-y-3">
            {dashboardData.upcomingSessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      Session with {session.counselor.firstName} {session.counselor.lastName}
                    </div>
                    <div className="text-sm text-gray-600">
                      {new Date(session.scheduledAt).toLocaleDateString()} at {new Date(session.scheduledAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                  </div>
                </div>
                <span className="text-sm text-blue-600 font-medium">
                  {session.duration} min
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
