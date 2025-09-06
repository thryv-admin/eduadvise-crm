'use client';

import { useEffect, useState } from 'react';
import { studentAPI } from '@/lib/api';

interface Activity {
  id: string;
  type: 'profile_update' | 'application_created' | 'application_submitted' | 'application_updated' | 'session_scheduled' | 'session_completed' | 'document_uploaded' | 'message_received' | 'deadline_reminder';
  title: string;
  description: string;
  timestamp: string;
  metadata?: {
    applicationId?: string;
    sessionId?: string;
    documentId?: string;
    documentName?: string;
    counselorName?: string;
    universityName?: string;
    course?: string;
    status?: string;
    sessionTitle?: string;
    scheduledAt?: string;
    notes?: string;
  };
}

interface ActivitiesResponse {
  activities: Activity[];
  pagination: {
    total: number;
    pages: number;
    page: number;
    limit: number;
  };
}

export default function RecentActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'applications' | 'sessions' | 'profile'>('all');
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 0,
    page: 1,
    limit: 20
  });

  // Load activities from backend
  const loadActivities = async (page = 1, type = 'all') => {
    try {
      setLoading(true);
      setError(null);
      
      const params: any = {
        page: page.toString(),
        limit: '20'
      };
      
      if (type !== 'all') {
        params.type = type;
      }
      
      const response = await studentAPI.getActivities(params);
      
      if (response.activities) {
        setActivities(response.activities);
        setPagination(response.pagination || {
          total: response.activities.length,
          pages: 1,
          page: 1,
          limit: 20
        });
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Error loading activities:', error);
      setError('Failed to load recent activities. Please try again.');
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities(1, filter);
  }, [filter]);

  const getActivityIcon = (type: Activity['type']) => {
    const icons = {
      profile_update: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      application_created: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
      ),
      application_submitted: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      application_updated: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
      session_scheduled: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2z" />
        </svg>
      ),
      session_completed: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
        </svg>
      ),
      document_uploaded: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      ),
      message_received: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
      deadline_reminder: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    };
    return icons[type] || icons.application_created;
  };

  const getActivityColor = (type: Activity['type']) => {
    const colors = {
      profile_update: '#3b82f6',
      application_created: '#8b5cf6',
      application_submitted: '#10b981',
      application_updated: '#f59e0b',
      session_scheduled: '#f59e0b',
      session_completed: '#10b981',
      document_uploaded: '#06b6d4',
      message_received: '#8b5cf6',
      deadline_reminder: '#ef4444'
    };
    return colors[type] || '#6b7280';
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hour${Math.floor(diffInHours) === 1 ? '' : 's'} ago`;
    } else if (diffInHours < 168) { // 7 days
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  };

  const filteredActivities = activities; // Activities already filtered by backend

  return (
    <div>
      <div className="content-header">
        <h1 className="content-title">Recent Activities</h1>
        <p className="content-subtitle">
          Stay updated with your latest actions and important events.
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

      {/* Filter Options */}
      <div className="component-card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Activities' },
            { id: 'applications', label: 'Applications' },
            { id: 'sessions', label: 'Sessions' },
            { id: 'profile', label: 'Profile' }
          ].map(option => (
            <button
              key={option.id}
              onClick={() => setFilter(option.id as any)}
              disabled={loading}
              style={{
                padding: '12px 20px',
                borderRadius: '25px',
                border: '2px solid',
                borderColor: filter === option.id ? 'var(--primary-purple)' : 'var(--gray-300)',
                backgroundColor: filter === option.id ? 'var(--primary-purple)' : 'transparent',
                color: filter === option.id ? 'white' : 'var(--gray-700)',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '500',
                transition: 'all 0.2s',
                opacity: loading ? 0.7 : 1
              }}
            >
              {option.label} {!loading && `(${
                option.id === 'all' ? pagination.total :
                option.id === 'applications' ? activities.filter(a => 
                  ['application_created', 'application_submitted', 'application_updated', 'document_uploaded', 'deadline_reminder'].includes(a.type)
                ).length :
                option.id === 'sessions' ? activities.filter(a => 
                  ['session_scheduled', 'session_completed', 'message_received'].includes(a.type)
                ).length :
                activities.filter(a => a.type === 'profile_update').length
              })`}
            </button>
          ))}
        </div>
      </div>

      {/* Activities Timeline */}
      <div className="component-card">
        <div className="card-header">
          <h2 className="card-title">
            <svg className="card-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Activity Timeline
          </h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: '24px', marginBottom: '16px' }}>⏳</div>
            <p style={{ color: 'var(--gray-600)' }}>Loading activities...</p>
          </div>
        )}

        {!loading && filteredActivities.length > 0 ? (
          <div style={{ position: 'relative' }}>
            {/* Timeline Line */}
            <div
              style={{
                position: 'absolute',
                left: '23px',
                top: '0',
                bottom: '0',
                width: '2px',
                backgroundColor: 'var(--gray-200)',
                zIndex: 0
              }}
            />

            {/* Activities */}
            <div style={{ display: 'grid', gap: '20px' }}>
              {filteredActivities.map((activity, index) => (
                <div
                  key={activity.id}
                  style={{
                    position: 'relative',
                    paddingLeft: '60px',
                    zIndex: 1
                  }}
                >
                  {/* Timeline Icon */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '8px',
                      top: '4px',
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'white',
                      border: `3px solid ${getActivityColor(activity.type)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2
                    }}
                  >
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        color: getActivityColor(activity.type)
                      }}
                    >
                      {getActivityIcon(activity.type)}
                    </div>
                  </div>

                  {/* Activity Content */}
                  <div
                    style={{
                      backgroundColor: index === 0 ? 'var(--light-purple)' : 'var(--gray-50)',
                      border: `1px solid ${index === 0 ? 'var(--primary-purple)' : 'var(--gray-200)'}`,
                      borderRadius: '12px',
                      padding: '16px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                      <h3 style={{ 
                        fontSize: '16px', 
                        fontWeight: '600',
                        color: index === 0 ? 'var(--primary-purple)' : 'var(--gray-900)',
                        margin: 0 
                      }}>
                        {activity.title}
                      </h3>
                      <span style={{ 
                        fontSize: '12px', 
                        color: 'var(--gray-500)',
                        whiteSpace: 'nowrap',
                        marginLeft: '12px'
                      }}>
                        {formatTimestamp(activity.timestamp)}
                      </span>
                    </div>
                    
                    <p style={{ 
                      color: 'var(--gray-700)', 
                      fontSize: '14px',
                      margin: '0 0 8px 0'
                    }}>
                      {activity.description}
                    </p>

                    {/* Metadata */}
                    {activity.metadata && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                        {activity.metadata.universityName && (
                          <span style={{
                            padding: '4px 8px',
                            backgroundColor: 'white',
                            border: '1px solid var(--gray-300)',
                            borderRadius: '16px',
                            fontSize: '12px',
                            color: 'var(--gray-600)'
                          }}>
                            📚 {activity.metadata.universityName}
                          </span>
                        )}
                        {activity.metadata.course && (
                          <span style={{
                            padding: '4px 8px',
                            backgroundColor: 'white',
                            border: '1px solid var(--gray-300)',
                            borderRadius: '16px',
                            fontSize: '12px',
                            color: 'var(--gray-600)'
                          }}>
                            🎓 {activity.metadata.course}
                          </span>
                        )}
                        {activity.metadata.counselorName && (
                          <span style={{
                            padding: '4px 8px',
                            backgroundColor: 'white',
                            border: '1px solid var(--gray-300)',
                            borderRadius: '16px',
                            fontSize: '12px',
                            color: 'var(--gray-600)'
                          }}>
                            👨‍🏫 {activity.metadata.counselorName}
                          </span>
                        )}
                        {activity.metadata.documentName && (
                          <span style={{
                            padding: '4px 8px',
                            backgroundColor: 'white',
                            border: '1px solid var(--gray-300)',
                            borderRadius: '16px',
                            fontSize: '12px',
                            color: 'var(--gray-600)'
                          }}>
                            📄 {activity.metadata.documentName}
                          </span>
                        )}
                        {activity.metadata.status && (
                          <span style={{
                            padding: '4px 8px',
                            backgroundColor: 'white',
                            border: '1px solid var(--gray-300)',
                            borderRadius: '16px',
                            fontSize: '12px',
                            color: 'var(--gray-600)'
                          }}>
                            🏷️ {activity.metadata.status}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : !loading && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <svg 
              style={{ width: '64px', height: '64px', color: 'var(--gray-400)', margin: '0 auto 16px' }}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '8px', color: 'var(--gray-700)' }}>
              No Activities Found
            </h3>
            <p style={{ color: 'var(--gray-500)' }}>
              {filter === 'all' 
                ? 'Your activities will appear here as you use the platform.'
                : `No ${filter} activities found. Try selecting a different filter.`
              }
            </p>
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.pages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            gap: '12px',
            marginTop: '32px',
            paddingTop: '24px',
            borderTop: '1px solid var(--gray-200)'
          }}>
            <button
              className="secondary-button"
              disabled={pagination.page <= 1}
              onClick={() => loadActivities(pagination.page - 1, filter)}
              style={{ fontSize: '14px', padding: '8px 16px' }}
            >
              Previous
            </button>
            
            <span style={{ color: 'var(--gray-600)', fontSize: '14px' }}>
              Page {pagination.page} of {pagination.pages} 
              ({pagination.total} total activities)
            </span>
            
            <button
              className="secondary-button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => loadActivities(pagination.page + 1, filter)}
              style={{ fontSize: '14px', padding: '8px 16px' }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      {!loading && activities.length > 0 && (
        <div className="component-card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h2 className="card-title">This Week's Summary</h2>
          </div>
          
          <div className="stats-grid">
            <div className="stats-card">
              <div className="stats-value">
                {activities.filter(a => {
                  const activityDate = new Date(a.timestamp);
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return activityDate > weekAgo;
                }).length}
              </div>
              <div className="stats-label">Total Activities</div>
            </div>
            
            <div className="stats-card">
              <div className="stats-value">
                {activities.filter(a => {
                  if (!['application_created', 'application_submitted', 'application_updated'].includes(a.type)) return false;
                  const activityDate = new Date(a.timestamp);
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return activityDate > weekAgo;
                }).length}
              </div>
              <div className="stats-label">Application Actions</div>
            </div>
            
            <div className="stats-card">
              <div className="stats-value">
                {activities.filter(a => {
                  if (!['session_scheduled', 'session_completed'].includes(a.type)) return false;
                  const activityDate = new Date(a.timestamp);
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return activityDate > weekAgo;
                }).length}
              </div>
              <div className="stats-label">Sessions</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
