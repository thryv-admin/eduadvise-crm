'use client';

import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../../lib/adminApi';
import '../styles/dashboard-overview.css';

interface DashboardStats {
  totalStudents: number;
  totalCounselors: number;
  activeApplications: number;
  recentRegistrations: number;
}

interface RecentActivity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  user: string;
}

interface DashboardOverviewProps {
  onSectionChange?: (section: string) => void;
}

export default function DashboardOverview({ onSectionChange }: DashboardOverviewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch dashboard stats from backend
      const statsResponse = await adminAPI.getDashboardStats();
      setStats(statsResponse.stats);

      // Mock recent activities (you can replace with real API call later)
      setActivities([
        {
          id: '1',
          type: 'user_created',
          description: 'New student John Doe registered',
          timestamp: new Date().toISOString(),
          user: 'System'
        },
        {
          id: '2',
          type: 'application_submitted',
          description: 'Application submitted for Computer Science',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          user: 'Jane Smith'
        },
        {
          id: '3',
          type: 'counselor_assigned',
          description: 'Counselor assigned to student',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          user: 'Admin'
        }
      ]);

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_created': return '👤';
      case 'application_submitted': return '📝';
      case 'counselor_assigned': return '🤝';
      default: return '📋';
    }
  };

  if (loading) {
    return (
      <div className="overview-loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-overview">
      <div className="overview-header">
        <h2 className="section-title">Dashboard Overview</h2>
        <p className="section-subtitle">Monitor your EduAdvise platform performance</p>
      </div>

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Total Students</h3>
            <span className="stat-icon">👨‍🎓</span>
          </div>
          <p className="stat-value">{stats?.totalStudents || 0}</p>
          <p className="stat-change positive">+12% from last month</p>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Total Counselors</h3>
            <span className="stat-icon">👨‍🏫</span>
          </div>
          <p className="stat-value">{stats?.totalCounselors || 0}</p>
          <p className="stat-change positive">+3 new this week</p>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Active Applications</h3>
            <span className="stat-icon">📋</span>
          </div>
          <p className="stat-value">{stats?.activeApplications || 0}</p>
          <p className="stat-change negative">-5% from last week</p>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <h3 className="stat-title">Recent Registrations</h3>
            <span className="stat-icon">📈</span>
          </div>
          <p className="stat-value">{stats?.recentRegistrations || 0}</p>
          <p className="stat-change positive">Last 7 days</p>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="overview-content">
        {/* Recent Activities */}
        <div className="section-card">
          <h3 className="card-title">Recent Activities</h3>
          <div className="activities-list">
            {activities.map((activity) => (
              <div key={activity.id} className="activity-item">
                <div className="activity-icon">
                  {getActivityIcon(activity.type)}
                </div>
                <div className="activity-content">
                  <p className="activity-description">{activity.description}</p>
                  <p className="activity-meta">
                    by {activity.user} • {formatDate(activity.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="section-card">
          <h3 className="card-title">Quick Actions</h3>
          <div className="quick-actions">
            <button 
              className="action-btn"
              onClick={() => onSectionChange?.('users')}
            >
              <span className="action-icon">👥</span>
              <div>
                <h4>Manage Users</h4>
                <p>View and manage students & counselors</p>
              </div>
            </button>
            
            <button 
              className="action-btn btn-secondary"
              onClick={() => onSectionChange?.('applications')}
            >
              <span className="action-icon">📋</span>
              <div>
                <h4>Review Applications</h4>
                <p>Process pending applications</p>
              </div>
            </button>
            
            <button 
              className="action-btn btn-secondary"
              onClick={() => onSectionChange?.('content')}
            >
              <span className="action-icon">🔧</span>
              <div>
                <h4>Content Settings</h4>
                <p>Manage fields and templates</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
