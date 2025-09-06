'use client';

import React, { useState, useEffect } from 'react';
import { usePopup } from './PopupProvider';
import '../styles/dashboard-overview.css';

interface ActivityItem {
  id: number;
  type: string;
  message: string;
  time: string;
  priority: string;
}

interface DashboardStats {
  assignedStudents: number;
  pendingApplications: number;
  completedReviews: number;
  upcomingSessions: number;
}

export default function DashboardOverview() {
  const [stats, setStats] = useState<DashboardStats>({
    assignedStudents: 0,
    pendingApplications: 0,
    completedReviews: 0,
    upcomingSessions: 0
  });

  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { showSuccess, showInfo } = usePopup();

  useEffect(() => {
    // TODO: Replace with actual API calls
    // Simulated data for now
    setTimeout(() => {
      setStats({
        assignedStudents: 28,
        pendingApplications: 12,
        completedReviews: 45,
        upcomingSessions: 6
      });
      
      setRecentActivity([
        {
          id: 1,
          type: 'application',
          message: 'Alex Chen submitted MIT application',
          time: '2 hours ago',
          priority: 'high'
        },
        {
          id: 2,
          type: 'update',
          message: 'Sarah Johnson updated SAT scores',
          time: '4 hours ago',
          priority: 'medium'
        },
        {
          id: 3,
          type: 'session',
          message: 'Michael Brown scheduled a session for tomorrow',
          time: '6 hours ago',
          priority: 'low'
        },
        {
          id: 4,
          type: 'message',
          message: 'Emily Davis sent a question about deadlines',
          time: '1 day ago',
          priority: 'medium'
        }
      ]);
      
      setLoading(false);
    }, 1000);
  }, []);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'application': return '📋';
      case 'update': return '📝';
      case 'session': return '📅';
      case 'message': return '💬';
      default: return '📌';
    }
  };

  const getPriorityClass = (priority: string) => {
    switch (priority) {
      case 'high': return 'priority-high';
      case 'medium': return 'priority-medium';
      case 'low': return 'priority-low';
      default: return 'priority-medium';
    }
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'newStudent':
        showInfo('Add New Student', 'This feature will allow you to add a new student to your roster.');
        break;
      case 'scheduleSession':
        showInfo('Schedule Session', 'This feature will allow you to schedule a new counseling session.');
        break;
      case 'reviewApplications':
        showInfo('Review Applications', 'This feature will take you to the applications review panel.');
        break;
      case 'generateReport':
        showSuccess('Report Generation', 'Report generation feature will be available soon.');
        break;
      default:
        break;
    }
  };

  if (loading) {
    return (
      <div className="dashboard-overview loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-overview">
      <div className="overview-header">
        <h2 className="section-title">Dashboard Overview</h2>
        <p className="section-subtitle">Your counseling activities and student progress</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon students">👥</div>
          <div className="stat-content">
            <h3 className="stat-number">{stats.assignedStudents}</h3>
            <p className="stat-label">Assigned Students</p>
          </div>
          <div className="stat-trend positive">+3 this week</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon pending">⏳</div>
          <div className="stat-content">
            <h3 className="stat-number">{stats.pendingApplications}</h3>
            <p className="stat-label">Pending Applications</p>
          </div>
          <div className="stat-trend urgent">Requires attention</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon completed">✅</div>
          <div className="stat-content">
            <h3 className="stat-number">{stats.completedReviews}</h3>
            <p className="stat-label">Completed Reviews</p>
          </div>
          <div className="stat-trend positive">+8 this month</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon sessions">📅</div>
          <div className="stat-content">
            <h3 className="stat-number">{stats.upcomingSessions}</h3>
            <p className="stat-label">Upcoming Sessions</p>
          </div>
          <div className="stat-trend neutral">Next: Tomorrow 10 AM</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions-section">
        <h3 className="section-subtitle">Quick Actions</h3>
        <div className="quick-actions-grid">
          <button className="action-card" onClick={() => handleQuickAction('reviewApplications')}>
            <div className="action-icon">📋</div>
            <div className="action-content">
              <h4>Review Applications</h4>
              <p>Check pending student applications</p>
            </div>
          </button>

          <button className="action-card" onClick={() => handleQuickAction('newStudent')}>
            <div className="action-icon">👥</div>
            <div className="action-content">
              <h4>View Students</h4>
              <p>Manage your assigned students</p>
            </div>
          </button>

          <button className="action-card" onClick={() => handleQuickAction('scheduleSession')}>
            <div className="action-icon">📅</div>
            <div className="action-content">
              <h4>Schedule Session</h4>
              <p>Book a counseling session</p>
            </div>
          </button>

          <button className="action-card" onClick={() => handleQuickAction('generateReport')}>
            <div className="action-icon">📊</div>
            <div className="action-content">
              <h4>Progress Reports</h4>
              <p>Generate student progress reports</p>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="recent-activity-section">
        <h3 className="section-subtitle">Recent Activity</h3>
        <div className="activity-list">
          {recentActivity.map((activity: ActivityItem) => (
            <div key={activity.id} className={`activity-item ${getPriorityClass(activity.priority)}`}>
              <div className="activity-icon">
                {getActivityIcon(activity.type)}
              </div>
              <div className="activity-content">
                <p className="activity-message">{activity.message}</p>
                <span className="activity-time">{activity.time}</span>
              </div>
              <div className="activity-actions">
                <button className="activity-btn primary">View</button>
                <button className="activity-btn secondary">Action</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Progress Summary */}
      <div className="progress-summary">
        <h3 className="section-subtitle">This Month's Progress</h3>
        <div className="progress-metrics">
          <div className="progress-item">
            <div className="progress-header">
              <span className="progress-label">Applications Reviewed</span>
              <span className="progress-value">23/30</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{width: '76%'}}></div>
            </div>
          </div>

          <div className="progress-item">
            <div className="progress-header">
              <span className="progress-label">Student Meetings</span>
              <span className="progress-value">18/25</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{width: '72%'}}></div>
            </div>
          </div>

          <div className="progress-item">
            <div className="progress-header">
              <span className="progress-label">Response Time (hours)</span>
              <span className="progress-value">4.2/6</span>
            </div>
            <div className="progress-bar success">
              <div className="progress-fill" style={{width: '85%'}}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}