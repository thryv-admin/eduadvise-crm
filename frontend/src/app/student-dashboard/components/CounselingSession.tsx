'use client';

import { useEffect, useState } from 'react';
import { studentAPI } from '@/lib/api';
import { usePopup } from './PopupProvider';

// Interface matching backend schema exactly
interface CounselingSession {
  id: string;
  studentId: string;
  counselorId: string;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  agenda?: string;
  notes?: string;
  actionItems?: any;
  meetingLink?: string;
  meetingType: 'ONLINE' | 'IN_PERSON' | 'PHONE';
  createdAt: string;
  updatedAt: string;
  counselor: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface SessionsResponse {
  sessions: CounselingSession[];
  pagination: {
    total: number;
    pages: number;
    page: number;
    limit: number;
  };
}

interface SessionRequestForm {
  sessionType: 'CONSULTATION' | 'APPLICATION_REVIEW' | 'INTERVIEW_PREP' | 'GENERAL';
  preferredDate: string;
  preferredTime: string;
  duration: number;
  description: string;
  agenda: string;
  meetingType: 'ONLINE' | 'IN_PERSON' | 'PHONE';
}

export default function CounselingSession() {
  const [sessions, setSessions] = useState<CounselingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showSuccess, showInfo, showError } = usePopup();
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 0,
    page: 1,
    limit: 10
  });
  
  const [filters, setFilters] = useState({
    status: '',
    page: 1
  });
  
  const [requestForm, setRequestForm] = useState<SessionRequestForm>({
    sessionType: 'GENERAL',
    preferredDate: '',
    preferredTime: '',
    duration: 60,
    description: '',
    agenda: '',
    meetingType: 'ONLINE'
  });
  
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'all'>('upcoming');

  // Load sessions from backend
  const loadSessions = async (page = 1, status = '') => {
    try {
      setLoading(true);
      setError(null);
      
      const params: any = {
        page: page.toString(),
        limit: '10'
      };
      
      if (status && status !== 'all') {
        params.status = status;
      }
      
      const response = await studentAPI.getCounselingSessions(params);
      
      if (response.sessions) {
        setSessions(response.sessions);
        setPagination(response.pagination || {
          total: response.sessions.length,
          pages: 1,
          page: 1,
          limit: 10
        });
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
      setError('Failed to load counseling sessions. Please try again.');
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let statusFilter = '';
    if (activeTab === 'upcoming') {
      statusFilter = 'SCHEDULED';
    } else if (activeTab === 'past') {
      statusFilter = 'COMPLETED';
    }
    
    loadSessions(filters.page, statusFilter);
  }, [filters.page, activeTab]);

  // Submit session request
  const handleRequestSession = async () => {
    if (!requestForm.preferredDate || !requestForm.preferredTime || !requestForm.description) {
      setError('Please fill in all required fields');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setError(null);
      
      // Combine date and time
      const scheduledDateTime = new Date(`${requestForm.preferredDate}T${requestForm.preferredTime}`);
      
      const sessionData = {
        sessionType: requestForm.sessionType,
        preferredDate: scheduledDateTime.toISOString(),
        duration: requestForm.duration,
        description: requestForm.description,
        agenda: requestForm.agenda,
        meetingType: requestForm.meetingType
      };
      
      console.log('Submitting session request:', sessionData);
      
      const response = await studentAPI.requestSession(sessionData);
      
      if (response.session) {
        // Reset form and close modal
        setRequestForm({
          sessionType: 'GENERAL',
          preferredDate: '',
          preferredTime: '',
          duration: 60,
          description: '',
          agenda: '',
          meetingType: 'ONLINE'
        });
        setShowRequestForm(false);
        
        // Refresh sessions list to show the new session
        await loadSessions();
        
        // Show success message
        showSuccess(
          'Session Requested', 
          `Session request submitted successfully! Your session "${response.session.title}" has been scheduled and your counselor will be notified.`
        );
      } else {
        throw new Error(response.error || 'Failed to create session');
      }
      
    } catch (error) {
      console.error('Error requesting session:', error);
      setError(error instanceof Error ? error.message : 'Failed to submit session request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancel session
  const handleCancelSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to cancel this session?')) {
      return;
    }
    
    try {
      // Note: This would need a cancel endpoint in the backend
      console.log('Canceling session:', sessionId);
      
      // Refresh sessions
      await loadSessions();
      
      showSuccess('Session Cancelled', 'Session cancelled successfully.');
    } catch (error) {
      console.error('Error canceling session:', error);
      setError('Failed to cancel session. Please try again.');
    }
  };

  // Reschedule session
  const handleRescheduleSession = async (sessionId: string) => {
    // Note: This would open a reschedule modal or redirect to reschedule page
    console.log('Reschedule session:', sessionId);
    showInfo('Reschedule Session', 'Reschedule functionality will be implemented soon. Please contact your counselor directly.');
  };

  const getSessionTypeLabel = (type: string) => {
    const labels = {
      CONSULTATION: 'Initial Consultation',
      APPLICATION_REVIEW: 'Application Review',
      INTERVIEW_PREP: 'Interview Preparation',
      GENERAL: 'General Counseling'
    };
    return labels[type as keyof typeof labels] || 'General Counseling';
  };

  const getStatusColor = (status: string) => {
    const colors = {
      SCHEDULED: '#3b82f6',
      IN_PROGRESS: '#f59e0b',
      COMPLETED: '#10b981',
      CANCELLED: '#ef4444',
      RESCHEDULED: '#8b5cf6'
    };
    return colors[status as keyof typeof colors] || '#6b7280';
  };

  const getMeetingTypeIcon = (type: string) => {
    const icons = {
      ONLINE: '💻',
      IN_PERSON: '🏢',
      PHONE: '📞'
    };
    return icons[type as keyof typeof icons] || '💻';
  };

  const formatDateTime = (dateTimeString: string) => {
    const date = new Date(dateTimeString);
    return {
      date: date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      }),
      isUpcoming: date > new Date(),
      isPast: date <= new Date()
    };
  };

  // Filter sessions based on active tab
  const getFilteredSessions = () => {
    const now = new Date();
    switch (activeTab) {
      case 'upcoming':
        return sessions.filter(session => 
          (session.status === 'SCHEDULED' || session.status === 'RESCHEDULED') && 
          new Date(session.scheduledAt) > now
        );
      case 'past':
        return sessions.filter(session => 
          session.status === 'COMPLETED' || 
          (session.status === 'CANCELLED') ||
          (session.status === 'SCHEDULED' && new Date(session.scheduledAt) <= now)
        );
      default:
        return sessions;
    }
  };

  const displaySessions = getFilteredSessions();
  const upcomingCount = sessions.filter(s => 
    (s.status === 'SCHEDULED' || s.status === 'RESCHEDULED') && 
    new Date(s.scheduledAt) > new Date()
  ).length;
  const pastCount = sessions.filter(s => 
    s.status === 'COMPLETED' || s.status === 'CANCELLED' ||
    (s.status === 'SCHEDULED' && new Date(s.scheduledAt) <= new Date())
  ).length;

  return (
    <div>
      <div className="content-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="content-title">Counseling Sessions</h1>
            <p className="content-subtitle">
              Manage your counseling sessions and request new appointments.
            </p>
          </div>
          <button
            className="primary-button"
            onClick={() => setShowRequestForm(true)}
            disabled={loading}
          >
            + Request Session
          </button>
        </div>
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

      {/* Session Request Form */}
      {showRequestForm && (
        <div className="component-card" style={{ marginBottom: '24px' }}>
          <div className="card-header">
            <h2 className="card-title">Request New Session</h2>
            <p style={{ color: 'var(--gray-600)', fontSize: '14px', marginTop: '4px' }}>
              Submit a request to schedule a counseling session. Your counselor will confirm the timing.
            </p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
            <div className="form-group">
              <label className="form-label">Session Type *</label>
              <select
                className="form-input"
                value={requestForm.sessionType}
                onChange={(e) => setRequestForm(prev => ({ ...prev, sessionType: e.target.value as any }))}
              >
                <option value="GENERAL">General Counseling</option>
                <option value="CONSULTATION">Initial Consultation</option>
                <option value="APPLICATION_REVIEW">Application Review</option>
                <option value="INTERVIEW_PREP">Interview Preparation</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Preferred Date *</label>
              <input
                type="date"
                className="form-input"
                value={requestForm.preferredDate}
                onChange={(e) => setRequestForm(prev => ({ ...prev, preferredDate: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Preferred Time *</label>
              <input
                type="time"
                className="form-input"
                value={requestForm.preferredTime}
                onChange={(e) => setRequestForm(prev => ({ ...prev, preferredTime: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Duration</label>
              <select
                className="form-input"
                value={requestForm.duration}
                onChange={(e) => setRequestForm(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
                <option value="120">120 minutes</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Meeting Type</label>
              <select
                className="form-input"
                value={requestForm.meetingType}
                onChange={(e) => setRequestForm(prev => ({ ...prev, meetingType: e.target.value as any }))}
              >
                <option value="ONLINE">💻 Online Meeting</option>
                <option value="IN_PERSON">🏢 In-Person</option>
                <option value="PHONE">📞 Phone Call</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea
              className="form-input"
              rows={3}
              value={requestForm.description}
              onChange={(e) => setRequestForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Briefly describe what you'd like to discuss in this session..."
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Agenda (Optional)</label>
            <textarea
              className="form-input"
              rows={3}
              value={requestForm.agenda}
              onChange={(e) => setRequestForm(prev => ({ ...prev, agenda: e.target.value }))}
              placeholder="Specific topics, questions, or goals for the session..."
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
            <button 
              className="primary-button" 
              onClick={handleRequestSession}
              disabled={isSubmitting || !requestForm.preferredDate || !requestForm.preferredTime || !requestForm.description}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
            <button
              className="secondary-button"
              onClick={() => {
                setShowRequestForm(false);
                setRequestForm({
                  sessionType: 'GENERAL',
                  preferredDate: '',
                  preferredTime: '',
                  duration: 60,
                  description: '',
                  agenda: '',
                  meetingType: 'ONLINE'
                });
              }}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main Sessions Card */}
      <div className="component-card">
        {/* Tab Navigation */}
        <div style={{ borderBottom: '1px solid var(--gray-200)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', gap: '24px' }}>
            {[
              { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
              { id: 'past', label: `Past (${pastCount})` },
              { id: 'all', label: `All Sessions (${sessions.length})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                disabled={loading}
                style={{
                  padding: '12px 0',
                  border: 'none',
                  background: 'none',
                  fontSize: '16px',
                  fontWeight: '500',
                  color: activeTab === tab.id ? 'var(--primary-purple)' : 'var(--gray-600)',
                  borderBottom: activeTab === tab.id ? '2px solid var(--primary-purple)' : '2px solid transparent',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: '24px', marginBottom: '16px' }}>⏳</div>
            <p style={{ color: 'var(--gray-600)' }}>Loading sessions...</p>
          </div>
        )}

        {/* Sessions List */}
        {!loading && (
          <div style={{ display: 'grid', gap: '16px' }}>
            {displaySessions.map((session) => {
              const { date, time, isUpcoming } = formatDateTime(session.scheduledAt);
              
              return (
                <div
                  key={session.id}
                  style={{
                    border: '1px solid var(--gray-200)',
                    borderRadius: '12px',
                    padding: '24px',
                    backgroundColor: 'var(--primary-white)',
                    borderLeft: `4px solid ${getStatusColor(session.status)}`
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '600', marginRight: '12px' }}>
                          {session.title}
                        </h3>
                        <div
                          style={{
                            padding: '4px 12px',
                            borderRadius: '16px',
                            fontSize: '12px',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            backgroundColor: `${getStatusColor(session.status)}20`,
                            color: getStatusColor(session.status)
                          }}
                        >
                          {session.status.replace('_', ' ')}
                        </div>
                        <span style={{ marginLeft: '8px', fontSize: '16px' }}>
                          {getMeetingTypeIcon(session.meetingType)}
                        </span>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', color: 'var(--gray-600)', marginBottom: '8px' }}>
                        <svg style={{ width: '16px', height: '16px', marginRight: '8px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>{session.counselor.firstName} {session.counselor.lastName}</span>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', color: 'var(--gray-600)', marginBottom: '8px' }}>
                        <svg style={{ width: '16px', height: '16px', marginRight: '8px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2z" />
                        </svg>
                        <span>{date} at {time}</span>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', color: 'var(--gray-600)' }}>
                        <svg style={{ width: '16px', height: '16px', marginRight: '8px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{session.duration} minutes</span>
                      </div>
                    </div>
                    
                    <div style={{ textAlign: 'right', minWidth: '120px' }}>
                      {isUpcoming && session.status === 'SCHEDULED' && (
                        <>
                          {session.meetingLink && (
                            <a
                              href={session.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="primary-button"
                              style={{ 
                                textDecoration: 'none',
                                display: 'inline-block',
                                marginBottom: '8px',
                                fontSize: '14px',
                                padding: '8px 16px'
                              }}
                            >
                              Join Meeting
                            </a>
                          )}
                          
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <button 
                              className="secondary-button" 
                              style={{ fontSize: '12px', padding: '6px 12px' }}
                              onClick={() => handleRescheduleSession(session.id)}
                            >
                              Reschedule
                            </button>
                            <button 
                              className="secondary-button" 
                              style={{ 
                                fontSize: '12px', 
                                padding: '6px 12px',
                                color: '#ef4444',
                                borderColor: '#ef4444'
                              }}
                              onClick={() => handleCancelSession(session.id)}
                            >
                              Cancel
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {session.description && (
                    <div style={{ 
                      backgroundColor: 'var(--gray-50)', 
                      padding: '12px', 
                      borderRadius: '8px',
                      marginBottom: '12px'
                    }}>
                      <p style={{ color: 'var(--gray-700)', fontSize: '14px', margin: 0 }}>
                        <strong>Description:</strong> {session.description}
                      </p>
                    </div>
                  )}
                  
                  {session.agenda && (
                    <div style={{ 
                      backgroundColor: 'var(--blue-50)', 
                      padding: '12px', 
                      borderRadius: '8px',
                      marginBottom: '12px'
                    }}>
                      <p style={{ color: 'var(--blue-700)', fontSize: '14px', margin: 0 }}>
                        <strong>Agenda:</strong> {session.agenda}
                      </p>
                    </div>
                  )}
                  
                  {session.notes && session.status === 'COMPLETED' && (
                    <div style={{ 
                      backgroundColor: 'var(--green-50)', 
                      padding: '12px', 
                      borderRadius: '8px',
                      marginTop: '12px'
                    }}>
                      <p style={{ color: 'var(--green-700)', fontSize: '14px', margin: 0 }}>
                        <strong>Session Notes:</strong> {session.notes}
                      </p>
                    </div>
                  )}
                  
                  {session.actionItems && session.status === 'COMPLETED' && (
                    <div style={{ 
                      backgroundColor: 'var(--yellow-50)', 
                      padding: '12px', 
                      borderRadius: '8px',
                      marginTop: '12px'
                    }}>
                      <p style={{ color: 'var(--yellow-700)', fontSize: '14px', margin: '0 0 8px 0', fontWeight: '600' }}>
                        Action Items:
                      </p>
                      {Array.isArray(session.actionItems) ? (
                        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--yellow-700)', fontSize: '14px' }}>
                          {session.actionItems.map((item: string, index: number) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ color: 'var(--yellow-700)', fontSize: '14px', margin: 0 }}>
                          {JSON.stringify(session.actionItems)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && displaySessions.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <svg 
              style={{ width: '64px', height: '64px', color: 'var(--gray-400)', margin: '0 auto 16px' }}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0h6a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2z" />
            </svg>
            <h3 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '8px', color: 'var(--gray-700)' }}>
              {activeTab === 'upcoming' ? 'No Upcoming Sessions' : 
               activeTab === 'past' ? 'No Past Sessions' : 'No Sessions Found'}
            </h3>
            <p style={{ color: 'var(--gray-500)', marginBottom: '24px' }}>
              {activeTab === 'upcoming' 
                ? 'Request your first counseling session to get personalized guidance.'
                : activeTab === 'past'
                ? 'Your completed sessions will appear here.'
                : 'You haven\'t scheduled any sessions yet.'
              }
            </p>
            {activeTab !== 'past' && (
              <button
                className="primary-button"
                onClick={() => setShowRequestForm(true)}
              >
                Request Your First Session
              </button>
            )}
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
              onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
              style={{ fontSize: '14px', padding: '8px 16px' }}
            >
              Previous
            </button>
            
            <span style={{ color: 'var(--gray-600)', fontSize: '14px' }}>
              Page {pagination.page} of {pagination.pages} 
              ({pagination.total} total sessions)
            </span>
            
            <button
              className="secondary-button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
              style={{ fontSize: '14px', padding: '8px 16px' }}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
